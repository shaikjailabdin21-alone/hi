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

  it('calls /auth/register (not /auth/login) when navigating to signup from landing page', async () => {
    const calls = [];
    globalThis.fetch = vi.fn(async (url, opts) => {
      calls.push({ url: String(url), method: opts?.method || 'GET', body: opts?.body });
      if (String(url).endsWith('/auth/register')) {
        return new Response(
          JSON.stringify({ success: true, data: { message: 'Verification code sent.' } }),
          { status: 201 }
        );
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
    });
    expect(calls.some((c) => c.url.endsWith('/auth/login'))).toBe(false);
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

  it('preserves all 6 digits when pasting an OTP containing spaces or dashes', async () => {
    const calls = [];
    globalThis.fetch = vi.fn(async (url, opts) => {
      const target = String(url);
      calls.push({ url: target, method: opts?.method || 'GET', body: opts?.body });
      if (target.endsWith('/auth/register')) {
        return new Response(
          JSON.stringify({ success: true, data: { message: 'Verification code sent.' } }),
          { status: 201 }
        );
      }
      if (target.endsWith('/auth/verify-otp')) {
        return new Response(
          JSON.stringify({ success: true, data: { user: { name: 'Jordan', email: 'jordan@example.com' } } }),
          { status: 200 }
        );
      }
      if (calls.some((c) => c.url.endsWith('/auth/verify-otp')) && target.endsWith('/auth/me')) {
        return new Response(
          JSON.stringify({ success: true, data: { name: 'Jordan', email: 'jordan@example.com' } }),
          { status: 200 }
        );
      }
      if (calls.some((c) => c.url.endsWith('/auth/verify-otp')) && target.endsWith('/resumes')) {
        return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
      });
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
      const otpFirst = screen.getByLabelText(/Verification code digit 1 of 6/i);
      expect(otpFirst).toBeTruthy();
      expect(otpFirst.closest('.verify-card')).toBeTruthy();
    });

    const digit1 = screen.getByLabelText(/Verification code digit 1 of 6/i);
    const digit2 = screen.getByLabelText(/Verification code digit 2 of 6/i);
    const digit3 = screen.getByLabelText(/Verification code digit 3 of 6/i);
    const digit6 = screen.getByLabelText(/Verification code digit 6 of 6/i);

    // Typing a digit moves focus to the next box; non-digits are ignored; Backspace moves back
    fireEvent.change(digit1, { target: { value: 'a' } });
    expect(digit1.value).toBe('');
    fireEvent.change(digit1, { target: { value: '9' } });
    expect(document.activeElement).toBe(digit2);
    fireEvent.keyDown(digit2, { key: 'Backspace' });
    expect(document.activeElement).toBe(digit1);
    expect(digit1.value).toBe('');

    // Pasting a 6-digit code with spaces/dashes populates all 6 boxes
    fireEvent.change(digit1, { target: { value: ' 123-456 ' } });
    expect(digit1.value).toBe('1');
    expect(digit2.value).toBe('2');
    expect(digit3.value).toBe('3');
    expect(digit6.value).toBe('6');

    fireEvent.click(screen.getByRole('button', { name: /Verify email/i }));
    await waitFor(() => {
      const verifyCall = calls.find((c) => c.url.endsWith('/auth/verify-otp'));
      expect(verifyCall).toBeTruthy();
      expect(JSON.parse(verifyCall.body)).toEqual({ email: 'jordan@example.com', otp: '123456' });
      expect(screen.getByText(/Good to see you, Jordan\./i)).toBeTruthy();
    });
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

  it('routes unverified login 403 error to the verification screen', async () => {
    globalThis.fetch = vi.fn(async (url) => {
      const target = String(url);
      if (target.endsWith('/auth/login')) {
        return new Response(
          JSON.stringify({ success: false, message: 'Please verify your email before signing in.' }),
          { status: 403 }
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
      target: { value: 'pending@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'Password1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Log in$/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Verification code digit 1 of 6/i)).toBeTruthy();
      expect(screen.getByText('pending@example.com')).toBeTruthy();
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
});
