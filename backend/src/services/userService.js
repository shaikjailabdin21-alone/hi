import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Resume } from '../models/Resume.js';
import { Session } from '../models/Session.js';
import { Otp } from '../models/Otp.js';
import { Activity } from '../models/Activity.js';
import { AppError } from '../utils/AppError.js';

export async function getUserProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const activeSessions = await Session.find({
    userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .limit(10)
    .select('userAgent ipAddress rememberMe createdAt expiresAt');

  return {
    user: user.toSafeDTO(),
    activeSessions: activeSessions.map((s) => ({
      id: s._id.toString(),
      userAgent: s.userAgent || 'Browser session',
      ipAddress: s.ipAddress || 'Unknown',
      rememberMe: s.rememberMe,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
    })),
  };
}

export async function updateUserProfile(userId, payload) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (payload.name !== undefined) {
    user.name = payload.name;
  }
  if (payload.profile) {
    user.profile = {
      ...(user.profile?.toObject ? user.profile.toObject() : user.profile || {}),
      ...payload.profile,
    };
  }
  if (payload.preferences) {
    user.preferences = {
      ...(user.preferences?.toObject
        ? user.preferences.toObject()
        : user.preferences || {}),
      ...payload.preferences,
    };
  }

  await user.save();

  await Activity.create({
    userId: user._id,
    action: 'profile_updated',
    details: 'Updated profile & account preferences',
  });

  return user.toSafeDTO();
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new AppError('Current password is incorrect', 400, 'WRONG_PASSWORD');
  }

  const sameAsCurrent = await bcrypt.compare(newPassword, user.passwordHash);
  if (sameAsCurrent) {
    throw new AppError(
      'New password must be different from your current password',
      400,
      'SAME_PASSWORD'
    );
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await user.save();

  // Revoke active refresh sessions so old tokens cannot continue
  await Session.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await Activity.create({
    userId: user._id,
    action: 'password_changed',
    details: 'Changed account password',
  });

  return true;
}

export async function deleteUserAccount(userId, { password }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Incorrect password confirmation', 400, 'WRONG_PASSWORD');
  }

  await Promise.all([
    Resume.deleteMany({ userId: user._id }),
    Session.deleteMany({ userId: user._id }),
    Otp.deleteMany({ userId: user._id }),
    Activity.deleteMany({ userId: user._id }),
    User.deleteOne({ _id: user._id }),
  ]);

  return true;
}
