export function resolveApiBaseUrl(envSource = import.meta.env) {
  const configured = (
    envSource?.VITE_API_BASE_URL ||
    envSource?.VITE_API_URL ||
    ''
  ).trim();

  if (configured) {
    return configured.replace(/\/+$/, '');
  }

  if (envSource?.PROD) {
    return '/api';
  }

  return 'http://localhost:5000/api';
}

const API_BASE_URL = resolveApiBaseUrl();

let accessTokenMemory = null;
let refreshPromise = null;
let onAuthExpiredCallback = null;

export function setAccessToken(token) {
  accessTokenMemory = token || null;
}

export function getAccessToken() {
  return accessTokenMemory;
}

export function registerAuthExpiredHandler(handler) {
  onAuthExpiredCallback = handler;
}

export class ApiError extends Error {
  constructor(message, status, code, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function performRefresh() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      let res;
      try {
        res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });
      } catch {
        throw new ApiError(
          'Unable to reach the Fullness Labs server. Check your connection, backend status, or CORS configuration.',
          0,
          'NETWORK_ERROR'
        );
      }

      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.success) {
        setAccessToken(null);
        throw new ApiError(
          body?.error?.message || 'Session expired',
          res.status,
          body?.error?.code || 'SESSION_EXPIRED'
        );
      }
      const nextToken = body.data?.accessToken;
      setAccessToken(nextToken);
      return body.data;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, skipAuth = false, _isRetry = false } = {}
) {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const requestHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (!skipAuth && accessTokenMemory) {
    requestHeaders.Authorization = `Bearer ${accessTokenMemory}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'include',
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the Fullness Labs server. Check your connection, backend URL, or CORS configuration.',
      0,
      'NETWORK_ERROR'
    );
  }

  const parsed = await response.json().catch(() => null);

  // Attempt single safe token refresh if access token expired
  const isRefreshEligible =
    response.status === 401 &&
    !_isRetry &&
    !skipAuth &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh');

  if (isRefreshEligible) {
    try {
      await performRefresh();
      return apiRequest(path, { method, body, headers, skipAuth, _isRetry: true });
    } catch (refreshError) {
      if (onAuthExpiredCallback) {
        onAuthExpiredCallback();
      }
      throw refreshError;
    }
  }

  if (!response.ok || !parsed?.success) {
    throw new ApiError(
      parsed?.error?.message || `Request failed (${response.status})`,
      response.status,
      parsed?.error?.code || 'REQUEST_FAILED',
      parsed?.error?.details || []
    );
  }

  return parsed.data;
}

export { performRefresh };
