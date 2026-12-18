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
import { connectDatabase } from '../src/db.js';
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
    CLIENT_ORIGIN: 'https://app.fullnesslabs.com/, *, https://www.fullnesslabs.com',
  });
  assert.equal(prodSet.has('https://app.fullnesslabs.com'), true);
  assert.equal(prodSet.has('https://www.fullnesslabs.com'), true);
  assert.equal(prodSet.has('http://localhost:5173'), false);
  assert.equal(prodSet.has('*'), false);
});

test('CORS allows same-origin reverse proxy requests in production while blocking cross-origin attacks', async () => {
  const prevEnv = {
    NODE_ENV: process.env.NODE_ENV,
    CLIENT_ORIGIN: process.env.CLIENT_ORIGIN,
  };
  const { server, baseUrl } = await startHttpServer();

  try {
    process.env.NODE_ENV = 'production';
    process.env.CLIENT_ORIGIN = '';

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

test('cookieOptions automatically selects Lax/insecure in development and None/Secure in production', () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevRender = process.env.RENDER;
  try {
    delete process.env.RENDER;
    process.env.NODE_ENV = 'development';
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

    process.env.NODE_ENV = 'development';
    process.env.RENDER = 'true';
    assert.deepEqual(cookieOptions(1000), {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/api',
      maxAge: 1000,
    });
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevRender === undefined) delete process.env.RENDER;
    else process.env.RENDER = prevRender;
  }
});

test('CORS preflight and origin enforcement work for dev and production configurations', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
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

    // 2. Root and Health endpoints accurately reflect DB disconnected state before connect
    const health = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    const healthJson = await health.json();
    assert.deepEqual(healthJson, {
      success: true,
      message: 'Resume Builder API is running',
      database: 'disconnected',
    });

    const rootRes = await fetch(`${baseUrl}/`, { headers: { Origin: 'http://localhost:5173' } });
    assert.equal(rootRes.status, 200);
    const apiBaseRes = await fetch(`${baseUrl}/api`, { headers: { Origin: 'http://localhost:5173' } });
    assert.equal(apiBaseRes.status, 200);

    // Duplicate /api/api prefix collapses cleanly instead of 404
    const dupPrefixRes = await fetch(`${baseUrl}/api/api/templates`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(dupPrefixRes.status, 200);

    // Unknown route returns proper 404 JSON
    const missingRes = await fetch(`${baseUrl}/api/does-not-exist-check`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(missingRes.status, 404);
    assert.equal((await missingRes.json()).message, 'This endpoint does not exist.');

    // Malformed JSON payload returns 400 instead of 500
    const badJsonRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
      body: '{"email":',
    });
    assert.equal(badJsonRes.status, 400);

    // 3. Production mode blocks unauthorized origins and allows configured CLIENT_ORIGIN
    process.env.NODE_ENV = 'production';
    process.env.CLIENT_ORIGIN = 'https://app.fullnesslabs.com/';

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

    const netlifyPreflight = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://fullnesslabs-resume.netlify.app',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type',
      },
    });
    assert.equal(netlifyPreflight.status, 204);
    assert.equal(
      netlifyPreflight.headers.get('access-control-allow-origin'),
      'https://fullnesslabs-resume.netlify.app'
    );
    assert.equal(netlifyPreflight.headers.get('access-control-allow-credentials'), 'true');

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
    process.env.CLIENT_ORIGIN = prevClient;
    await new Promise((r) => server.close(r));
  }
});

test('End-to-end Auth (No OTP) and Resume CRUD APIs with Origin and Cookies', async (t) => {
  const mongodPath = path.join(os.homedir(), '.cache', 'mongodb-binaries', 'mongod-x64-arch-7.0.24');
  if (!fs.existsSync(mongodPath) && !process.env.TEST_MONGODB_URI) {
    t.skip('No local mongod binary or TEST_MONGODB_URI available');
    return;
  }

  process.env.NODE_ENV = 'development';
  process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters-long';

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
    const email = `cors-test-${Date.now()}@example.com`;
    const password = 'Password1234';

    // Protected route without auth returns 401
    const unauthMe = await fetch(`${baseUrl}/api/auth/me`, { headers: { Origin: origin } });
    assert.equal(unauthMe.status, 401);

    // Register saves user with hashed password, logs in automatically via HTTP-only cookies, and creates no OTP records
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email, password, acceptedTerms: true }),
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.headers.get('access-control-allow-origin'), origin);
    const regBody = await reg.json();
    assert.equal(regBody.success, true);
    assert.equal(regBody.data.user.email, email);
    assert.equal('emailVerified' in regBody.data.user, false);
    updateCookies(reg);
    assert.ok(cookieJar.has('accessToken'));
    assert.ok(cookieJar.has('refreshToken'));

    const savedUser = await mongoose.connection.collection('users').findOne({ email });
    assert.ok(savedUser);
    assert.match(savedUser.passwordHash, /^\$2[aby]\$/);
    assert.notEqual(savedUser.passwordHash, password);
    assert.equal(await mongoose.connection.collection('otps').countDocuments({}), 0);

    // Removed OTP / recovery endpoints return 404
    for (const removedPath of ['/api/auth/verify-otp', '/api/auth/resend-otp', '/api/auth/forgot-password', '/api/auth/reset-password']) {
      const removedRes = await fetch(`${baseUrl}${removedPath}`, {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      assert.equal(removedRes.status, 404);
    }

    // Duplicate registration returns 409
    const dupReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email, password, acceptedTerms: true }),
    });
    assert.equal(dupReg.status, 409);

    // Protected API access succeeds immediately after registration
    const postRegMe = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Origin: origin, Cookie: cookieHeader() },
    });
    assert.equal(postRegMe.status, 200);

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

    // Connected health endpoint reports database: "connected"
    const liveHealthRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: origin },
    });
    assert.equal(liveHealthRes.status, 200);
    assert.deepEqual(await liveHealthRes.json(), {
      success: true,
      message: 'Resume Builder API is running',
      database: 'connected',
    });

    // Protected API access succeeds with refreshed cookies
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Origin: origin, Cookie: cookieHeader() },
    });
    assert.equal(meRes.status, 200);

    // Upload Profile Image (valid PNG signature) & reject invalid uploads
    const validPngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const validPngDataUrl = `data:image/png;base64,${validPngBytes.toString('base64')}`;
    const badUploadRes = await fetch(`${baseUrl}/api/uploads/profile-image`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: cookieHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl: 'data:image/png;base64,aW52YWxpZHBheWxvYWRieXRlcw==' }),
    });
    assert.equal(badUploadRes.status, 400);

    const uploadRes = await fetch(`${baseUrl}/api/uploads/profile-image`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: cookieHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl: validPngDataUrl }),
    });
    assert.equal(uploadRes.status, 201);
    const uploadedBody = await uploadRes.json();
    const imageUrl = uploadedBody.data.url;
    assert.match(imageUrl, /^\/api\/uploads\/profile-image\/[a-f0-9]{48}$/);

    // Owner can retrieve uploaded image; unauthenticated requests get 401
    const unauthImgRes = await fetch(`${baseUrl}${imageUrl}`, { headers: { Origin: origin } });
    assert.equal(unauthImgRes.status, 401);
    const ownerImgRes = await fetch(`${baseUrl}${imageUrl}`, {
      headers: { Origin: origin, Cookie: cookieHeader() },
    });
    assert.equal(ownerImgRes.status, 200);
    assert.equal(ownerImgRes.headers.get('content-type'), 'image/png');

    // Create, Read, Update, Delete Resume with full wizard schema
    const createRes = await fetch(`${baseUrl}/api/resumes`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: cookieHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Wizard Verified Resume',
        category: 'IT & Software Developer Resume',
        resumePurpose: 'software',
        selectedTemplate: 'technical',
        profileImage: imageUrl,
        personalInformation: {
          fullName: 'Test User',
          professionalTitle: 'Full Stack Engineer',
          email,
          phone: '+1 555 010 1234',
          location: 'Austin, TX',
          linkedin: 'https://linkedin.com/in/testuser',
          github: 'https://github.com/testuser',
          website: 'https://testuser.dev',
          summary: 'Experienced builder of scalable web applications.',
        },
        education: [{ institution: 'State Tech', degree: 'B.Tech', department: 'CSE', startYear: '2020', endYear: '2024', grade: '9.0 CGPA' }],
        experience: [{ company: 'Acme', jobTitle: 'Engineer', employmentType: 'Full-time', startDate: '2024', endDate: 'Present', responsibilities: 'Built APIs' }],
        skills: [{ category: 'Programming Languages', name: 'TypeScript' }],
        projects: [{ name: 'Resume Builder', technologies: 'React, MongoDB' }],
        certifications: [{ name: 'AWS Dev', organization: 'AWS', issueDate: '2025' }],
        additionalInformation: {
          languages: ['English'],
          achievements: ['Dean List'],
          awards: ['Hackathon Winner'],
          volunteerExperience: ['Mentor'],
          interests: ['Open Source'],
        },
      }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = await createRes.json();
    const resumeId = createdBody.data._id;
    assert.equal(createdBody.data.resumePurpose, 'software');
    assert.equal(createdBody.data.profileImage, imageUrl);
    assert.equal(createdBody.data.selectedTemplate, 'technical');
    assert.equal(createdBody.data.templateId, 'technical');
    assert.equal(createdBody.data.additionalInformation.awards[0], 'Hackathon Winner');

    const getRes = await fetch(`${baseUrl}/api/resumes/${resumeId}`, {
      headers: { Origin: origin, Cookie: cookieHeader() },
    });
    assert.equal(getRes.status, 200);

    // Register a second user and confirm resumes & uploaded images are private to their owner
    const otherEmail = `other-user-${Date.now()}@example.com`;
    const otherReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Other User', email: otherEmail, password, acceptedTerms: true }),
    });
    assert.equal(otherReg.status, 201);
    const otherCookies = (otherReg.headers.getSetCookie ? otherReg.headers.getSetCookie() : [])
      .map((raw) => raw.split(';')[0])
      .join('; ');
    const crossUserResumeRes = await fetch(`${baseUrl}/api/resumes/${resumeId}`, {
      headers: { Origin: origin, Cookie: otherCookies },
    });
    assert.equal(crossUserResumeRes.status, 404);
    const crossUserImgRes = await fetch(`${baseUrl}${imageUrl}`, {
      headers: { Origin: origin, Cookie: otherCookies },
    });
    assert.equal(crossUserImgRes.status, 404);

    const patchRes = await fetch(`${baseUrl}/api/resumes/${resumeId}`, {
      method: 'PATCH',
      headers: { Origin: origin, Cookie: cookieHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed', selectedTemplate: 'executive' }),
    });
    assert.equal(patchRes.status, 200);
    const patchedBody = await patchRes.json();
    assert.equal(patchedBody.data.selectedTemplate, 'executive');
    assert.equal(patchedBody.data.templateId, 'executive');

    const delRes = await fetch(`${baseUrl}/api/resumes/${resumeId}`, {
      method: 'DELETE',
      headers: { Origin: origin, Cookie: cookieHeader() },
    });
    assert.equal(delRes.status, 200);

    // Logout revokes session, clears cookies, and invalidates refresh token
    const logoutCookieHeader = cookieHeader();
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: logoutCookieHeader },
    });
    assert.equal(logoutRes.status, 200);
    updateCookies(logoutRes);
    assert.equal(cookieJar.has('accessToken'), false);
    assert.equal(cookieJar.has('refreshToken'), false);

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

    // Login with registered credentials (including whitespace and uppercase email) sets auth cookies
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `  ${email.toUpperCase()}  `, password }),
    });
    assert.equal(loginRes.status, 200);
    updateCookies(loginRes);
    assert.ok(cookieJar.has('accessToken'));
    assert.ok(cookieJar.has('refreshToken'));

    const postLoginMe = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Origin: origin, Cookie: cookieHeader() },
    });
    assert.equal(postLoginMe.status, 200);

    // User without passwordHash returns 401 instead of 500
    await mongoose.connection.collection('users').insertOne({
      name: 'Legacy User',
      email: 'legacy@example.com',
    });
    const legacyLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'legacy@example.com', password }),
    });
    assert.equal(legacyLogin.status, 401);
  } finally {
    await new Promise((r) => server.close(r));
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

test('Server startup binds immediately, reuses MongoDB connection, and exposes timing/cache/gzip headers', async (t) => {
  const mongodPath = path.join(os.homedir(), '.cache', 'mongodb-binaries', 'mongod-x64-arch-7.0.24');
  if (!fs.existsSync(mongodPath) && !process.env.TEST_MONGODB_URI) {
    t.skip('No local mongod binary or TEST_MONGODB_URI available');
    return;
  }

  let mongodProc = null;
  let dbDir = null;
  let mongoUri = process.env.TEST_MONGODB_URI;

  if (!mongoUri) {
    dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fl-perf-mongod-'));
    const mongoPort = 27100;
    mongodProc = spawn(mongodPath, ['--dbpath', dbDir, '--port', String(mongoPort), '--bind_ip', '127.0.0.1'], {
      stdio: 'ignore',
    });
    mongoUri = `mongodb://127.0.0.1:${mongoPort}/fullness_labs_perf_test`;
    await waitForPort(mongoPort);
  }

  // Verify singleton reuse on concurrent connectDatabase calls
  const [connA, connB] = await Promise.all([connectDatabase(mongoUri), connectDatabase(mongoUri)]);
  assert.equal(connA, connB);
  assert.equal(connA.readyState, 1);
  await mongoose.disconnect();

  // Verify server.js boots and answers /api/health rapidly without blocking on DB
  const apiPort = 4199;
  const serverStart = Date.now();
  const backendDir = fs.existsSync(path.resolve('src/server.js'))
    ? path.resolve('.')
    : path.resolve('backend');
  const srvProc = spawn(process.execPath, ['src/server.js'], {
    cwd: backendDir,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(apiPort),
      MONGODB_URI: mongoUri,
      JWT_SECRET: 'perf-test-jwt-secret-at-least-32-chars',
      JWT_REFRESH_SECRET: 'perf-test-refresh-secret-at-least-32-chars',
      CLIENT_ORIGIN: 'https://fullnesslabs.netlify.app',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let srvLogs = '';
  srvProc.stdout?.on('data', (d) => { srvLogs += d.toString(); });
  srvProc.stderr?.on('data', (d) => { srvLogs += d.toString(); });

  try {
    await waitForPort(apiPort, '127.0.0.1', 30000).catch((e) => {
      throw new Error(`${e.message} (logs: ${srvLogs || 'none'}, exitCode: ${srvProc.exitCode})`);
    });
    const firstHealthStart = Date.now();
    const res1 = await fetch(`http://127.0.0.1:${apiPort}/api/health`);
    const firstHealthMs = Date.now() - firstHealthStart;
    const bootMs = Date.now() - serverStart;
    assert.equal(res1.status, 200);
    assert.ok(res1.headers.get('server-timing')?.startsWith('app;dur='));
    assert.ok(bootMs < 30000, `Expected server startup within 30s, took ${bootMs}ms`);

    const secondStart = Date.now();
    const tplRes = await fetch(`http://127.0.0.1:${apiPort}/api/templates`, {
      headers: { 'Accept-Encoding': 'gzip' },
    });
    const secondMs = Date.now() - secondStart;
    assert.equal(tplRes.status, 200);
    assert.match(tplRes.headers.get('cache-control') || '', /public, max-age=3600/);
    const tplBody = await tplRes.json();
    assert.equal(tplBody.success, true);
    assert.ok(Array.isArray(tplBody.data) && tplBody.data.length >= 6);
    assert.ok(firstHealthMs < 2000 && secondMs < 1000);
  } finally {
    srvProc.kill('SIGTERM');
    await new Promise((resolve) => {
      srvProc.once('exit', resolve);
      setTimeout(resolve, 2000);
    });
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
