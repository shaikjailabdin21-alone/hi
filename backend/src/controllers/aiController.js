import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  improveSummaryWithAI,
  rewriteExperienceWithAI,
  generateSuggestionsWithAI,
} from '../services/aiService.js';
import { analyzeResumeAts } from '../services/atsService.js';

export const improveSummary = asyncHandler(async (req, res) => {
  const result = await improveSummaryWithAI(req.body);
  return sendSuccess(res, 200, 'Summary improved', result);
});

export const rewriteExperience = asyncHandler(async (req, res) => {
  const result = await rewriteExperienceWithAI(req.body);
  return sendSuccess(res, 200, 'Experience rewritten', result);
});

export const generateSuggestions = asyncHandler(async (req, res) => {
  const result = await generateSuggestionsWithAI(req.body);
  return sendSuccess(res, 200, 'Suggestions generated', result);
});

export const atsAnalysis = asyncHandler(async (req, res) => {
  const result = await analyzeResumeAts({
    userId: req.user._id,
    resumeId: req.body.resumeId,
    resume: req.body.resume,
    jobDescription: req.body.jobDescription,
  });
  return sendSuccess(res, 200, 'ATS analysis completed', result);
});
