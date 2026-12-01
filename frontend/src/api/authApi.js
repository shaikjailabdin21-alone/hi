import { apiRequest } from './client.js';

export const authApi = {
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: payload, skipAuth: true }),
  verifyOtp: (payload) =>
    apiRequest('/auth/verify-otp', { method: 'POST', body: payload, skipAuth: true }),
  resendOtp: (payload) =>
    apiRequest('/auth/resend-otp', { method: 'POST', body: payload, skipAuth: true }),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: payload, skipAuth: true }),
  forgotPassword: (payload) =>
    apiRequest('/auth/forgot-password', { method: 'POST', body: payload, skipAuth: true }),
  resetPassword: (payload) =>
    apiRequest('/auth/reset-password', { method: 'POST', body: payload, skipAuth: true }),
  refresh: () => apiRequest('/auth/refresh', { method: 'POST', skipAuth: true }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  logoutAll: () => apiRequest('/auth/logout-all', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
};
