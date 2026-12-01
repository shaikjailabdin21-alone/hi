import React, { useEffect, useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  resolveApiBaseUrl,
  apiRequest,
  performRefresh,
  setAccessToken,
  ApiError,
} from '../api/client.js';
import { ToastProvider, useToast } from '../context/ToastContext.jsx';
import { Input } from '../components/ui/Input.jsx';

describe('Frontend API Client, CORS Error Handling, and Stability', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    setAccessToken(null);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('resolves dev and prod API URLs without trailing slashes or hardcoded localhost in production', () => {
    expect(resolveApiBaseUrl({ PROD: false })).toBe('http://localhost:5000/api');
    expect(resolveApiBaseUrl({ PROD: true })).toBe('/api');
    expect(
      resolveApiBaseUrl({
        PROD: true,
        VITE_API_BASE_URL: 'https://api.fullnesslabs.com/api///',
      })
    ).toBe('https://api.fullnesslabs.com/api');
    expect(
      resolveApiBaseUrl({
        PROD: true,
        VITE_API_URL: 'https://alt.fullnesslabs.com/api/',
      })
    ).toBe('https://alt.fullnesslabs.com/api');
  });

  it('sends credentials: include, preserves Authorization, and refreshes once on 401', async () => {
    setAccessToken('expired_tok');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          success: false,
          error: { code: 'TOKEN_EXPIRED', message: 'Expired' },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: { accessToken: 'fresh_tok', user: { id: 'u1' } },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: { resumes: [] },
        }),
      });

    global.fetch = fetchMock;

    const result = await apiRequest('/resumes');
    expect(result).toEqual({ resumes: [] });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    expect(fetchMock.mock.calls[0][1].credentials).toBe('include');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(
      'Bearer expired_tok'
    );
    expect(fetchMock.mock.calls[1][1].credentials).toBe('include');
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe(
      'Bearer fresh_tok'
    );
  });

  it('throws ApiError with NETWORK_ERROR on CORS/network failure inside apiRequest and performRefresh', async () => {
    global.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(apiRequest('/auth/login', { skipAuth: true })).rejects.toMatchObject({
      name: 'ApiError',
      code: 'NETWORK_ERROR',
      status: 0,
    });

    await expect(performRefresh()).rejects.toBeInstanceOf(ApiError);
  });

  it('keeps toast context reference stable across renders and preserves Input id stability', () => {
    let effectRuns = 0;

    function Probe() {
      const toast = useToast();
      const [val, setVal] = useState('');

      useEffect(() => {
        effectRuns += 1;
        toast.info('Loaded once');
      }, [toast]);

      return (
        <Input
          label="Probe Field"
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
      );
    }

    const { rerender } = render(
      <ToastProvider>
        <Probe />
      </ToastProvider>
    );

    const inputBefore = screen.getByLabelText(/probe field/i);
    const initialId = inputBefore.getAttribute('id');

    rerender(
      <ToastProvider>
        <Probe />
      </ToastProvider>
    );

    const inputAfter = screen.getByLabelText(/probe field/i);
    expect(inputAfter.getAttribute('id')).toBe(initialId);
    expect(effectRuns).toBe(1);
  });
});
