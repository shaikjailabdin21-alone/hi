import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Session } from '../models/Session.js';
import { AppError } from '../utils/AppError.js';
import {
  createSessionWithTokens,
  hashToken,
  verifyRefreshJwt,
} from './tokenService.js';

export async function registerUser({ name, email, password, userAgent, ipAddress }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    throw new AppError(
      'An account with this email address already exists',
      409,
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
  });

  const { accessToken, refreshToken, cookieOptions } =
    await createSessionWithTokens({
      user,
      rememberMe: false,
      userAgent,
      ipAddress,
    });

  return {
    user: user.toSafeDTO(),
    accessToken,
    refreshToken,
    cookieOptions,
  };
}

export async function loginUser({
  email,
  password,
  rememberMe = false,
  userAgent,
  ipAddress,
}) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    '+passwordHash'
  );

  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const { accessToken, refreshToken, cookieOptions } =
    await createSessionWithTokens({
      user,
      rememberMe,
      userAgent,
      ipAddress,
    });

  return {
    user: user.toSafeDTO(),
    accessToken,
    refreshToken,
    cookieOptions,
  };
}

export async function refreshAuthSession({ refreshToken, userAgent, ipAddress }) {
  if (!refreshToken) {
    throw new AppError('Refresh token is missing', 401, 'NO_REFRESH_TOKEN');
  }

  let payload;
  try {
    payload = verifyRefreshJwt(refreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  if (payload.type !== 'refresh' || !payload.sub) {
    throw new AppError('Invalid refresh token payload', 401, 'INVALID_REFRESH_TOKEN');
  }

  const tokenHash = hashToken(refreshToken);
  const existingSession = await Session.findOne({ refreshTokenHash: tokenHash });

  if (!existingSession) {
    throw new AppError('Session not found or expired', 401, 'SESSION_NOT_FOUND');
  }

  if (existingSession.revokedAt) {
    // Token reuse detected — revoke all user sessions defensively
    await Session.updateMany(
      { userId: existingSession.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    throw new AppError(
      'Refresh token reuse detected. Please log in again.',
      401,
      'TOKEN_REUSE_DETECTED'
    );
  }

  if (existingSession.expiresAt.getTime() <= Date.now()) {
    throw new AppError('Session has expired. Please log in again.', 401, 'SESSION_EXPIRED');
  }

  const user = await User.findById(existingSession.userId);
  if (!user) {
    throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
  }

  // Rotate refresh token
  existingSession.revokedAt = new Date();
  await existingSession.save();

  const { accessToken, refreshToken: newRefreshToken, cookieOptions } =
    await createSessionWithTokens({
      user,
      rememberMe: existingSession.rememberMe,
      userAgent,
      ipAddress,
    });

  return {
    user: user.toSafeDTO(),
    accessToken,
    refreshToken: newRefreshToken,
    cookieOptions,
  };
}

export async function logoutSession(refreshToken) {
  if (!refreshToken) return;
  const tokenHash = hashToken(refreshToken);
  await Session.updateOne(
    { refreshTokenHash: tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function logoutAllSessions(userId) {
  await Session.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}
