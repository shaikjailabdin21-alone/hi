import { z } from 'zod';
import { CAREER_CATEGORIES } from '../config/constants.js';

const aiActionEnum = z.enum([
  'improve',
  'rewrite',
  'shorten',
  'expand',
  'professionalize',
  'generate_suggestions',
]);

export const improveSummarySchema = z.object({
  text: z.string().trim().min(1, 'Please enter some summary text to improve').max(3000),
  action: aiActionEnum.default('improve'),
  category: z.enum(CAREER_CATEGORIES).optional().default('custom'),
  targetRole: z.string().trim().max(120).optional().default(''),
});

export const rewriteExperienceSchema = z.object({
  jobTitle: z.string().trim().max(140).optional().default(''),
  company: z.string().trim().max(140).optional().default(''),
  text: z.string().trim().min(1, 'Experience description is required').max(3500),
  action: aiActionEnum.default('rewrite'),
  category: z.enum(CAREER_CATEGORIES).optional().default('custom'),
});

export const generateSuggestionsSchema = z.object({
  mode: z.enum([
    'project_description',
    'skills',
    'achievements',
    'grammar',
    'missing_sections',
    'ats_wording',
  ]),
  category: z.enum(CAREER_CATEGORIES).optional().default('custom'),
  targetRole: z.string().trim().max(140).optional().default(''),
  text: z.string().trim().max(3500).optional().default(''),
  existingSkills: z.array(z.string().max(100)).max(100).optional().default([]),
  resumeSnapshot: z.record(z.any()).optional(),
});

export const atsAnalysisSchema = z.object({
  resumeId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/)
    .optional(),
  resume: z.record(z.any()),
  jobDescription: z.string().max(6000).optional().default(''),
});
