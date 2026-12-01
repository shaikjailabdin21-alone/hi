import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Session } from '../models/Session.js';

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      type: 'access',
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

export function generateRefreshToken(userId, sessionId, rememberMe = false) {
  const days = rememberMe ? env.jwtRememberMeDays : env.jwtRefreshExpiresDays;
  return jwt.sign(
    {
      sub: userId.toString(),
      sid: sessionId,
      jti: crypto.randomUUID(),
      type: 'refresh',
    },
    env.jwtRefreshSecret,
    { expiresIn: `${days}d` }
  );
}

function resolveCookiePolicy() {
  const isProd = process.env.NODE_ENV === 'production' || env.isProduction;
  const rawSameSite = (process.env.COOKIE_SAME_SITE || env.cookieSameSite || '')
    .trim()
    .toLowerCase();
  const sameSite = ['lax', 'strict', 'none'].includes(rawSameSite)
    ? rawSameSite
    : isProd
      ? 'none'
      : 'lax';

  const rawSecure = process.env.COOKIE_SECURE ?? env.cookieSecure;
  const secure =
    rawSecure !== undefined && rawSecure !== ''
      ? String(rawSecure).toLowerCase() === 'true' || sameSite === 'none'
      : isProd || sameSite === 'none';

  return { sameSite, secure };
}

export function getRefreshCookieOptions(rememberMe = false) {
  const days = rememberMe ? env.jwtRememberMeDays : env.jwtRefreshExpiresDays;
  const maxAge = days * 24 * 60 * 60 * 1000;
  const { sameSite, secure } = resolveCookiePolicy();
  const domain = process.env.COOKIE_DOMAIN || env.cookieDomain;

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api/auth',
    maxAge,
    ...(domain ? { domain } : {}),
  };
}

export function getClearCookieOptions() {
  const { sameSite, secure } = resolveCookiePolicy();
  const domain = process.env.COOKIE_DOMAIN || env.cookieDomain;

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api/auth',
    ...(domain ? { domain } : {}),
  };
}

export async function createSessionWithTokens({
  user,
  rememberMe = false,
  userAgent = '',
  ipAddress = '',
}) {
  const days = rememberMe ? env.jwtRememberMeDays : env.jwtRefreshExpiresDays;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const sessionId = crypto.randomUUID();
  const refreshToken = generateRefreshToken(user._id, sessionId, rememberMe);
  const refreshTokenHash = hashToken(refreshToken);

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash,
    rememberMe,
    userAgent: String(userAgent || '').slice(0, 300),
    ipAddress: String(ipAddress || '').slice(0, 64),
    expiresAt,
  });

  const accessToken = generateAccessToken(user);

  return {
    session,
    accessToken,
    refreshToken,
    cookieOptions: getRefreshCookieOptions(rememberMe),
  };
}

export function verifyRefreshJwt(token) {
  return jwt.verify(token, env.jwtRefreshSecret);
}
