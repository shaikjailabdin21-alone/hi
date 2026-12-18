import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { resolveApiBaseUrl, request, api } from '../api.js';

describe('Frontend API Configuration & CORS Client', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('resolves development and production API URLs without hardcoding localhost in production', () => {
    expect(resolveApiBaseUrl({ DEV: true, PROD: false })).toBe('http://localhost:4000/api');
    expect(
      resolveApiBaseUrl({ DEV: true, PROD: false, VITE_API_URL: 'http://127.0.0.1:4000/api/' })
    ).toBe('http://127.0.0.1:4000/api');

    expect(resolveApiBaseUrl({ DEV: false, PROD: true })).toBe('/api');
    expect(
      resolveApiBaseUrl({ DEV: false, PROD: true, VITE_API_URL: 'https://api.fullnesslabs.com/api/' })
    ).toBe('https://api.fullnesslabs.com/api');
    expect(
      resolveApiBaseUrl({ DEV: false, PROD: true, VITE_API_URL: 'https://hi-pzad.onrender.com' })
    ).toBe('https://hi-pzad.onrender.com/api');
    expect(
      resolveApiBaseUrl({ DEV: false, PROD: true, VITE_API_URL: 'https://hi-pzad.onrender.com/api/api/' })
    ).toBe('https://hi-pzad.onrender.com/api');
  });

  it('uses /api proxy on non-localhost dev hosts and prevents localhost leakage in production', () => {
    const origLocation = window.location;
    try {
      vi.stubGlobal('location', { ...origLocation, hostname: '127.0.0.1' });
      expect(resolveApiBaseUrl({ DEV: true, PROD: false })).toBe('/api');
      expect(
        resolveApiBaseUrl({ DEV: true, PROD: false, VITE_API_URL: 'http://localhost:4000/api' })
      ).toBe('/api');
      expect(
        resolveApiBaseUrl({ DEV: false, PROD: true, VITE_API_URL: 'http://localhost:4000/api' })
      ).toBe('/api');

      vi.stubGlobal('location', { ...origLocation, hostname: '192.168.1.42' });
      expect(resolveApiBaseUrl({ DEV: true, PROD: false })).toBe('/api');

      vi.stubGlobal('location', { ...origLocation, hostname: 'fullnesslabs.netlify.app' });
      expect(resolveApiBaseUrl({ DEV: false, PROD: true })).toBe('https://hi-pzad.onrender.com/api');

      vi.stubGlobal('location', { ...origLocation, hostname: 'app.fullnesslabs.tech' });
      expect(
        resolveApiBaseUrl({ DEV: false, PROD: true, VITE_API_URL: 'http://localhost:4000/api' })
      ).toBe('/api');
      expect(
        resolveApiBaseUrl({ DEV: false, PROD: true, VITE_API_URL: 'https://api.fullnesslabs.tech/api/' })
      ).toBe('https://api.fullnesslabs.tech/api');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('sends credentials: include, preserves Authorization, and handles 401 refresh', async () => {
    const calls = [];
    globalThis.fetch = vi.fn(async (url, opts) => {
      calls.push({ url, opts });
      if (url.endsWith('/auth/refresh')) {
        return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 });
      }
      if (calls.length === 1) {
        return new Response(JSON.stringify({ success: false, message: 'Expired' }), { status: 401 });
      }
      return new Response(JSON.stringify({ success: true, data: [{ _id: 'r1' }] }), { status: 200 });
    });

    const resumes = await api.resumes();
    expect(resumes).toEqual([{ _id: 'r1' }]);
    expect(calls[0].opts.credentials).toBe('include');
    expect(calls[1].url).toMatch(/\/auth\/refresh$/);

    // Passing accidental /api/ prefix does not duplicate /api/api
    await request('/api/templates');
    expect(calls[3].url).not.toContain('/api/api/');
    expect(calls[3].url).toMatch(/\/api\/templates$/);
  });

  it('throws meaningful error on network/CORS failure without falling back to localStorage', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(request('/auth/me')).rejects.toThrow(/Unable to reach the Fullness Labs server/i);
  });

  it('surfaces field-level validation error message from API error responses', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          message: 'Please check the information you entered.',
          errors: [{ field: 'password', message: 'Password must include a number.' }],
        }),
        { status: 400 }
      )
    );
    await expect(request('/auth/register', { method: 'POST', body: '{}' })).rejects.toThrow(
      /Password must include a number/i
    );
  });

  it('deduplicates concurrent identical GET requests and enforces request timeouts cleanly', async () => {
    let fetchCount = 0;
    globalThis.fetch = vi.fn(async () => {
      fetchCount += 1;
      await new Promise((r) => setTimeout(r, 25));
      return new Response(JSON.stringify({ success: true, data: [{ _id: 'dup1' }] }), {
        status: 200,
      });
    });

    const [a, b] = await Promise.all([api.resumes(), api.resumes()]);
    expect(a).toEqual([{ _id: 'dup1' }]);
    expect(b).toEqual([{ _id: 'dup1' }]);
    expect(fetchCount).toBe(1);

    globalThis.fetch = vi.fn((_url, opts) => {
      return new Promise((_resolve, reject) => {
        opts.signal.addEventListener('abort', () => {
          const abortErr = new Error('Aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    });

    await expect(request('/auth/me', { timeoutMs: 20 })).rejects.toThrow(/Request timed out/i);
  });
});
