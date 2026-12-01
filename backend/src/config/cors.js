import cors from 'cors';
import { AppError } from '../utils/AppError.js';
import { env } from './env.js';

const LOCAL_DEV_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

const DEFAULT_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

/**
 * Normalizes a candidate origin string into canonical scheme + host (+ port),
 * rejecting wildcards and non-HTTP(S) URLs to prevent insecure credential sharing.
 */
export function normalizeOrigin(rawOrigin) {
  if (!rawOrigin || typeof rawOrigin !== 'string') {
    return null;
  }

  const trimmed = rawOrigin.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === '*' || trimmed.includes('*')) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function isLocalDevOrigin(rawOrigin) {
  const normalized = normalizeOrigin(rawOrigin);
  if (!normalized) return false;

  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'http:' && LOCAL_DEV_HOSTNAMES.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Resolves the explicit allowlist of normalized origins from supported environment variables.
 */
export function getAllowedOrigins(envSource = process.env) {
  const nodeEnv = envSource.NODE_ENV ?? env.nodeEnv;
  const isProd = nodeEnv === 'production';

  const candidates = [
    envSource.CORS_ORIGINS,
    envSource.CORS_ORIGIN,
    envSource.CLIENT_URL,
    envSource.CLIENT_ORIGIN,
    envSource.FRONTEND_URL,
  ]
    .filter(Boolean)
    .flatMap((value) => String(value).split(','));

  const allowed = new Set();

  for (const candidate of candidates) {
    const normalized = normalizeOrigin(candidate);
    if (normalized) {
      allowed.add(normalized);
    }
  }

  if (!isProd && envSource.CORS_STRICT !== 'true') {
    for (const devOrigin of DEFAULT_DEV_ORIGINS) {
      allowed.add(devOrigin);
    }
  }

  return allowed;
}

export function isOriginAllowed(origin, envSource = process.env) {
  if (!origin) {
    return true;
  }

  const normalized = normalizeOrigin(origin);
  if (!normalized) {
    return false;
  }

  const allowed = getAllowedOrigins(envSource);
  if (allowed.has(normalized)) {
    return true;
  }

  const nodeEnv = envSource.NODE_ENV ?? env.nodeEnv;
  const isStrict = envSource.CORS_STRICT === 'true';
  if (nodeEnv !== 'production' && !isStrict && isLocalDevOrigin(normalized)) {
    return true;
  }

  return false;
}

export function createCorsMiddleware(envSource = process.env) {
  return cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin, envSource)) {
        return callback(null, true);
      }

      return callback(
        new AppError(
          `CORS origin blocked: ${origin} is not an allowed origin.`,
          403,
          'CORS_ORIGIN_BLOCKED'
        )
      );
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
    optionsSuccessStatus: 204,
    maxAge: 600,
  });
}
