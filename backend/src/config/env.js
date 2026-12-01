import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';

function getSecret(name, devFallback) {
  const value = process.env[name];
  if (isProduction && (!value || value.startsWith('replace-with-'))) {
    throw new Error(`Missing required production environment secret: ${name}`);
  }
  return value || devFallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  isTest,
  port: Number(process.env.PORT || 5000),
  mongodbUri:
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fullness-labs',
  jwtAccessSecret: getSecret(
    'JWT_ACCESS_SECRET',
    'dev-only-access-secret-change-in-production-32bytes!'
  ),
  jwtRefreshSecret: getSecret(
    'JWT_REFRESH_SECRET',
    'dev-only-refresh-secret-change-in-production-32bytes!'
  ),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresDays: Number(process.env.JWT_REFRESH_EXPIRES_DAYS || 7),
  jwtRememberMeDays: Number(process.env.JWT_REMEMBER_ME_DAYS || 30),
  clientUrl:
    process.env.CLIENT_URL ||
    process.env.CLIENT_ORIGIN ||
    process.env.FRONTEND_URL ||
    'http://localhost:5173',
  corsOrigins: process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || '',
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  cookieSameSite: process.env.COOKIE_SAME_SITE || '',
  cookieSecure: process.env.COOKIE_SECURE ?? '',
  otpExpiresMinutes: Number(process.env.OTP_EXPIRES_MINUTES || 10),
  otpResendCooldownSeconds: Number(
    process.env.OTP_RESEND_COOLDOWN_SECONDS || 60
  ),
  bcryptRounds: isTest ? 4 : Number(process.env.BCRYPT_ROUNDS || 12),
  smtp: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: Number(process.env.SMTP_PORT || 587),
    secure:
      process.env.SMTP_SECURE !== undefined && process.env.SMTP_SECURE !== ''
        ? process.env.SMTP_SECURE === 'true'
        : Number(process.env.SMTP_PORT || 587) === 465,
    user: (process.env.SMTP_USER || '').trim(),
    pass: (process.env.SMTP_PASS || '').trim(),
    from: (
      process.env.SMTP_FROM || 'Fullness Labs <no-reply@fullnesslabs.com>'
    ).trim(),
  },
  ai: {
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    openaiApiKey: (process.env.OPENAI_API_KEY || '').trim(),
    model: (process.env.AI_MODEL || 'gemini-3.5-flash-lite').trim(),
  },
};
