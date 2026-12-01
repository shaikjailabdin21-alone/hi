import { z } from 'zod';
import { CAREER_CATEGORIES, TEMPLATE_IDS } from '../config/constants.js';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  profile: z
    .object({
      avatarUrl: z.string().trim().max(500).optional(),
      headline: z.string().trim().max(140).optional(),
      defaultCareerCategory: z.enum(CAREER_CATEGORIES).optional(),
      phone: z.string().trim().max(40).optional(),
      location: z.string().trim().max(120).optional(),
      linkedin: z.string().trim().max(240).optional(),
      github: z.string().trim().max(240).optional(),
      website: z.string().trim().max(240).optional(),
    })
    .optional(),
  preferences: z
    .object({
      emailNotifications: z.boolean().optional(),
      productUpdates: z.boolean().optional(),
      atsReminders: z.boolean().optional(),
      defaultTemplateId: z.enum(TEMPLATE_IDS).optional(),
      compactPreview: z.boolean().optional(),
    })
    .optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'Password must contain an uppercase letter')
      .regex(/[a-z]/, 'Password must contain a lowercase letter')
      .regex(/[0-9]/, 'Password must contain a number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password confirmation is required'),
  confirmation: z
    .string()
    .trim()
    .refine((v) => v === 'DELETE', 'Type DELETE to confirm account removal'),
});
