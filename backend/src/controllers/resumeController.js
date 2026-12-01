import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  listUserResumes,
  createResume,
  getOwnedResumeById,
  updateOwnedResume,
  duplicateOwnedResume,
  deleteOwnedResume,
} from '../services/resumeService.js';

export const listResumes = asyncHandler(async (req, res) => {
  const data = await listUserResumes(req.user._id, req.query);
  return sendSuccess(res, 200, 'Resumes fetched', data);
});

export const createResumeHandler = asyncHandler(async (req, res) => {
  const resume = await createResume(req.user._id, req.body);
  return sendSuccess(res, 201, 'Resume created successfully', { resume });
});

export const getResume = asyncHandler(async (req, res) => {
  const resume = await getOwnedResumeById(req.user._id, req.params.id);
  return sendSuccess(res, 200, 'Resume retrieved', { resume });
});

export const updateResume = asyncHandler(async (req, res) => {
  const resume = await updateOwnedResume(req.user._id, req.params.id, req.body);
  return sendSuccess(res, 200, 'Resume saved', { resume });
});

export const duplicateResume = asyncHandler(async (req, res) => {
  const resume = await duplicateOwnedResume(req.user._id, req.params.id);
  return sendSuccess(res, 201, 'Resume duplicated', { resume });
});

export const deleteResume = asyncHandler(async (req, res) => {
  const result = await deleteOwnedResume(req.user._id, req.params.id);
  return sendSuccess(res, 200, 'Resume deleted', result);
});
