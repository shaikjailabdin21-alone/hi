import cors from 'cors';

const DEV_DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

const ORIGIN_ENV_KEYS = ['CLIENT_ORIGIN', 'CORS_ORIGINS', 'CORS_ORIGIN', 'FRONTEND_URL'];

export function normalizeOrigin(rawOrigin) {
  if (!rawOrigin || typeof rawOrigin !== 'string') return null;
  const trimmed = rawOrigin.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === '*') return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return `${parsed.protocol}//${parsed.host}`.toLowerCase();
  } catch {
    return null;
  }
}

function isPrivateIpv4(hostname) {
  const parts = hostname.split('.');
  if (parts.length !== 4 || parts.some((p) => !/^\d+$/.test(p))) return false;
  const octets = parts.map(Number);
  if (octets.some((n) => n < 0 || n > 255)) return false;
  if (octets[0] === 10 || octets[0] === 127) return true;
  if (octets[0] === 192 && octets[1] === 168) return true;
  if (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) return true;
  return false;
}

export function isLocalDevOrigin(rawOrigin) {
  const normalized = normalizeOrigin(rawOrigin);
  if (!normalized) return false;
  try {
    const { hostname } = new URL(normalized);
    const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();
    return (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0:0:0:0:0:0:0:1' ||
      host === '0.0.0.0' ||
      isPrivateIpv4(host)
    );
  } catch {
    return false;
  }
}

export function isTrustedDeploymentOrigin(rawOrigin) {
  const normalized = normalizeOrigin(rawOrigin);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'fullnesslabs.tech' ||
      host.endsWith('.fullnesslabs.tech') ||
      /^[a-z0-9-]+\.netlify\.app$/.test(host)
    );
  } catch {
    return false;
  }
}

export function getAllowedOrigins(env = process.env) {
  const isProduction = String(env.NODE_ENV || '').trim().toLowerCase() === 'production';
  const configuredSources = ORIGIN_ENV_KEYS
    .map((key) => env[key])
    .filter(Boolean)
    .flatMap((entry) => String(entry).split(','));

  const allowed = new Set();

  for (const candidate of configuredSources) {
    const normalized = normalizeOrigin(candidate);
    if (normalized) {
      allowed.add(normalized);
    }
  }

  if (!isProduction) {
    for (const devOrigin of DEV_DEFAULT_ORIGINS) {
      const normalized = normalizeOrigin(devOrigin);
      if (normalized) allowed.add(normalized);
    }
  }

  return allowed;
}

function isSameOriginRequest(req, normalizedOrigin) {
  const secFetchSite = String(req.get('sec-fetch-site') || '').trim().toLowerCase();
  if (secFetchSite === 'cross-site') return false;

  const host = (req.host || req.get('host') || '').trim().toLowerCase();
  if (!host) return false;

  const protocol = String(req.protocol || 'http').trim().toLowerCase();
  const selfOrigin = normalizeOrigin(`${protocol}://${host}`);
  if (selfOrigin && selfOrigin === normalizedOrigin) {
    return true;
  }

  // Handle reverse proxies that forward Host without X-Forwarded-Proto when browser asserts same-origin
  if (secFetchSite === 'same-origin') {
    try {
      const parsedOrigin = new URL(normalizedOrigin);
      const parsedSelf = new URL(`http://${host}`);
      return parsedOrigin.host.toLowerCase() === parsedSelf.host.toLowerCase();
    } catch {
      return false;
    }
  }

  return false;
}

export function createCorsMiddleware(envOverride = null) {
  let lastKey = '';
  let cachedOrigins = new Set();

  function resolveOrigins() {
    const env = envOverride || process.env;
    const key = [
      env.NODE_ENV || '',
      ...ORIGIN_ENV_KEYS.map((k) => env[k] || ''),
    ].join('|');
    if (key !== lastKey) {
      cachedOrigins = getAllowedOrigins(env);
      lastKey = key;
    }
    return cachedOrigins;
  }

  const baseOptions = {
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset', 'X-Response-Time', 'Server-Timing'],
    optionsSuccessStatus: 204,
    maxAge: 600,
  };

  return cors((req, callback) => {
    const requestOrigin = req.headers?.origin;
    // Allow non-browser requests (curl, server-to-server health checks)
    if (!requestOrigin) {
      return callback(null, { ...baseOptions, origin: true });
    }

    const env = envOverride || process.env;
    const isProduction = String(env.NODE_ENV || '').trim().toLowerCase() === 'production';
    const allowedOrigins = resolveOrigins();
    const normalized = normalizeOrigin(requestOrigin);

    if (
      normalized &&
      (allowedOrigins.has(normalized) ||
        isTrustedDeploymentOrigin(normalized) ||
        (!isProduction && isLocalDevOrigin(normalized)) ||
        isSameOriginRequest(req, normalized))
    ) {
      return callback(null, { ...baseOptions, origin: true });
    }

    const err = new Error(`CORS origin blocked: ${requestOrigin} is not an allowed origin.`);
    err.status = 403;
    err.expose = true;
    return callback(err);
  });
}
