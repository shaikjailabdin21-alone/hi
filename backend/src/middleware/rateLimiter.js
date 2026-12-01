import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createLimiter({ windowMs, max, code, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.isTest && process.env.ENABLE_TEST_RATE_LIMIT !== 'true',
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code,
          message,
          details: [],
        },
      });
    },
  });
}

export const apiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  code: 'RATE_LIMITED',
  message: 'Too many requests. Please slow down and try again shortly.',
});

export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  code: 'AUTH_RATE_LIMITED',
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

export const otpLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  code: 'OTP_RATE_LIMITED',
  message: 'Too many OTP requests. Please wait before trying again.',
});

export const aiLimiter = createLimiter({
  windowMs: 10 * 60 * 1000,
  max: 60,
  code: 'AI_RATE_LIMITED',
  message: 'AI assistant usage limit reached temporarily. Please wait a few minutes.',
});
