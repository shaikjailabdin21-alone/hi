import { z } from 'zod';
import {
  CAREER_CATEGORIES,
  TEMPLATE_IDS,
  SKILL_CATEGORIES,
  ADDITIONAL_SECTION_TYPES,
} from '../config/constants.js';

const objectIdParam = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid resume ID format'),
});

const personalInfoSchema = z
  .object({
    fullName: z.string().max(120).optional().default(''),
    professionalTitle: z.string().max(140).optional().default(''),
    email: z.string().max(160).optional().default(''),
    phone: z.string().max(40).optional().default(''),
    location: z.string().max(140).optional().default(''),
    linkedin: z.string().max(260).optional().default(''),
    github: z.string().max(260).optional().default(''),
    website: z.string().max(260).optional().default(''),
    profileSummary: z.string().max(1500).optional().default(''),
  })
  .partial();

const summarySchema = z
  .object({
    headline: z.string().max(200).optional().default(''),
    careerObjective: z.string().max(1500).optional().default(''),
    description: z.string().max(2500).optional().default(''),
  })
  .partial();

const educationItem = z.object({
  id: z.string().min(1).max(80),
  institution: z.string().max(180).optional().default(''),
  degree: z.string().max(140).optional().default(''),
  fieldOfStudy: z.string().max(140).optional().default(''),
  startDate: z.string().max(40).optional().default(''),
  endDate: z.string().max(40).optional().default(''),
  current: z.boolean().optional().default(false),
  grade: z.string().max(40).optional().default(''),
  description: z.string().max(1500).optional().default(''),
});

const experienceItem = z.object({
  id: z.string().min(1).max(80),
  company: z.string().max(160).optional().default(''),
  jobTitle: z.string().max(160).optional().default(''),
  employmentType: z.string().max(60).optional().default(''),
  location: z.string().max(140).optional().default(''),
  startDate: z.string().max(40).optional().default(''),
  endDate: z.string().max(40).optional().default(''),
  current: z.boolean().optional().default(false),
  responsibilities: z.string().max(3000).optional().default(''),
  achievements: z.string().max(2500).optional().default(''),
  teachingSubjects: z.string().max(600).optional().default(''),
  teachingMethods: z.string().max(1200).optional().default(''),
  businessImpact: z.string().max(1200).optional().default(''),
});

const projectItem = z.object({
  id: z.string().min(1).max(80),
  name: z.string().max(160).optional().default(''),
  role: z.string().max(120).optional().default(''),
  description: z.string().max(2000).optional().default(''),
  technologies: z.array(z.string().max(60)).max(30).optional().default([]),
  url: z.string().max(260).optional().default(''),
  contributions: z.string().max(2000).optional().default(''),
  metrics: z.string().max(600).optional().default(''),
});

const skillItem = z.object({
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(100),
  category: z.enum(SKILL_CATEGORIES).optional().default('technical'),
  level: z.string().max(40).optional().default(''),
});

const certificationItem = z.object({
  id: z.string().min(1).max(80),
  name: z.string().max(180).optional().default(''),
  issuer: z.string().max(160).optional().default(''),
  issueDate: z.string().max(40).optional().default(''),
  credentialId: z.string().max(120).optional().default(''),
  credentialUrl: z.string().max(260).optional().default(''),
});

const achievementItem = z.object({
  id: z.string().min(1).max(80),
  title: z.string().max(180).optional().default(''),
  description: z.string().max(1500).optional().default(''),
  date: z.string().max(40).optional().default(''),
});

const languageItem = z.object({
  id: z.string().min(1).max(80),
  name: z.string().max(80).optional().default(''),
  proficiency: z.string().max(60).optional().default('Fluent'),
});

const additionalSectionItem = z.object({
  id: z.string().min(1).max(80),
  type: z.enum(ADDITIONAL_SECTION_TYPES).optional().default('custom'),
  title: z.string().max(160).optional().default(''),
  subtitle: z.string().max(160).optional().default(''),
  organization: z.string().max(160).optional().default(''),
  date: z.string().max(40).optional().default(''),
  description: z.string().max(2000).optional().default(''),
  items: z.array(z.string().max(140)).max(30).optional().default([]),
});

export const resumeIdParamsSchema = objectIdParam;

export const listResumesQuerySchema = z.object({
  search: z.string().max(120).optional(),
  category: z.enum(CAREER_CATEGORIES).optional(),
  status: z.enum(['draft', 'completed']).optional(),
});

export const createResumeSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(140),
  category: z.enum(CAREER_CATEGORIES).default('software-developer'),
  templateId: z.enum(TEMPLATE_IDS).default('modern-professional'),
  status: z.enum(['draft', 'completed']).default('draft'),
  lastEditedStep: z.number().int().min(1).max(10).optional().default(1),
  personalInformation: personalInfoSchema.optional().default({}),
  summary: summarySchema.optional().default({}),
  education: z.array(educationItem).max(20).optional().default([]),
  experience: z.array(experienceItem).max(30).optional().default([]),
  projects: z.array(projectItem).max(30).optional().default([]),
  skills: z.array(skillItem).max(100).optional().default([]),
  certifications: z.array(certificationItem).max(30).optional().default([]),
  achievements: z.array(achievementItem).max(30).optional().default([]),
  languages: z.array(languageItem).max(20).optional().default([]),
  additionalSections: z.array(additionalSectionItem).max(30).optional().default([]),
});

export const updateResumeSchema = z
  .object({
    title: z.string().trim().min(1).max(140).optional(),
    category: z.enum(CAREER_CATEGORIES).optional(),
    templateId: z.enum(TEMPLATE_IDS).optional(),
    status: z.enum(['draft', 'completed']).optional(),
    lastEditedStep: z.number().int().min(1).max(10).optional(),
    atsScore: z.number().min(0).max(100).nullable().optional(),
    personalInformation: personalInfoSchema.optional(),
    summary: summarySchema.optional(),
    education: z.array(educationItem).max(20).optional(),
    experience: z.array(experienceItem).max(30).optional(),
    projects: z.array(projectItem).max(30).optional(),
    skills: z.array(skillItem).max(100).optional(),
    certifications: z.array(certificationItem).max(30).optional(),
    achievements: z.array(achievementItem).max(30).optional(),
    languages: z.array(languageItem).max(20).optional(),
    additionalSections: z.array(additionalSectionItem).max(30).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided to update',
  });
