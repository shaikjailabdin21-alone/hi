import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { Navbar } from '../components/navigation/Navbar.jsx';
import { DashboardLayout } from '../components/layout/DashboardLayout.jsx';
import { AuthShell } from '../pages/auth/AuthShell.jsx';
import * as client from '../api/client.js';

describe('Dark and Light Mode Toggle', () => {
  const originalLocalStorage = window.localStorage;
  let store;

  beforeEach(() => {
    store = new Map();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
        clear: () => store.clear(),
      },
    });
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.classList.remove('dark', 'light');
    vi.spyOn(client, 'performRefresh').mockRejectedValue(new Error('No session'));
  });

  afterEach(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: originalLocalStorage,
    });
    vi.restoreAllMocks();
  });

  it('toggles between dark and light mode from Navbar and persists preference', async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <ToastProvider>
            <AuthProvider>
              <Navbar />
            </AuthProvider>
          </ToastProvider>
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const toggleBtns = screen.getAllByRole('button', {
      name: /switch to light mode/i,
    });
    expect(toggleBtns.length).toBeGreaterThanOrEqual(1);

    await user.click(toggleBtns[0]);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(window.localStorage.getItem('fl_theme')).toBe('light');

    const backToDarkBtn = screen.getAllByRole('button', {
      name: /switch to dark mode/i,
    })[0];
    await user.click(backToDarkBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(window.localStorage.getItem('fl_theme')).toBe('dark');
  });

  it('renders working dark/light toggle in DashboardLayout and AuthShell', async () => {
    const user = userEvent.setup();

    const { unmount } = render(
      <ThemeProvider defaultTheme="dark">
        <MemoryRouter>
          <ToastProvider>
            <AuthProvider>
              <DashboardLayout pageTitle="Dashboard">
                <div>Workspace Body</div>
              </DashboardLayout>
            </AuthProvider>
          </ToastProvider>
        </MemoryRouter>
      </ThemeProvider>
    );

    const dashToggle = screen.getByRole('button', {
      name: /switch to light mode/i,
    });
    await user.click(dashToggle);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    unmount();

    render(
      <ThemeProvider defaultTheme="light">
        <MemoryRouter>
          <AuthShell title="Login" subtitle="Sign in">
            <div>Auth Body</div>
          </AuthShell>
        </MemoryRouter>
      </ThemeProvider>
    );

    const authToggle = screen.getByRole('button', {
      name: /switch to dark mode/i,
    });
    await user.click(authToggle);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
