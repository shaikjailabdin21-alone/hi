import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { Otp } from '../models/Otp.js';
import { AppError } from '../utils/AppError.js';
import { sendOtpEmail } from '../emails/emailService.js';

const MAX_OTP_ATTEMPTS = 5;

export function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

export async function issueOtpForUser({ user, purpose, enforceCooldown = false }) {
  if (enforceCooldown) {
    const latest = await Otp.findOne({ userId: user._id, purpose, usedAt: null }).sort({
      createdAt: -1,
    });
    if (latest) {
      const elapsedSeconds = (Date.now() - latest.lastSentAt.getTime()) / 1000;
      const cooldown = env.otpResendCooldownSeconds;
      if (elapsedSeconds < cooldown) {
        const retryAfter = Math.ceil(cooldown - elapsedSeconds);
        throw new AppError(
          `Please wait ${retryAfter} seconds before requesting another verification code`,
          429,
          'OTP_COOLDOWN',
          [{ retryAfter }]
        );
      }
    }
  }

  // Invalidate any prior unused OTPs for this purpose
  await Otp.deleteMany({ userId: user._id, purpose, usedAt: null });

  const plainOtp = generateSixDigitOtp();
  const hashedOtp = await bcrypt.hash(plainOtp, env.bcryptRounds);
  const expiresAt = new Date(Date.now() + env.otpExpiresMinutes * 60 * 1000);

  await Otp.create({
    userId: user._id,
    hashedOtp,
    purpose,
    attempts: 0,
    lastSentAt: new Date(),
    expiresAt,
  });

  await sendOtpEmail({
    to: user.email,
    name: user.name,
    otp: plainOtp,
    purpose,
  });

  return {
    expiresInSeconds: env.otpExpiresMinutes * 60,
    resendCooldownSeconds: env.otpResendCooldownSeconds,
  };
}

export async function verifyUserOtp({ userId, purpose, plainOtp }) {
  const otpRecord = await Otp.findOne({
    userId,
    purpose,
    usedAt: null,
  }).sort({ createdAt: -1 });

  if (!otpRecord) {
    throw new AppError(
      'No active verification code found. Please request a new code.',
      400,
      'OTP_NOT_FOUND'
    );
  }

  if (otpRecord.expiresAt.getTime() <= Date.now()) {
    throw new AppError(
      'Verification code has expired. Please request a new code.',
      400,
      'OTP_EXPIRED'
    );
  }

  if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
    throw new AppError(
      'Maximum verification attempts exceeded. Please request a new code.',
      429,
      'OTP_MAX_ATTEMPTS'
    );
  }

  const isMatch = await bcrypt.compare(plainOtp, otpRecord.hashedOtp);
  if (!isMatch) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - otpRecord.attempts);
    throw new AppError(
      `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      400,
      'OTP_INVALID'
    );
  }

  otpRecord.usedAt = new Date();
  await otpRecord.save();

  return true;
}
