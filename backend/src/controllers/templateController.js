import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { listAllTemplates, getTemplateById } from '../services/templateService.js';

export const listTemplates = asyncHandler(async (_req, res) => {
  const templates = listAllTemplates();
  return sendSuccess(res, 200, 'Templates fetched', { templates });
});

export const getTemplateDetails = asyncHandler(async (req, res) => {
  const template = getTemplateById(req.params.id);
  return sendSuccess(res, 200, 'Template details fetched', { template });
});
