import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { User } from '../../src/models/User.js';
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

  it('registers user directly without OTP verification, hashes password, and sets refresh cookie', async () => {
    const regRes = await request(app).post('/api/auth/register').send(validSignup);
    expect(regRes.status).toBe(201);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.accessToken).toBeTruthy();
    expect(regRes.body.data.user.passwordHash).toBeUndefined();
    expect(regRes.headers['set-cookie']).toBeDefined();
    expect(regRes.headers['set-cookie'][0]).toContain('fl_refresh_token=');
    expect(regRes.headers['set-cookie'][0]).toContain('HttpOnly');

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

  it('returns 404 for removed OTP endpoints', async () => {
    const res = await request(app)
      .post('/api/auth/verify-otp')
      .send({ email: validSignup.email, otp: '123456' });
    expect(res.status).toBe(404);
  });
});
