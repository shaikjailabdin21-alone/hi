import mongoose from 'mongoose';
import {
  CAREER_CATEGORIES,
  TEMPLATE_IDS,
  SKILL_CATEGORIES,
  ADDITIONAL_SECTION_TYPES,
} from '../config/constants.js';

const personalInfoSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: '', maxlength: 120 },
    professionalTitle: { type: String, default: '', maxlength: 140 },
    email: { type: String, default: '', maxlength: 160 },
    phone: { type: String, default: '', maxlength: 40 },
    location: { type: String, default: '', maxlength: 140 },
    linkedin: { type: String, default: '', maxlength: 260 },
    github: { type: String, default: '', maxlength: 260 },
    website: { type: String, default: '', maxlength: 260 },
    profileSummary: { type: String, default: '', maxlength: 1500 },
  },
  { _id: false }
);

const summarySchema = new mongoose.Schema(
  {
    headline: { type: String, default: '', maxlength: 200 },
    careerObjective: { type: String, default: '', maxlength: 1500 },
    description: { type: String, default: '', maxlength: 2500 },
  },
  { _id: false }
);

const educationItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    institution: { type: String, default: '', maxlength: 180 },
    degree: { type: String, default: '', maxlength: 140 },
    fieldOfStudy: { type: String, default: '', maxlength: 140 },
    startDate: { type: String, default: '', maxlength: 40 },
    endDate: { type: String, default: '', maxlength: 40 },
    current: { type: Boolean, default: false },
    grade: { type: String, default: '', maxlength: 40 },
    description: { type: String, default: '', maxlength: 1500 },
  },
  { _id: false }
);

const experienceItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    company: { type: String, default: '', maxlength: 160 },
    jobTitle: { type: String, default: '', maxlength: 160 },
    employmentType: { type: String, default: '', maxlength: 60 },
    location: { type: String, default: '', maxlength: 140 },
    startDate: { type: String, default: '', maxlength: 40 },
    endDate: { type: String, default: '', maxlength: 40 },
    current: { type: Boolean, default: false },
    responsibilities: { type: String, default: '', maxlength: 3000 },
    achievements: { type: String, default: '', maxlength: 2500 },
    teachingSubjects: { type: String, default: '', maxlength: 600 },
    teachingMethods: { type: String, default: '', maxlength: 1200 },
    businessImpact: { type: String, default: '', maxlength: 1200 },
  },
  { _id: false }
);

const projectItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, default: '', maxlength: 160 },
    role: { type: String, default: '', maxlength: 120 },
    description: { type: String, default: '', maxlength: 2000 },
    technologies: { type: [String], default: [] },
    url: { type: String, default: '', maxlength: 260 },
    contributions: { type: String, default: '', maxlength: 2000 },
    metrics: { type: String, default: '', maxlength: 600 },
  },
  { _id: false }
);

const skillItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, maxlength: 100 },
    category: {
      type: String,
      enum: SKILL_CATEGORIES,
      default: 'technical',
    },
    level: { type: String, default: '', maxlength: 40 },
  },
  { _id: false }
);

const certificationItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, default: '', maxlength: 180 },
    issuer: { type: String, default: '', maxlength: 160 },
    issueDate: { type: String, default: '', maxlength: 40 },
    credentialId: { type: String, default: '', maxlength: 120 },
    credentialUrl: { type: String, default: '', maxlength: 260 },
  },
  { _id: false }
);

const achievementItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, default: '', maxlength: 180 },
    description: { type: String, default: '', maxlength: 1500 },
    date: { type: String, default: '', maxlength: 40 },
  },
  { _id: false }
);

const languageItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, default: '', maxlength: 80 },
    proficiency: { type: String, default: 'Fluent', maxlength: 60 },
  },
  { _id: false }
);

const additionalSectionItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: ADDITIONAL_SECTION_TYPES,
      default: 'custom',
    },
    title: { type: String, default: '', maxlength: 160 },
    subtitle: { type: String, default: '', maxlength: 160 },
    organization: { type: String, default: '', maxlength: 160 },
    date: { type: String, default: '', maxlength: 40 },
    description: { type: String, default: '', maxlength: 2000 },
    items: { type: [String], default: [] },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Resume title is required'],
      trim: true,
      maxlength: [140, 'Resume title must not exceed 140 characters'],
    },
    category: {
      type: String,
      required: true,
      enum: CAREER_CATEGORIES,
      default: 'software-developer',
    },
    templateId: {
      type: String,
      required: true,
      enum: TEMPLATE_IDS,
      default: 'modern-professional',
    },
    status: {
      type: String,
      enum: ['draft', 'completed'],
      default: 'draft',
    },
    lastEditedStep: {
      type: Number,
      min: 1,
      max: 10,
      default: 1,
    },
    atsScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    personalInformation: {
      type: personalInfoSchema,
      default: () => ({}),
    },
    summary: {
      type: summarySchema,
      default: () => ({}),
    },
    education: { type: [educationItemSchema], default: [] },
    experience: { type: [experienceItemSchema], default: [] },
    projects: { type: [projectItemSchema], default: [] },
    skills: { type: [skillItemSchema], default: [] },
    certifications: { type: [certificationItemSchema], default: [] },
    achievements: { type: [achievementItemSchema], default: [] },
    languages: { type: [languageItemSchema], default: [] },
    additionalSections: { type: [additionalSectionItemSchema], default: [] },
  },
  {
    timestamps: true,
  }
);

resumeSchema.index({ userId: 1, updatedAt: -1 });
resumeSchema.index({ userId: 1, status: 1 });
resumeSchema.index({ userId: 1, category: 1 });

export const Resume = mongoose.model('Resume', resumeSchema);
