import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import mongoose from 'mongoose';
import { normalizeOrigin, getAllowedOrigins, isLocalDevOrigin } from '../src/corsConfig.js';
import { cookieOptions } from '../src/security.js';
import app from '../src/app.js';

function waitForPort(port, host = '127.0.0.1', timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    function attempt() {
      const socket = net.createConnection({ port, host });
      socket.once('connect', () => {
        socket.end();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for port ${port}`));
        } else {
          setTimeout(attempt, 150);
        }
      });
    }
    attempt();
  });
}

function startHttpServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('normalizeOrigin normalizes valid HTTP/HTTPS origins and rejects wildcards/invalid URLs', () => {
  assert.equal(normalizeOrigin('https://app.fullnesslabs.com/'), 'https://app.fullnesslabs.com');
  assert.equal(normalizeOrigin('  HTTP://Localhost:5173/// '), 'http://localhost:5173');
  assert.equal(normalizeOrigin('*'), null);
  assert.equal(normalizeOrigin('not-a-url'), null);
});

test('getAllowedOrigins enforces strict env origins in production and allows local dev origins in development', () => {
  const devSet = getAllowedOrigins({ NODE_ENV: 'development' });
  assert.equal(devSet.has('http://localhost:5173'), true);
  assert.equal(devSet.has('http://127.0.0.1:5173'), true);

  const prodSet = getAllowedOrigins({
    NODE_ENV: 'production',
    CORS_ORIGINS: 'https://app.fullnesslabs.com/, https://www.fullnesslabs.com',
    CORS_ORIGIN: 'https://portal.fullnesslabs.com/',
    CLIENT_ORIGIN: '*',
  });
  assert.equal(prodSet.has('https://app.fullnesslabs.com'), true);
  assert.equal(prodSet.has('https://www.fullnesslabs.com'), true);
  assert.equal(prodSet.has('https://portal.fullnesslabs.com'), true);
  assert.equal(prodSet.has('http://localhost:5173'), false);
  assert.equal(prodSet.has('*'), false);
});

test('CORS allows same-origin reverse proxy requests in production while blocking cross-origin attacks', async () => {
  const prevEnv = {
    NODE_ENV: process.env.NODE_ENV,
    CORS_ORIGINS: process.env.CORS_ORIGINS,
    CORS_ORIGIN: process.env.CORS_ORIGIN,
    CLIENT_ORIGIN: process.env.CLIENT_ORIGIN,
    FRONTEND_URL: process.env.FRONTEND_URL,
  };
  const { server, baseUrl } = await startHttpServer();

  try {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = '';
    process.env.CORS_ORIGIN = '';
    process.env.CLIENT_ORIGIN = '';
    process.env.FRONTEND_URL = '';

    const proxySameOrigin = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://resume.example.com',
        'X-Forwarded-Proto': 'https',
        'X-Forwarded-Host': 'resume.example.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(proxySameOrigin.status, 204);
    assert.equal(proxySameOrigin.headers.get('access-control-allow-origin'), 'https://resume.example.com');

    const secFetchSameOrigin = await fetch(`${baseUrl}/api/health`, {
      headers: {
        Origin: 'https://resume.example.com',
        'X-Forwarded-Host': 'resume.example.com',
        'Sec-Fetch-Site': 'same-origin',
      },
    });
    assert.equal(secFetchSameOrigin.status, 200);
    assert.equal(secFetchSameOrigin.headers.get('access-control-allow-origin'), 'https://resume.example.com');

    const crossSiteBlocked = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://evil.example.com',
        'X-Forwarded-Proto': 'https',
        'X-Forwarded-Host': 'resume.example.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(crossSiteBlocked.status, 403);
    assert.equal(crossSiteBlocked.headers.get('access-control-allow-origin'), null);

    const schemeDowngradeBlocked = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://resume.example.com',
        'X-Forwarded-Proto': 'https',
        'X-Forwarded-Host': 'resume.example.com',
        'Sec-Fetch-Site': 'cross-site',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(schemeDowngradeBlocked.status, 403);
    assert.equal(schemeDowngradeBlocked.headers.get('access-control-allow-origin'), null);
  } finally {
    for (const [key, value] of Object.entries(prevEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await new Promise((r) => server.close(r));
  }
});

test('cookieOptions sets cross-origin production defaults and honors explicit overrides', () => {
  const prev = {
    NODE_ENV: process.env.NODE_ENV,
    COOKIE_SAME_SITE: process.env.COOKIE_SAME_SITE,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    COOKIE_DOMAIN: process.env.COOKIE_DOMAIN,
  };
  try {
    process.env.NODE_ENV = 'development';
    delete process.env.COOKIE_SAME_SITE;
    delete process.env.COOKIE_SECURE;
    delete process.env.COOKIE_DOMAIN;
    assert.deepEqual(cookieOptions(1000), {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/api',
      maxAge: 1000,
    });

    process.env.NODE_ENV = 'production';
    assert.deepEqual(cookieOptions(1000), {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/api',
      maxAge: 1000,
    });

    process.env.COOKIE_SAME_SITE = ' None ';
    process.env.COOKIE_SECURE = 'false';
    assert.equal(cookieOptions().sameSite, 'none');
    assert.equal(cookieOptions().secure, true);

    process.env.COOKIE_SAME_SITE = 'lax';
    process.env.COOKIE_SECURE = 'false';
    process.env.COOKIE_DOMAIN = ' .fullnesslabs.tech ';
    assert.deepEqual(cookieOptions(), {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/api',
      domain: '.fullnesslabs.tech',
    });
  } finally {
    for (const [key, value] of Object.entries(prev)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('CORS preflight and origin enforcement work for dev and production configurations', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevCors = process.env.CORS_ORIGINS;
  const prevClient = process.env.CLIENT_ORIGIN;

  const { server, baseUrl } = await startHttpServer();

  try {
    // 1. Development mode allows localhost, alternate dev ports & private LAN origins, while blocking external origins
    process.env.NODE_ENV = 'development';
    assert.equal(isLocalDevOrigin('http://localhost:5175'), true);
    assert.equal(isLocalDevOrigin('http://192.168.1.42:5173'), true);
    assert.equal(isLocalDevOrigin('https://evil.example.com'), false);

    const devPreflight = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://127.0.0.1:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type, Authorization',
      },
    });
    assert.equal(devPreflight.status, 204);
    assert.equal(devPreflight.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');
    assert.equal(devPreflight.headers.get('access-control-allow-credentials'), 'true');
    assert.match(devPreflight.headers.get('access-control-allow-headers') || '', /Authorization/i);

    const devAltPortPreflight = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://192.168.1.42:5175',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type',
      },
    });
    assert.equal(devAltPortPreflight.status, 204);
    assert.equal(devAltPortPreflight.headers.get('access-control-allow-origin'), 'http://192.168.1.42:5175');

    const devExternalBlocked = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://evil.example.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(devExternalBlocked.status, 403);
    assert.equal(devExternalBlocked.headers.get('access-control-allow-origin'), null);

    // 2. Health endpoint
    const health = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    // 3. Production mode blocks unauthorized origins and allows configured origin
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'https://app.fullnesslabs.com/';
    process.env.CLIENT_ORIGIN = '';

    const prodAllowed = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://app.fullnesslabs.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(prodAllowed.status, 204);
    assert.equal(
      prodAllowed.headers.get('access-control-allow-origin'),
      'https://app.fullnesslabs.com'
    );

    const prodBlocked = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://evil.example.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(prodBlocked.status, 403);
    assert.equal(prodBlocked.headers.get('access-control-allow-origin'), null);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    process.env.CORS_ORIGINS = prevCors;
    process.env.CLIENT_ORIGIN = prevClient;
    await new Promise((r) => server.close(r));
  }
});

test('End-to-end Auth, OTP, and Resume CRUD APIs with Origin and Cookies', async (t) => {
  const mongodPath = path.join(os.homedir(), '.cache', 'mongodb-binaries', 'mongod-x64-arch-7.0.24');
  if (!fs.existsSync(mongodPath) && !process.env.TEST_MONGODB_URI) {
    t.skip('No local mongod binary or TEST_MONGODB_URI available');
    return;
  }

  const previousMailEnv = Object.fromEntries(['RESEND_API_KEY','RESEND_BASE_URL','MAIL_FROM','EMAIL_FROM','SMTP_HOST','SMTP_USER','SMTP_PASS'].map((key) => [key, process.env[key]]));
  process.env.NODE_ENV = 'development';
  process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters-long';
  process.env.RESEND_API_KEY = 'test-provider-key';
  process.env.MAIL_FROM = 'Fullness Labs <no-reply@example.org>';
  process.env.SMTP_HOST = '';
  process.env.SMTP_USER = '';
  process.env.SMTP_PASS = '';

  let mongodProc = null;
  let dbDir = null;
  let mongoUri = process.env.TEST_MONGODB_URI;

  if (!mongoUri) {
    dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fl-resume-mongod-'));
    const mongoPort = 27099;
    mongodProc = spawn(mongodPath, ['--dbpath', dbDir, '--port', String(mongoPort), '--bind_ip', '127.0.0.1'], {
      stdio: 'ignore',
    });
    mongoUri = `mongodb://127.0.0.1:${mongoPort}/fullness_labs_test`;
    await waitForPort(mongoPort);
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  } else {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  }

  const deliveredMessages = [];
  const mailServer = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    deliveredMessages.push(JSON.parse(raw));
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: `test-email-${deliveredMessages.length}` }));
  });
  await new Promise((resolve) => mailServer.listen(0, '127.0.0.1', resolve));
  process.env.RESEND_BASE_URL = `http://127.0.0.1:${mailServer.address().port}`;
  const { server, baseUrl } = await startHttpServer();
  const origin = 'http://localhost:5173';
  const cookieJar = new Map();

  function updateCookies(res) {
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const raw of setCookies) {
      const [pair] = raw.split(';');
      const eq = pair.indexOf('=');
      if (eq > 0) {
        const k = pair.slice(0, eq).trim();
        const v = pair.slice(eq + 1).trim();
        if (!v) cookieJar.delete(k);
        else cookieJar.set(k, v);
      }
    }
  }

  function cookieHeader() {
    return [...cookieJar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
  }

  try {
    // Codes are captured only by a local provider fixture; application logs stay clean.
    const getLatestOtp = () => deliveredMessages.at(-1)?.text?.match(/OTP: (\d{6})/)?.[1] || '';

    const email = `cors-test-${Date.now()}@example.com`;
    const password = 'Password1234';

    // Register
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email, password, acceptedTerms: true }),
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.headers.get('access-control-allow-origin'), origin);
    let capturedOtp = getLatestOtp();
    assert.match(capturedOtp, /^\d{6}$/);
    assert.deepEqual(deliveredMessages.at(-1).to, [email]);
    const firstOtp = capturedOtp;

    // Duplicate registration returns 409
    const dupReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email, password, acceptedTerms: true }),
    });
    assert.equal(dupReg.status, 409);

    const secondEmail = `cors-test-second-${Date.now()}@example.net`;
    const secondRegistration = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Second Test User', email: secondEmail, password, acceptedTerms: true }),
    });
    assert.equal(secondRegistration.status, 201);
    const secondDelivery = deliveredMessages.at(-1);
    const secondOtp = secondDelivery.text.match(/OTP: (\d{6})/)?.[1] || '';
    assert.deepEqual(secondDelivery.to, [secondEmail]);
    assert.match(secondOtp, /^\d{6}$/);
    assert.notEqual(secondOtp, capturedOtp);

    // Resend OTP issues a new code and invalidates the old one
    const existingUser = await mongoose.connection.collection('users').findOne({ email });
    await mongoose.connection.collection('otps').updateOne({ userId: existingUser._id, purpose: 'verify-email' }, { $set: { createdAt: new Date(Date.now() - 61_000) } });
    const resend = await fetch(`${baseUrl}/api/auth/resend-otp`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    assert.equal(resend.status, 200);
    capturedOtp = getLatestOtp();
    assert.match(capturedOtp, /^\d{6}$/);

    // Incorrect OTP is rejected with 400
    const wrongOtp = capturedOtp === '000000' ? '111111' : '000000';
    const badVerify = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp: wrongOtp }),
    });
    assert.equal(badVerify.status, 400);

    // Expired OTP is rejected with 400
    const userDoc = await mongoose.connection.collection('users').findOne({ email });
    await mongoose.connection.collection('otps').updateOne(
      { userId: userDoc._id, purpose: 'verify-email' },
      { $set: { expiresAt: new Date(Date.now() - 1000) } }
    );
    const expiredVerify = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp: capturedOtp }),
    });
    assert.equal(expiredVerify.status, 400);

    // Resend again so a fresh valid OTP exists (and old firstOtp stays invalid if distinct)
    await mongoose.connection.collection('otps').updateOne({ userId: userDoc._id, purpose: 'verify-email' }, { $set: { createdAt: new Date(Date.now() - 61_000) } });
    const finalResend = await fetch(`${baseUrl}/api/auth/resend-otp`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    assert.equal(finalResend.status, 200);
    capturedOtp = getLatestOtp();
    if (firstOtp !== capturedOtp) {
      const staleVerify = await fetch(`${baseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: firstOtp }),
      });
      assert.equal(staleVerify.status, 400);
    }

    // Protected route without auth returns 401
    const unauthMe = await fetch(`${baseUrl}/api/auth/me`, { headers: { Origin: origin } });
    assert.equal(unauthMe.status, 401);

    // Unverified user login returns 403
    const unverifiedLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(unverifiedLogin.status, 403);

    // Verify OTP (supports accidental surrounding whitespace)
    const verify = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp: ` ${capturedOtp} ` }),
    });
    assert.equal(verify.status, 200);
    updateCookies(verify);
    assert.ok(cookieJar.has('accessToken'));
    assert.ok(cookieJar.has('refreshToken'));

    // Re-verifying an already-verified email returns an explicit already-verified message
    const duplicateVerify = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp: capturedOtp }),
    });
    assert.equal(duplicateVerify.status, 400);
    const dupBody = await duplicateVerify.json();
    assert.match(dupBody.message, /already verified/i);

    // Refresh Token (rotates token and invalidates old refresh token)
    const oldCookieHeader = cookieHeader();
    const refresh = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: oldCookieHeader },
    });
    assert.equal(refresh.status, 200);
    updateCookies(refresh);

    const replayRefresh = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: oldCookieHeader },
    });
    assert.equal(replayRefresh.status, 401);

    // Protected API access succeeds with valid cookies
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Origin: origin, Cookie: cookieHeader() },
    });
    assert.equal(meRes.status, 200);

    // Create Resume
    const createRes = await fetch(`${baseUrl}/api/resumes`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: cookieHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'CORS Verified Resume', category: 'software-developer' }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = await createRes.json();
    const resumeId = createdBody.data._id;

    // Retrieve & Edit Resume
    const getRes = await fetch(`${baseUrl}/api/resumes/${resumeId}`, {
      headers: { Origin: origin, Cookie: cookieHeader() },
    });
    assert.equal(getRes.status, 200);

    const patchRes = await fetch(`${baseUrl}/api/resumes/${resumeId}`, {
      method: 'PATCH',
      headers: { Origin: origin, Cookie: cookieHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(patchRes.status, 200);

    // Delete Resume
    const delRes = await fetch(`${baseUrl}/api/resumes/${resumeId}`, {
      method: 'DELETE',
      headers: { Origin: origin, Cookie: cookieHeader() },
    });
    assert.equal(delRes.status, 200);

    // Logout revokes session and invalidates refresh token
    const logoutCookieHeader = cookieHeader();
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: logoutCookieHeader },
    });
    assert.equal(logoutRes.status, 200);

    const postLogoutRefresh = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: logoutCookieHeader },
    });
    assert.equal(postLogoutRefresh.status, 401);

    // Incorrect login credentials rejected with 401
    const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'WrongPassword123' }),
    });
    assert.equal(badLoginRes.status, 401);

    // Forgot & Reset Password
    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    assert.equal(forgotRes.status, 200);
    const resetOtp = getLatestOtp();

    const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp: resetOtp, password: 'NewPassword123' }),
    });
    assert.equal(resetRes.status, 200);

    // Login with new password (including whitespace and uppercase email)
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `  ${email.toUpperCase()}  `, password: 'NewPassword123' }),
    });
    assert.equal(loginRes.status, 200);

    // User without passwordHash returns 401 instead of 500
    await mongoose.connection.collection('users').insertOne({
      name: 'Legacy User',
      email: 'legacy@example.com',
      emailVerified: true,
    });
    const legacyLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'legacy@example.com', password: 'NewPassword123' }),
    });
    assert.equal(legacyLogin.status, 401);

  } finally {
    for (const [key, value] of Object.entries(previousMailEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await new Promise((r) => server.close(r));
    await new Promise((r) => mailServer.close(r));
    await mongoose.disconnect();
    if (mongodProc) {
      mongodProc.kill('SIGTERM');
      await new Promise((resolve) => {
        mongodProc.once('exit', resolve);
        setTimeout(resolve, 2000);
      });
    }
    if (dbDir) {
      fs.rmSync(dbDir, { recursive: true, force: true });
    }
  }
});
