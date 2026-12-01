import { Router } from 'express';
import {
  listResumes,
  createResumeHandler,
  getResume,
  updateResume,
  duplicateResume,
  deleteResume,
} from '../controllers/resumeController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validate.js';
import {
  resumeIdParamsSchema,
  listResumesQuerySchema,
  createResumeSchema,
  updateResumeSchema,
} from '../validators/resumeValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateRequest({ query: listResumesQuerySchema }), listResumes);
router.post('/', validateRequest({ body: createResumeSchema }), createResumeHandler);
router.get('/:id', validateRequest({ params: resumeIdParamsSchema }), getResume);
router.patch(
  '/:id',
  validateRequest({ params: resumeIdParamsSchema, body: updateResumeSchema }),
  updateResume
);
router.post('/:id/duplicate', validateRequest({ params: resumeIdParamsSchema }), duplicateResume);
router.delete('/:id', validateRequest({ params: resumeIdParamsSchema }), deleteResume);

export default router;
