import { Router } from 'express';
import {
  register,
  verifyOtp,
  resendVerificationOtp,
  login,
  forgotPassword,
  resetPasswordHandler,
  refresh,
  logout,
  logoutAll,
  me,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validate.js';
import { authLimiter, otpLimiter } from '../middleware/rateLimiter.js';
import {
  registerSchema,
  verifyOtpSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', authLimiter, validateRequest({ body: registerSchema }), register);
router.post('/verify-otp', otpLimiter, validateRequest({ body: verifyOtpSchema }), verifyOtp);
router.post('/resend-otp', otpLimiter, validateRequest({ body: resendOtpSchema }), resendVerificationOtp);
router.post('/login', authLimiter, validateRequest({ body: loginSchema }), login);
router.post('/forgot-password', otpLimiter, validateRequest({ body: forgotPasswordSchema }), forgotPassword);
router.post('/reset-password', otpLimiter, validateRequest({ body: resetPasswordSchema }), resetPasswordHandler);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/logout-all', requireAuth, logoutAll);
router.get('/me', requireAuth, me);

export default router;
