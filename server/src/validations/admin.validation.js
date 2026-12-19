import { z } from "zod";

import { ADMIN_ROLES, PLAN_TIERS, ROLES } from "../constants/index.js";

const ALL_ROLES = Object.values(ROLES);

export const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid administrator email is required"),
  password: z.string().min(1, "Password is required").max(72),
});

export const listAdminUsersQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  role: z.enum(["all", ...ALL_ROLES]).optional().default("all"),
  status: z.enum(["all", "active", "suspended"]).optional().default("all"),
  plan: z.enum(["all", ...PLAN_TIERS]).optional().default("all"),
  fromDate: z.string().trim().max(40).optional().default(""),
  toDate: z.string().trim().max(40).optional().default(""),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const updateUserDetailsSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80).optional(),
  email: z.string().trim().toLowerCase().email("Invalid email address").max(160).optional(),
  phone: z.string().trim().max(40).optional(),
  location: z.string().trim().max(200).optional(),
  targetJobTitle: z.string().trim().max(120).optional(),
  linkedin: z.string().trim().max(500).optional(),
  github: z.string().trim().max(500).optional(),
  website: z.string().trim().max(500).optional(),
  planTier: z.enum(PLAN_TIERS).optional(),
});

export const resetUserAccessSchema = z.object({
  unlockAccount: z.boolean().optional().default(true),
  revokeSessions: z.boolean().optional().default(true),
  issuePasswordReset: z.boolean().optional().default(false),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(ALL_ROLES),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().max(300).optional().default(""),
});

export const listAuditLogsQuerySchema = z.object({
  action: z.string().trim().max(100).optional().default("all"),
  search: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export const listCollectionQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  status: z.string().trim().max(40).optional().default("all"),
  template: z.string().trim().max(80).optional().default("all"),
  fromDate: z.string().trim().max(40).optional().default(""),
  toDate: z.string().trim().max(40).optional().default(""),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const moderateContentSchema = z.object({
  reason: z.string().trim().min(3, "Please provide a moderation reason (min 3 characters)").max(300),
});

const TEMPLATE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const designTokensInputSchema = z
  .object({
    accentColor: z.string().trim().max(50).optional(),
    primaryColor: z.string().trim().max(50).optional(),
    fontFamily: z.string().trim().max(100).optional(),
    fontSize: z.string().trim().max(20).optional(),
    theme: z.enum(["", "light", "dark", "system"]).optional(),
    density: z.string().trim().max(40).optional(),
    headerLayout: z.string().trim().max(40).optional(),
    sectionSpacing: z.string().trim().max(40).optional(),
    showPhoto: z.boolean().optional(),
    layout: z.string().trim().max(50).optional(),
    heroStyle: z.string().trim().max(50).optional(),
    backgroundEffect: z.string().trim().max(60).optional(),
  })
  .optional();

export const listAdminTemplatesQuerySchema = z.object({
  type: z.enum(["all", "resume", "portfolio"]).optional().default("all"),
  search: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(80).optional().default("all"),
  tier: z.enum(["all", "free", "premium"]).optional().default("all"),
  status: z.enum(["all", "active", "inactive"]).optional().default("all"),
});

export const createTemplateSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(100)
    .regex(TEMPLATE_SLUG_REGEX, "Slug may contain only lowercase letters, numbers, and hyphens"),
  type: z.enum(["resume", "portfolio"]),
  name: z.string().trim().min(2, "Template name must be at least 2 characters").max(120),
  description: z.string().trim().max(600).optional().default(""),
  category: z.string().trim().min(1).max(80).optional().default("Modern"),
  baseRendererId: z.string().trim().min(1, "Select a valid base rendering engine").max(100),
  previewImage: z.string().trim().max(2000).optional().default(""),
  tier: z.enum(["free", "premium"]).optional().default("free"),
  isActive: z.boolean().optional().default(true),
  isDefault: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
  badge: z.string().trim().max(40).optional().default(""),
  idealFor: z.string().trim().max(300).optional().default(""),
  features: z.array(z.string().trim().max(120)).max(20).optional().default([]),
  designTokens: designTokensInputSchema,
});

export const updateTemplateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(600).optional(),
  category: z.string().trim().min(1).max(80).optional(),
  baseRendererId: z.string().trim().min(1).max(100).optional(),
  previewImage: z.string().trim().max(2000).optional(),
  tier: z.enum(["free", "premium"]).optional(),
  isActive: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
  badge: z.string().trim().max(40).optional(),
  idealFor: z.string().trim().max(300).optional(),
  features: z.array(z.string().trim().max(120)).max(20).optional(),
  designTokens: designTokensInputSchema,
});

export const reorderTemplatesSchema = z.object({
  type: z.enum(["resume", "portfolio"]),
  orderedIds: z.array(z.string().trim().min(1)).min(1).max(200),
});

export const deleteTemplateBodySchema = z
  .object({
    migrateToSlug: z.string().trim().toLowerCase().max(100).optional().default(""),
  })
  .optional()
  .default({ migrateToSlug: "" });

export const updateSupportMessageSchema = z.object({
  status: z.enum(["new", "in_progress", "reviewed", "resolved", "archived"]),
  adminNotes: z.string().trim().max(2000).optional(),
});

export const ADMIN_ROLE_ENUM = ADMIN_ROLES;
