import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Session, User } from './models.js';
import { ensureDatabaseConnected } from './db.js';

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

const ACCESS_TOKEN_TTL = '15m';
const ACCESS_TOKEN_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_TOKEN_DAYS = 30;
const REFRESH_TOKEN_MAX_AGE_MS = REFRESH_TOKEN_DAYS * 86_400_000;

export function cookieOptions(maxAge) {
  const isProduction =
    String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production' ||
    String(process.env.RENDER || '').trim().toLowerCase() === 'true';

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/api',
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

export function setAccess(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, getAccessSecret(), {
    expiresIn: ACCESS_TOKEN_TTL,
    issuer: 'fullness-labs',
    audience: 'access',
  });
  res.cookie('accessToken', token, cookieOptions(ACCESS_TOKEN_MAX_AGE_MS));
}

export async function setRefresh(res, userId) {
  const token = jwt.sign(
    { sub: String(userId), jti: randomToken() },
    getRefreshSecret(),
    {
      expiresIn: `${REFRESH_TOKEN_DAYS}d`,
      issuer: 'fullness-labs',
      audience: 'refresh',
    }
  );
  await Session.create({
    userId,
    refreshTokenHash: sha(token),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_MS),
  });
  res.cookie('refreshToken', token, cookieOptions(REFRESH_TOKEN_MAX_AGE_MS));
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
    const dbReady = await ensureDatabaseConnected();
    if (!dbReady) {
      return res.status(503).json({ success: false, message: 'Database service temporarily unavailable. Please try again.' });
    }
    const user = await User.findById(payload.sub)
      .select('_id name email profile createdAt')
      .lean();
    if (!user) {
      return res.status(401).json({ success: false, message: 'Please sign in to continue.' });
    }
    req.user = { ...user, id: String(user._id) };
    next();
  } catch (err) {
    if (err?.name === 'MongoServerSelectionError' || err?.name === 'MongoNetworkError') {
      return res.status(503).json({ success: false, message: 'Database service temporarily unavailable. Please try again.' });
    }
    return res.status(401).json({ success: false, message: 'Your session has expired. Please sign in again.' });
  }
}
