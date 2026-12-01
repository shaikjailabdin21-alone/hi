import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  registerUser,
  verifyEmailOtp,
  resendOtp,
  loginUser,
  requestPasswordReset,
  resetPassword,
  refreshAuthSession,
  logoutSession,
  logoutAllSessions,
} from '../services/authService.js';
import { getClearCookieOptions } from '../services/tokenService.js';

const REFRESH_COOKIE_NAME = 'fl_refresh_token';

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser({
    ...req.body,
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  });

  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, result.cookieOptions);

  return sendSuccess(res, 201, 'Account created successfully', {
    user: result.user,
    accessToken: result.accessToken,
  });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const result = await verifyEmailOtp({
    email: req.body.email,
    otp: req.body.otp,
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  });

  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, result.cookieOptions);

  return sendSuccess(res, 200, 'Email verified successfully', {
    user: result.user,
    accessToken: result.accessToken,
  });
});

export const resendVerificationOtp = asyncHandler(async (req, res) => {
  const meta = await resendOtp(req.body);
  return sendSuccess(res, 200, 'Verification code sent', meta);
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser({
    email: req.body.email,
    password: req.body.password,
    rememberMe: req.body.rememberMe,
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  });

  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, result.cookieOptions);

  return sendSuccess(res, 200, 'Logged in successfully', {
    user: result.user,
    accessToken: result.accessToken,
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset({ email: req.body.email });
  return sendSuccess(
    res,
    200,
    'If an account exists with that email, a password reset code has been sent.',
    result
  );
});

export const resetPasswordHandler = asyncHandler(async (req, res) => {
  await resetPassword(req.body);
  res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
  return sendSuccess(
    res,
    200,
    'Password reset successfully. Please sign in with your new password.',
    {}
  );
});

export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  const result = await refreshAuthSession({
    refreshToken,
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  });

  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, result.cookieOptions);

  return sendSuccess(res, 200, 'Session refreshed', {
    user: result.user,
    accessToken: result.accessToken,
  });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await logoutSession(refreshToken);
  res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
  return sendSuccess(res, 200, 'Logged out successfully', {});
});

export const logoutAll = asyncHandler(async (req, res) => {
  await logoutAllSessions(req.user._id);
  res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
  return sendSuccess(res, 200, 'Logged out from all active sessions', {});
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Current user loaded', {
    user: req.user.toSafeDTO(),
  });
});
