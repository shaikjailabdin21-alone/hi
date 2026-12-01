import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import {
  normalizeOrigin,
  isLocalDevOrigin,
  getAllowedOrigins,
  isOriginAllowed,
} from '../../src/config/cors.js';
import { createApp } from '../../src/app.js';
import {
  getRefreshCookieOptions,
  getClearCookieOptions,
} from '../../src/services/tokenService.js';
import { normalizeSmtpHost } from '../../src/emails/emailService.js';

describe('CORS & Origin Security Configuration', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('normalizes valid HTTP/HTTPS origins and rejects wildcards or malformed origins', () => {
    expect(normalizeOrigin('https://app.fullnesslabs.com/')).toBe(
      'https://app.fullnesslabs.com'
    );
    expect(normalizeOrigin('  HTTP://Localhost:5173/// ')).toBe(
      'http://localhost:5173'
    );
    expect(normalizeOrigin('*')).toBeNull();
    expect(normalizeOrigin('https://*.fullnesslabs.com')).toBeNull();
    expect(normalizeOrigin('javascript:alert(1)')).toBeNull();
    expect(normalizeOrigin('not-a-valid-url')).toBeNull();
  });

  it('recognizes local development origins safely', () => {
    expect(isLocalDevOrigin('http://localhost:5173')).toBe(true);
    expect(isLocalDevOrigin('http://127.0.0.1:5174/')).toBe(true);
    expect(isLocalDevOrigin('http://[::1]:5173')).toBe(true);
    expect(isLocalDevOrigin('https://evil.example.com')).toBe(false);
  });

  it('allows multiple configured origins and local dev origins in dev while enforcing strict allowlists in production', () => {
    const devEnv = { NODE_ENV: 'development' };
    const devAllowed = getAllowedOrigins(devEnv);
    expect(devAllowed.has('http://localhost:5173')).toBe(true);
    expect(devAllowed.has('http://127.0.0.1:5173')).toBe(true);
    expect(isOriginAllowed('http://127.0.0.1:5179', devEnv)).toBe(true);
    expect(isOriginAllowed('https://untrusted.example.com', devEnv)).toBe(false);

    const prodEnv = {
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://app.fullnesslabs.com/, https://www.fullnesslabs.com',
      CLIENT_URL: 'https://studio.fullnesslabs.com/',
      FRONTEND_URL: '*',
    };
    const prodAllowed = getAllowedOrigins(prodEnv);
    expect(prodAllowed.has('https://app.fullnesslabs.com')).toBe(true);
    expect(prodAllowed.has('https://www.fullnesslabs.com')).toBe(true);
    expect(prodAllowed.has('https://studio.fullnesslabs.com')).toBe(true);
    expect(prodAllowed.has('*')).toBe(false);
    expect(prodAllowed.has('http://localhost:5173')).toBe(false);

    expect(isOriginAllowed('https://app.fullnesslabs.com', prodEnv)).toBe(true);
    expect(isOriginAllowed('http://localhost:5173', prodEnv)).toBe(false);
    expect(isOriginAllowed('https://evil.example.com', prodEnv)).toBe(false);
  });

  it('handles OPTIONS preflight requests and blocks disallowed origins with 403', async () => {
    process.env.NODE_ENV = 'development';
    const app = createApp();

    const devPreflight = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'http://127.0.0.1:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization');

    expect(devPreflight.status).toBe(204);
    expect(devPreflight.headers['access-control-allow-origin']).toBe(
      'http://127.0.0.1:5173'
    );
    expect(devPreflight.headers['access-control-allow-credentials']).toBe('true');
    expect(devPreflight.headers['access-control-allow-headers']).toMatch(/Authorization/i);
    expect(devPreflight.headers['access-control-allow-methods']).toMatch(/PATCH/);

    const healthRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173'
    );
    expect(healthRes.headers['access-control-allow-credentials']).toBe('true');

    // Switch dynamically to production rules on same app
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'https://app.fullnesslabs.com/';
    process.env.CLIENT_URL = '';

    const prodAllowed = await request(app)
      .options('/api/resumes')
      .set('Origin', 'https://app.fullnesslabs.com')
      .set('Access-Control-Request-Method', 'POST');
    expect(prodAllowed.status).toBe(204);
    expect(prodAllowed.headers['access-control-allow-origin']).toBe(
      'https://app.fullnesslabs.com'
    );

    const prodBlocked = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'https://malicious.example.com')
      .set('Access-Control-Request-Method', 'POST');
    expect(prodBlocked.status).toBe(403);
    expect(prodBlocked.body.success).toBe(false);
    expect(prodBlocked.body.error.code).toBe('CORS_ORIGIN_BLOCKED');
    expect(prodBlocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('computes safe refresh & clear cookie attributes across dev and cross-origin prod', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.COOKIE_SAME_SITE;
    delete process.env.COOKIE_SECURE;

    const devCookie = getRefreshCookieOptions(false);
    expect(devCookie.httpOnly).toBe(true);
    expect(devCookie.sameSite).toBe('lax');
    expect(devCookie.secure).toBe(false);
    expect(devCookie.path).toBe('/api/auth');

    process.env.NODE_ENV = 'production';
    const prodCookie = getRefreshCookieOptions(true);
    expect(prodCookie.httpOnly).toBe(true);
    expect(prodCookie.sameSite).toBe('none');
    expect(prodCookie.secure).toBe(true);

    process.env.COOKIE_SAME_SITE = 'none';
    process.env.COOKIE_SECURE = 'false';
    const forcedSecureCookie = getClearCookieOptions();
    // SameSite=None must enforce Secure=true
    expect(forcedSecureCookie.sameSite).toBe('none');
    expect(forcedSecureCookie.secure).toBe(true);
  });

  it('normalizes valid SMTP hosts and rejects @ typo such as smtp@gmail.com', () => {
    expect(normalizeSmtpHost('  smtp.gmail.com  ')).toBe('smtp.gmail.com');
    expect(normalizeSmtpHost('smtps://smtp.gmail.com/')).toBe('smtp.gmail.com');
    expect(() => normalizeSmtpHost('smtp@gmail.com')).toThrow(
      /Did you mean "smtp\.gmail\.com"\?/
    );
  });
});
