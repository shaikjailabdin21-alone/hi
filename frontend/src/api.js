function isLoopbackUrl(urlString) {
  try {
    const parsed = new URL(urlString);
    const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '0.0.0.0';
  } catch {
    return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(urlString);
  }
}

const RENDER_BACKEND_API_URL = 'https://hi-pzad.onrender.com/api';

function normalizeApiUrlString(rawUrl) {
  let clean = rawUrl.trim().replace(/\/+$/, '');
  clean = clean.replace(/(\/api){2,}$/i, '/api');
  if (/^https?:\/\//i.test(clean)) {
    try {
      const parsed = new URL(clean);
      const pathname = parsed.pathname.replace(/\/+$/, '');
      if (!pathname || pathname === '') {
        parsed.pathname = '/api';
      } else if (!pathname.endsWith('/api')) {
        parsed.pathname = `${pathname}/api`;
      } else {
        parsed.pathname = pathname;
      }
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    } catch {
      return clean;
    }
  }
  return clean;
}

export function resolveApiBaseUrl(env = import.meta.env) {
  const configured = typeof env?.VITE_API_URL === 'string' ? env.VITE_API_URL.trim() : '';
  const browserHostname =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname.replace(/^\[|\]$/g, '').toLowerCase()
      : '';
  const isBrowserLocalhost = browserHostname === 'localhost';
  const isBrowserLoopback =
    browserHostname === 'localhost' || browserHostname === '127.0.0.1' || browserHostname === '::1';

  if (configured) {
    const clean = normalizeApiUrlString(configured);
    if (env?.DEV && browserHostname && !isBrowserLocalhost && isLoopbackUrl(clean)) {
      try {
        const targetHost = new URL(clean).hostname.replace(/^\[|\]$/g, '').toLowerCase();
        if (targetHost === 'localhost' || targetHost !== browserHostname) {
          return '/api';
        }
      } catch {
        return '/api';
      }
    }
    if (env?.PROD && isLoopbackUrl(clean)) {
      if (!browserHostname || !isBrowserLoopback) {
        return browserHostname.endsWith('.netlify.app') ? RENDER_BACKEND_API_URL : '/api';
      }
      try {
        const targetHost = new URL(clean).hostname.replace(/^\[|\]$/g, '').toLowerCase();
        if (targetHost !== browserHostname) {
          return '/api';
        }
      } catch {
        return '/api';
      }
    }
    return clean;
  }

  if (env?.PROD) {
    if (browserHostname.endsWith('.netlify.app')) {
      return RENDER_BACKEND_API_URL;
    }
    // Never fall back to localhost in production builds; use same-origin /api reverse proxy path
    return '/api';
  }

  if (env?.DEV && browserHostname && !isBrowserLocalhost) {
    // Use Vite's /api proxy for 127.0.0.1, LAN IP, or tunnel origins so requests stay same-origin with cookies
    return '/api';
  }

  return 'http://localhost:4000/api';
}

const API = resolveApiBaseUrl();
const DEFAULT_REQUEST_TIMEOUT_MS = 20000;
const SESSION_HINT_KEY = 'fl_session_hint';
let refreshInFlight = null;
const inflightGets = new Map();

export function hasSessionHint() {
  try {
    return typeof window !== 'undefined' && window.localStorage?.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSessionHint(active) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (active) {
      window.localStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      window.localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    /* ignore storage errors */
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS) {
  const { signal: externalSignal, ...restOptions } = options;
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer =
    typeof timeoutMs === 'number' && timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  try {
    return await fetch(url, {
      ...restOptions,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      const timeoutErr = new Error('Request timed out. The server may be waking up — please try again.');
      timeoutErr.code = 'TIMEOUT';
      throw timeoutErr;
    }
    if (err?.name === 'AbortError' && externalSignal?.aborted) {
      throw err;
    }
    throw new Error(
      'Unable to reach the Fullness Labs server. Please verify the API URL and CORS configuration.'
    );
  } finally {
    if (timer) clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

async function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = fetchWithTimeout(
      `${API}/auth/refresh`,
      {
        method: 'POST',
        credentials: 'include',
      },
      DEFAULT_REQUEST_TIMEOUT_MS
    ).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function request(path, options = {}) {
  const { _retried = false, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS, ...fetchOptions } = options;
  const cleanPath = String(path || '').startsWith('/api/')
    ? String(path).slice(4)
    : path === '/api'
      ? ''
      : path;
  const method = String(fetchOptions.method || 'GET').toUpperCase();
  const canDeduplicate = method === 'GET' && !_retried && !fetchOptions.signal;

  if (canDeduplicate && inflightGets.has(cleanPath)) {
    return inflightGets.get(cleanPath);
  }

  const headers = {
    ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
    ...fetchOptions.headers,
  };

  const run = async () => {
    const response = await fetchWithTimeout(
      `${API}${cleanPath}`,
      {
        credentials: 'include',
        ...fetchOptions,
        headers,
      },
      timeoutMs
    );

    let body = {};
    try {
      body = await response.json();
    } catch {
      /* empty response */
    }

    if (response.status === 401 && !_retried && path !== '/auth/refresh' && path !== '/auth/login') {
      try {
        const refreshed = await refreshSession();
        if (refreshed.ok) {
          return request(path, { ...options, _retried: true });
        }
      } catch {
        // Fall through to standard 401 error below
      }
    }

    if (!response.ok) {
      if (response.status === 401) {
        setSessionHint(false);
      }
      const err = new Error(
        body.errors?.[0]?.message || body.message || 'Something went wrong. Please try again.'
      );
      err.status = response.status;
      throw err;
    }
    return body.data;
  };

  if (!canDeduplicate) {
    return run();
  }

  const pending = run().finally(() => {
    inflightGets.delete(cleanPath);
  });
  inflightGets.set(cleanPath, pending);
  return pending;
}

export function resolveMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:image\/|blob:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/api/')) {
    return `${API.replace(/\/$/, '')}${trimmed.slice(4)}`;
  }
  return trimmed;
}

export const api = {
  me: () => request('/auth/me'),
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  resumes: () => request('/resumes'),
  resume: (id) => request(`/resumes/${id}`),
  create: (data) => request('/resumes', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/resumes/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  duplicate: (id) => request(`/resumes/${id}/duplicate`, { method: 'POST' }),
  remove: (id) => request(`/resumes/${id}`, { method: 'DELETE' }),
  uploadProfileImage: (dataUrl) =>
    request('/uploads/profile-image', { method: 'POST', body: JSON.stringify({ dataUrl }) }),
  deleteProfileImage: (token) => request(`/uploads/profile-image/${token}`, { method: 'DELETE' }),
  templates: () => request('/templates'),
  improve: (data) => request('/ai/improve', { method: 'POST', body: JSON.stringify(data) }),
  analyze: (data) => request('/ai/analyze', { method: 'POST', body: JSON.stringify(data) }),
  profile: (data) => request('/users/profile', { method: 'PATCH', body: JSON.stringify(data) }),
};
