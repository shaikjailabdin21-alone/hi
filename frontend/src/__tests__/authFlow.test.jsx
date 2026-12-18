import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from '../App.jsx';

describe('Auth navigation and submission flow', () => {
  const originalFetch = globalThis.fetch;
  const originalScrollTo = window.scrollTo;

  beforeEach(() => {
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
    window.scrollTo = originalScrollTo;
    vi.restoreAllMocks();
  });

  it('registers via /auth/register, logs in automatically, and opens the Dashboard without OTP', async () => {
    const calls = [];
    let registered = false;
    globalThis.fetch = vi.fn(async (url, opts) => {
      const target = String(url);
      calls.push({ url: target, method: opts?.method || 'GET', body: opts?.body });
      if (target.endsWith('/auth/register')) {
        registered = true;
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: { name: 'Jordan Morgan', email: 'jordan@example.com' },
              message: 'Account created successfully.',
            },
          }),
          { status: 201 }
        );
      }
      if (registered && target.endsWith('/auth/me')) {
        return new Response(
          JSON.stringify({ success: true, data: { name: 'Jordan Morgan', email: 'jordan@example.com' } }),
          { status: 200 }
        );
      }
      if (registered && target.endsWith('/resumes')) {
        return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
      });
    });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Get started/i }));

    fireEvent.change(screen.getByLabelText(/Full name/i), {
      target: { value: 'Jordan Morgan' },
    });
    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'jordan@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'Password1234' },
    });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), {
      target: { value: 'Password1234' },
    });
    fireEvent.click(screen.getByLabelText(/I agree to the terms/i));

    fireEvent.click(screen.getByRole('button', { name: /Create account/i }));

    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/auth/register'))).toBe(true);
      expect(screen.getByText(/Good to see you, Jordan\./i)).toBeTruthy();
    });
    expect(calls.some((c) => c.url.endsWith('/auth/login'))).toBe(false);
    expect(calls.some((c) => c.url.includes('otp'))).toBe(false);
    expect(screen.queryByLabelText(/Verification code/i)).toBeNull();
  });

  it('calls /auth/login when navigating to login and submitting credentials', async () => {
    const calls = [];
    globalThis.fetch = vi.fn(async (url, opts) => {
      const target = String(url);
      calls.push({ url: target, method: opts?.method || 'GET', body: opts?.body });
      if (target.endsWith('/auth/login')) {
        return new Response(
          JSON.stringify({ success: true, data: { user: { name: 'Jordan', email: 'jordan@example.com' } } }),
          { status: 200 }
        );
      }
      if (calls.some((c) => c.url.endsWith('/auth/login')) && target.endsWith('/auth/me')) {
        return new Response(
          JSON.stringify({ success: true, data: { name: 'Jordan', email: 'jordan@example.com' } }),
          { status: 200 }
        );
      }
      if (calls.some((c) => c.url.endsWith('/auth/login')) && target.endsWith('/resumes')) {
        return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
      });
    });

    render(<App />);

    // First switch to signup from landing, go back, then open login to ensure mode isn't stale
    fireEvent.click(screen.getByRole('button', { name: /Get started/i }));
    fireEvent.click(screen.getByRole('button', { name: /Back to home/i }));
    const loginButtons = screen.getAllByRole('button', { name: /^Log in$/i });
    fireEvent.click(loginButtons[0]);

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'jordan@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'Password1234' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^Log in$/i }));

    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/auth/login'))).toBe(true);
    });
    expect(calls.some((c) => c.url.endsWith('/auth/register'))).toBe(false);
  });

  it('rejects mismatched passwords on signup without calling the API', async () => {
    const fetchSpy = vi.fn(async () =>
      new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 })
    );
    globalThis.fetch = fetchSpy;

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Get started/i }));
    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Jordan Morgan' } });
    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'jordan@example.com' } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'Password1234' } });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), { target: { value: 'Password9999' } });
    fireEvent.click(screen.getByLabelText(/I agree to the terms/i));
    fireEvent.click(screen.getByRole('button', { name: /Create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/Passwords do not match\./i)).toBeTruthy();
    });
    expect(fetchSpy.mock.calls.some(([url]) => String(url).endsWith('/auth/register'))).toBe(false);
  });

  it('opens Dashboard on initial load when already logged in and logs out cleanly', async () => {
    const calls = [];
    globalThis.fetch = vi.fn(async (url, opts) => {
      const target = String(url);
      calls.push({ url: target, method: opts?.method || 'GET' });
      if (target.endsWith('/auth/me')) {
        return new Response(
          JSON.stringify({ success: true, data: { name: 'Jordan Morgan', email: 'jordan@example.com' } }),
          { status: 200 }
        );
      }
      if (target.endsWith('/resumes')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [{ _id: 'r1', title: 'Product Designer CV', category: 'Custom', status: 'draft' }],
          }),
          { status: 200 }
        );
      }
      if (target.endsWith('/auth/logout')) {
        return new Response(JSON.stringify({ success: true, data: { message: 'Signed out.' } }), {
          status: 200,
        });
      }
      return new Response(JSON.stringify({ success: false, message: 'Not found' }), { status: 404 });
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Good to see you, Jordan\./i)).toBeTruthy();
      expect(screen.getByText(/Product Designer CV/i)).toBeTruthy();
      const wsFooter = document.querySelector('footer.workspace-footer');
      expect(wsFooter).toBeTruthy();
      expect(wsFooter.textContent).toContain('DESIGN & DEVELOPER');
      expect(wsFooter.textContent).toContain('SHAIK.JAILABDIN');
      expect(wsFooter.textContent).toContain('fullness labs');
      expect(wsFooter.querySelectorAll('a[href="https://fullnesslabs.tech/"]').length).toBe(2);
    });

    fireEvent.click(screen.getByRole('button', { name: /Settings/i }));
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Log out/i }).length).toBe(2);
      const settingsFooter = document.querySelector('footer.workspace-footer');
      expect(settingsFooter).toBeTruthy();
      expect(settingsFooter.textContent).toContain('DESIGN & DEVELOPER');
      expect(settingsFooter.textContent).toContain('SHAIK.JAILABDIN');
    });

    const logoutButtons = screen.getAllByRole('button', { name: /Log out/i });
    fireEvent.click(logoutButtons[0]);
    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/auth/logout'))).toBe(true);
      expect(screen.getByRole('button', { name: /Get started/i })).toBeTruthy();
    });
  });

  it('shows invalid credentials error on 401 login failure and keeps auth footer intact', async () => {
    globalThis.fetch = vi.fn(async (url) => {
      const target = String(url);
      if (target.endsWith('/auth/login')) {
        return new Response(
          JSON.stringify({ success: false, message: 'Invalid email or password.' }),
          { status: 401 }
        );
      }
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
      });
    });

    render(<App />);
    const loginButtons = screen.getAllByRole('button', { name: /^Log in$/i });
    fireEvent.click(loginButtons[0]);

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'jordan@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'WrongPassword123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Log in$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Invalid email or password\./i)).toBeTruthy();
      const authFooter = document.querySelector('footer.auth-footer');
      expect(authFooter).toBeTruthy();
      expect(authFooter.textContent).toContain('DESIGN & DEVELOPER');
      expect(authFooter.textContent).toContain('SHAIK.JAILABDIN');
      expect(authFooter.textContent).toContain('fullness labs');
      expect(authFooter.querySelectorAll('a[href="https://fullnesslabs.tech/"]').length).toBe(2);
    });
  });

  it('links footer Fullness Labs branding to https://fullnesslabs.tech/ in the same tab', () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 })
    );

    render(<App />);
    const footer = document.querySelector('footer.footer');
    expect(footer).toBeTruthy();

    const links = Array.from(footer.querySelectorAll('a[href="https://fullnesslabs.tech/"]'));
    expect(links.length).toBe(2);
    for (const link of links) {
      expect(link.getAttribute('target')).toBeNull();
    }
    expect(footer.textContent).toContain('DESIGN & DEVELOPER');
    expect(footer.textContent).toContain('SHAIK.JAILABDIN');
  });

  it('displays duplicate registration error returned by the backend', async () => {
    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).endsWith('/auth/register')) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'An account with this email already exists.',
          }),
          { status: 409 }
        );
      }
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 });
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Get started/i }));
    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Jordan Morgan' } });
    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'jordan@example.com' } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'Password1234' } });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), { target: { value: 'Password1234' } });
    fireEvent.click(screen.getByLabelText(/I agree to the terms/i));
    fireEvent.click(screen.getByRole('button', { name: /Create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/An account with this email already exists\./i)).toBeTruthy();
    });
  });

  it('renders Dashboard shell immediately when authenticated and lets user retry failed resume load', async () => {
    let resumeAttempts = 0;
    globalThis.fetch = vi.fn(async (url) => {
      const target = String(url);
      if (target.endsWith('/auth/me')) {
        return new Response(
          JSON.stringify({ success: true, data: { name: 'Jordan Morgan', email: 'jordan@example.com' } }),
          { status: 200 }
        );
      }
      if (target.endsWith('/resumes')) {
        resumeAttempts += 1;
        if (resumeAttempts === 1) {
          return new Response(
            JSON.stringify({ success: false, message: 'Temporary database timeout.' }),
            { status: 503 }
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            data: [{ _id: 'r-retry', title: 'Recovered Resume', category: 'Custom', status: 'draft' }],
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ success: false, message: 'Not found' }), { status: 404 });
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Good to see you, Jordan\./i)).toBeTruthy();
      expect(screen.getByText(/Temporary database timeout\./i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Recovered Resume')).toBeTruthy();
    });
  });
});
