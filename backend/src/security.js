import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Session, User } from './models.js';

export const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');
export const randomToken = () => crypto.randomBytes(48).toString('base64url');

function getAccessSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters.');
  }
  return secret;
}

function getRefreshSecret() {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_REFRESH_SECRET or JWT_SECRET must be set to at least 32 characters.');
  }
  return secret;
}

export function parseDurationMs(raw, fallbackMs) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw * 1000;
  if (typeof raw !== 'string') return fallbackMs;
  const match = raw.trim().match(/^(\d+)\s*(ms|s|m|h|d)?$/i);
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();
  const multipliers = { ms: 1, s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return amount * (multipliers[unit] || 1000);
}

export function cookieOptions(maxAge) {
  const isProduction = String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production';
  const rawSameSite = String(process.env.COOKIE_SAME_SITE || '').trim().toLowerCase();
  const sameSite = ['lax', 'strict', 'none'].includes(rawSameSite)
    ? rawSameSite
    : isProduction
      ? 'none'
      : 'lax';

  const rawSecure = String(process.env.COOKIE_SECURE || '').trim().toLowerCase();
  // Browsers require Secure=true whenever SameSite=None
  const secure =
    sameSite === 'none'
      ? true
      : rawSecure === 'true'
        ? true
        : rawSecure === 'false'
          ? false
          : isProduction;

  const domain = process.env.COOKIE_DOMAIN?.trim();

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api',
    ...(maxAge !== undefined ? { maxAge } : {}),
    ...(domain ? { domain } : {}),
  };
}

export function setAccess(res, userId) {
  const ttl = process.env.ACCESS_TOKEN_TTL || '15m';
  const maxAge = parseDurationMs(ttl, 15 * 60 * 1000);
  const token = jwt.sign({ sub: String(userId) }, getAccessSecret(), {
    expiresIn: ttl,
    issuer: 'fullness-labs',
    audience: 'access',
  });
  res.cookie('accessToken', token, cookieOptions(maxAge));
}

export async function setRefresh(res, userId) {
  const days = Math.max(1, Number(process.env.REFRESH_TOKEN_DAYS || 30));
  const token = jwt.sign(
    { sub: String(userId), jti: randomToken() },
    getRefreshSecret(),
    {
      expiresIn: `${days}d`,
      issuer: 'fullness-labs',
      audience: 'refresh',
    }
  );
  await Session.create({
    userId,
    refreshTokenHash: sha(token),
    expiresAt: new Date(Date.now() + days * 86_400_000),
  });
  res.cookie('refreshToken', token, cookieOptions(days * 86_400_000));
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, getRefreshSecret(), {
    issuer: 'fullness-labs',
    audience: 'refresh',
  });
}

export function clearAuth(res) {
  const opts = cookieOptions();
  res.clearCookie('accessToken', opts);
  res.clearCookie('refreshToken', opts);
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.accessToken;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Please sign in to continue.' });
    }
    const payload = jwt.verify(token, getAccessSecret(), {
      issuer: 'fullness-labs',
      audience: 'access',
    });
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Please sign in to continue.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Your session has expired. Please sign in again.' });
  }
}
