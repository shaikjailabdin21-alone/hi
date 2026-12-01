import { Router } from 'express';
import {
  improveSummary,
  rewriteExperience,
  generateSuggestions,
  atsAnalysis,
} from '../controllers/aiController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import {
  improveSummarySchema,
  rewriteExperienceSchema,
  generateSuggestionsSchema,
  atsAnalysisSchema,
} from '../validators/aiValidators.js';

const router = Router();

router.use(requireAuth, aiLimiter);

router.post('/improve-summary', validateRequest({ body: improveSummarySchema }), improveSummary);
router.post(
  '/rewrite-experience',
  validateRequest({ body: rewriteExperienceSchema }),
  rewriteExperience
);
router.post(
  '/generate-suggestions',
  validateRequest({ body: generateSuggestionsSchema }),
  generateSuggestions
);
router.post('/ats-analysis', validateRequest({ body: atsAnalysisSchema }), atsAnalysis);

export default router;
