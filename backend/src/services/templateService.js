import { RESUME_TEMPLATES } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';

export function listAllTemplates() {
  return RESUME_TEMPLATES;
}

export function getTemplateById(templateId) {
  const template = RESUME_TEMPLATES.find((t) => t.id === templateId);
  if (!template) {
    throw new AppError('Template not found', 404, 'TEMPLATE_NOT_FOUND');
  }
  return template;
}
