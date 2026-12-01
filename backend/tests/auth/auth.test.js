import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Otp } from '../../src/models/Otp.js';
import { User } from '../../src/models/User.js';
import { getTestOutbox, resetTransporterCache } from '../../src/emails/emailService.js';
import {
  setupTestDatabase,
  clearTestDatabase,
  teardownTestDatabase,
} from '../setup.js';

const app = createApp();

describe('Authentication & Security API', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  }, 120000);

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  const validSignup = {
    name: 'Aarav Sharma',
    email: 'aarav@fullnesslabs.test',
    password: 'Password123',
    confirmPassword: 'Password123',
    acceptedTerms: true,
  };

  it('registers user directly without verification code, hashes password, and sets refresh cookie', async () => {
    const regRes = await request(app).post('/api/auth/register').send(validSignup);
    expect(regRes.status).toBe(201);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.accessToken).toBeTruthy();
    expect(regRes.body.data.user.emailVerified).toBe(true);
    expect(regRes.body.data.user.passwordHash).toBeUndefined();
    expect(regRes.headers['set-cookie']).toBeDefined();
    expect(regRes.headers['set-cookie'][0]).toContain('fl_refresh_token=');
    expect(regRes.headers['set-cookie'][0]).toContain('HttpOnly');

    // No email verification OTP should be sent on registration
    const outbox = getTestOutbox();
    expect(outbox).toHaveLength(0);

    const dbUser = await User.findOne({ email: validSignup.email }).select('+passwordHash');
    expect(dbUser.passwordHash).not.toBe(validSignup.password);

    // Registered user can immediately access protected endpoints
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.data.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(validSignup.email);
  });

  it('rejects duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(validSignup);
    const dupRes = await request(app).post('/api/auth/register').send(validSignup);
    expect(dupRes.status).toBe(409);
  });

  it('enforces resend OTP cooldown and rejects expired OTPs on password reset', async () => {
    await request(app).post('/api/auth/register').send(validSignup);
    await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: validSignup.email });

    const cooldownRes = await request(app)
      .post('/api/auth/resend-otp')
      .send({ email: validSignup.email, purpose: 'password_reset' });
    expect(cooldownRes.status).toBe(429);
    expect(cooldownRes.body.error.code).toBe('OTP_COOLDOWN');

    // Expire OTP in DB manually
    const user = await User.findOne({ email: validSignup.email });
    await Otp.updateMany({ userId: user._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });

    const outbox = getTestOutbox();
    const expiredReset = await request(app)
      .post('/api/auth/reset-password')
      .send({
        email: validSignup.email,
        otp: outbox[0].otp,
        newPassword: 'NewStrongPassword9',
        confirmPassword: 'NewStrongPassword9',
      });

    expect(expiredReset.status).toBe(400);
    expect(expiredReset.body.error.code).toBe('OTP_EXPIRED');
  });

  it('supports login, wrong password rejection, /me, refresh rotation, and logout', async () => {
    const agent = request.agent(app);

    await agent.post('/api/auth/register').send(validSignup);

    const wrongPass = await agent.post('/api/auth/login').send({
      email: validSignup.email,
      password: 'WrongPassword1',
    });
    expect(wrongPass.status).toBe(401);

    const loginRes = await agent.post('/api/auth/login').send({
      email: validSignup.email,
      password: validSignup.password,
      rememberMe: true,
    });
    expect(loginRes.status).toBe(200);
    const accessToken = loginRes.body.data.accessToken;

    const meRes = await agent
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(validSignup.email);

    const unauthMe = await request(app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);

    // Refresh rotates cookie & issues new access token
    const refreshRes = await agent.post('/api/auth/refresh');
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();

    // Logout revokes session
    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogoutRefresh = await agent.post('/api/auth/refresh');
    expect(afterLogoutRefresh.status).toBe(401);
  });

  it('supports forgot password and reset password flow', async () => {
    await request(app).post('/api/auth/register').send(validSignup);

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: validSignup.email });
    expect(forgotRes.status).toBe(200);

    const resetOtpCode = getTestOutbox()[0].otp;
    const resetRes = await request(app).post('/api/auth/reset-password').send({
      email: validSignup.email,
      otp: resetOtpCode,
      newPassword: 'NewStrongPassword9',
      confirmPassword: 'NewStrongPassword9',
    });
    expect(resetRes.status).toBe(200);

    const oldLogin = await request(app).post('/api/auth/login').send({
      email: validSignup.email,
      password: validSignup.password,
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: validSignup.email,
      password: 'NewStrongPassword9',
    });
    expect(newLogin.status).toBe(200);
  });

  it('surfaces clear 502 SMTP_CONFIG_ERROR when password reset encounters invalid SMTP_HOST such as smtp@gmail.com', async () => {
    await request(app).post('/api/auth/register').send(validSignup);

    const prevEnable = process.env.ENABLE_TEST_SMTP;
    const prevHost = process.env.SMTP_HOST;
    const prevUser = process.env.SMTP_USER;
    const prevPass = process.env.SMTP_PASS;

    process.env.ENABLE_TEST_SMTP = 'true';
    process.env.SMTP_HOST = 'smtp@gmail.com';
    process.env.SMTP_USER = 'tester@gmail.com';
    process.env.SMTP_PASS = 'dummy-app-pass';
    resetTransporterCache();

    try {
      const failRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: validSignup.email });
      expect(failRes.status).toBe(502);
      expect(failRes.body.error.code).toBe('SMTP_CONFIG_ERROR');
      expect(failRes.body.error.message).toContain('smtp.gmail.com');
    } finally {
      if (prevEnable === undefined) delete process.env.ENABLE_TEST_SMTP;
      else process.env.ENABLE_TEST_SMTP = prevEnable;
      if (prevHost === undefined) delete process.env.SMTP_HOST;
      else process.env.SMTP_HOST = prevHost;
      if (prevUser === undefined) delete process.env.SMTP_USER;
      else process.env.SMTP_USER = prevUser;
      if (prevPass === undefined) delete process.env.SMTP_PASS;
      else process.env.SMTP_PASS = prevPass;
      resetTransporterCache();
    }
  });
});
