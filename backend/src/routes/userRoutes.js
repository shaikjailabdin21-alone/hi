import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
} from '../controllers/userController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validate.js';
import {
  updateProfileSchema,
  changePasswordSchema,
  deleteAccountSchema,
} from '../validators/userValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/profile', getProfile);
router.patch('/profile', validateRequest({ body: updateProfileSchema }), updateProfile);
router.patch('/change-password', validateRequest({ body: changePasswordSchema }), changePassword);
router.delete('/account', validateRequest({ body: deleteAccountSchema }), deleteAccount);

export default router;
