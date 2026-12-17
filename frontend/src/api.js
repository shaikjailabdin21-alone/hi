function isLoopbackUrl(urlString) {
  try {
    const parsed = new URL(urlString);
    const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '0.0.0.0';
  } catch {
    return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(urlString);
  }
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
    const clean = configured.replace(/\/+$/, '');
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
        return '/api';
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
let refreshInFlight = null;

async function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    }).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function request(path, options = {}) {
  const { _retried = false, ...fetchOptions } = options;
  const headers = {
    ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
    ...fetchOptions.headers,
  };

  let response;
  try {
    response = await fetch(`${API}${path}`, {
      credentials: 'include',
      ...fetchOptions,
      headers,
    });
  } catch {
    throw new Error(
      'Unable to reach the Fullness Labs server. Please verify the API URL and CORS configuration.'
    );
  }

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
    const err = new Error(
      body.errors?.[0]?.message || body.message || 'Something went wrong. Please try again.'
    );
    err.status = response.status;
    throw err;
  }
  return body.data;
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
