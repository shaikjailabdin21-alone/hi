import { Router } from 'express';
import {
  listTemplates,
  getTemplateDetails,
} from '../controllers/templateController.js';

const router = Router();

router.get('/', listTemplates);
router.get('/:id', getTemplateDetails);

export default router;
