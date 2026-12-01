import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { LoginPage } from '../pages/auth/LoginPage.jsx';
import { SignupPage } from '../pages/auth/SignupPage.jsx';
import { authApi } from '../api/authApi.js';
import * as client from '../api/client.js';

vi.mock('../api/authApi.js', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    verifyOtp: vi.fn(),
    resendOtp: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    logout: vi.fn(),
    me: vi.fn(),
  },
}));

function renderWithProviders(ui, initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Authentication Forms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(client, 'performRefresh').mockRejectedValue(new Error('No session'));
  });

  it('validates login fields and submits credentials to backend API', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValue({
      user: { id: 'u1', name: 'Alex Morgan', email: 'alex@test.com', emailVerified: true },
      accessToken: 'jwt_token_123',
    });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<div>Dashboard Route</div>} />
      </Routes>,
      '/login'
    );

    await waitFor(() => expect(screen.getByLabelText(/email address/i)).toBeInTheDocument());

    // Submit empty form to trigger validation
    await user.click(screen.getByRole('button', { name: /^login$/i }));
    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'alex@test.com');
    await user.type(screen.getByLabelText(/^password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /^login$/i }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'alex@test.com',
        password: 'Password123',
        rememberMe: false,
      });
    });
    expect(await screen.findByText('Dashboard Route')).toBeInTheDocument();
  });

  it('validates signup password mismatch and submits valid registration without verification code', async () => {
    const user = userEvent.setup();
    authApi.register.mockResolvedValue({
      user: { id: 'u2', name: 'Jordan Lee', email: 'jordan@test.com', emailVerified: true },
      accessToken: 'jwt_signup_456',
    });

    renderWithProviders(
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/onboarding" element={<div>Onboarding Route</div>} />
      </Routes>,
      '/signup'
    );

    await waitFor(() => expect(screen.getByLabelText(/full name/i)).toBeInTheDocument());

    await user.type(screen.getByLabelText(/full name/i), 'Jordan Lee');
    await user.type(screen.getByLabelText(/email address/i), 'jordan@test.com');
    await user.type(screen.getByLabelText(/^password/i), 'Password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Mismatch123');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/confirm password/i));
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(authApi.register).toHaveBeenCalled());
    expect(await screen.findByText('Onboarding Route')).toBeInTheDocument();
  });
});
