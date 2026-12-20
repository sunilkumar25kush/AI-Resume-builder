import { z } from "zod";

import { ADMIN_ROLES, PLAN_TIERS, ROLES } from "../constants/index.js";

const ALL_ROLES = Object.values(ROLES);

export const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid administrator email is required"),
  password: z.string().min(1, "Password is required").max(72),
});

export const adminGoogleLoginSchema = z.object({
  credential: z.string().min(1, "Google credential token is required").max(4096),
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
  status: z.enum(["all", "success", "failure", "denied"]).optional().default("all"),
  targetType: z.string().trim().max(60).optional().default("all"),
  fromDate: z.string().trim().max(40).optional().default(""),
  toDate: z.string().trim().max(40).optional().default(""),
  search: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export const exportAuditLogsQuerySchema = z.object({
  action: z.string().trim().max(100).optional().default("all"),
  status: z.enum(["all", "success", "failure", "denied"]).optional().default("all"),
  targetType: z.string().trim().max(60).optional().default("all"),
  fromDate: z.string().trim().max(40).optional().default(""),
  toDate: z.string().trim().max(40).optional().default(""),
  search: z.string().trim().max(120).optional().default(""),
  format: z.enum(["csv", "json"]).optional().default("csv"),
});

export const updateSystemSettingsSchema = z.object({
  branding: z
    .object({
      appName: z.string().trim().min(2, "Application name must be at least 2 characters").max(80).optional(),
      appTagline: z.string().trim().max(200).optional(),
      logoUrl: z.string().trim().max(2000).optional(),
      faviconUrl: z.string().trim().max(2000).optional(),
    })
    .optional(),
  maintenanceMode: z.boolean().optional(),
  maintenanceMessage: z.string().trim().max(400).optional(),
  registrationEnabled: z.boolean().optional(),
  allowGoogleSignUp: z.boolean().optional(),
  featureFlags: z
    .object({
      aiResumeBuilder: z.boolean().optional(),
      atsChecker: z.boolean().optional(),
      aiOptimization: z.boolean().optional(),
      portfolioBuilder: z.boolean().optional(),
      githubReadmeGenerator: z.boolean().optional(),
      publicBlog: z.boolean().optional(),
    })
    .optional(),
  defaultResumeTemplateSlug: z.string().trim().max(100).optional(),
  defaultPortfolioTemplateSlug: z.string().trim().max(100).optional(),
  aiLimits: z
    .object({
      activeModel: z.string().trim().min(3).max(100).optional(),
      globalDailyLimit: z.number().int().min(0).max(1000000).nullable().optional(),
      globalMonthlyLimit: z.number().int().min(0).max(10000000).nullable().optional(),
      defaultUserDailyLimit: z.number().int().min(0).max(100000).nullable().optional(),
      defaultUserMonthlyLimit: z.number().int().min(0).max(1000000).nullable().optional(),
      perUserRateLimitPerMin: z.number().int().min(1).max(500).optional(),
    })
    .optional(),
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

export const listAdminSupportQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  category: z
    .enum(["all", "feedback", "bug_report", "feature_request", "support_request"])
    .optional()
    .default("all"),
  status: z
    .enum([
      "all",
      "open",
      "in_progress",
      "waiting_for_user",
      "resolved",
      "closed",
      "new",
      "reviewed",
      "archived",
    ])
    .optional()
    .default("all"),
  priority: z.enum(["all", "low", "medium", "high", "urgent"]).optional().default("all"),
  assignedTo: z.string().trim().max(60).optional().default("all"),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const updateSupportMessageSchema = z
  .object({
    status: z
      .enum(["open", "in_progress", "waiting_for_user", "resolved", "closed", "new", "reviewed", "archived"])
      .optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    assignedTo: z.string().trim().max(60).nullable().optional(),
    adminNotes: z.string().trim().max(2000).optional(),
    resolutionSummary: z.string().trim().max(400).optional(),
  })
  .refine(
    (b) =>
      b.status !== undefined ||
      b.priority !== undefined ||
      b.assignedTo !== undefined ||
      b.adminNotes !== undefined ||
      b.resolutionSummary !== undefined,
    { message: "Provide at least one field to update" },
  );

export const addSupportNoteSchema = z.object({
  body: z.string().trim().min(2, "Internal note cannot be empty").max(2000),
});

export const replySupportTicketSchema = z.object({
  message: z.string().trim().min(2, "Reply message cannot be empty").max(3000),
  nextStatus: z
    .enum(["open", "in_progress", "waiting_for_user", "resolved", "closed"])
    .optional()
    .default("waiting_for_user"),
});

export const listAdminAiUsageQuerySchema = z.object({
  feature: z.string().trim().max(60).optional().default("all"),
  status: z.string().trim().max(30).optional().default("all"),
  errorCategory: z.string().trim().max(60).optional().default("all"),
  search: z.string().trim().max(120).optional().default(""),
  fromDate: z.string().trim().max(40).optional().default(""),
  toDate: z.string().trim().max(40).optional().default(""),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const updateAiConfigSchema = z.object({
  activeModel: z.string().trim().min(3).max(100).optional(),
  enabledFeatures: z
    .object({
      resume_generation: z.boolean().optional(),
      jd_tailoring: z.boolean().optional(),
      content_improvement: z.boolean().optional(),
      portfolio_generation: z.boolean().optional(),
      ai_suggestions: z.boolean().optional(),
      readme_generation: z.boolean().optional(),
    })
    .optional(),
  globalDailyLimit: z.number().int().min(0).max(1000000).nullable().optional(),
  globalMonthlyLimit: z.number().int().min(0).max(10000000).nullable().optional(),
  defaultUserDailyLimit: z.number().int().min(0).max(100000).nullable().optional(),
  defaultUserMonthlyLimit: z.number().int().min(0).max(1000000).nullable().optional(),
  perUserRateLimitPerMin: z.number().int().min(1).max(500).optional(),
});

export const updateUserAiLimitsSchema = z.object({
  dailyLimit: z.number().int().min(0).max(100000).nullable().optional(),
  monthlyLimit: z.number().int().min(0).max(1000000).nullable().optional(),
  isAiBlocked: z.boolean().optional(),
  note: z.string().trim().max(200).optional(),
});

const SUB_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const planPricingSchema = z.object({
  currency: z.enum(["USD", "INR", "EUR", "GBP"]).optional().default("USD"),
  monthlyPriceCents: z.coerce.number().int().min(0).max(100000000).optional().default(0),
  yearlyPriceCents: z.coerce.number().int().min(0).max(1000000000).optional().default(0),
  billingIntervals: z.array(z.enum(["monthly", "yearly"])).min(1).max(2).optional().default(["monthly", "yearly"]),
});

const planLimitsSchema = z.object({
  maxResumes: z.number().int().min(0).max(10000).nullable().optional(),
  maxPortfolios: z.number().int().min(0).max(10000).nullable().optional(),
  aiDailyLimit: z.number().int().min(0).max(100000).nullable().optional(),
  aiMonthlyLimit: z.number().int().min(0).max(1000000).nullable().optional(),
  allowPremiumTemplates: z.boolean().optional(),
  allowedExports: z
    .object({
      pdf: z.boolean().optional(),
      docx: z.boolean().optional(),
      portfolioSource: z.boolean().optional(),
      portfolioStatic: z.boolean().optional(),
    })
    .optional(),
});

export const listAdminSubscriptionsQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  planSlug: z.string().trim().max(80).optional().default("all"),
  subStatus: z.enum(["all", "active", "trialing", "past_due", "canceled", "expired", "inactive"]).optional().default("all"),
  txStatus: z.enum(["all", "succeeded", "failed", "pending", "refunded"]).optional().default("all"),
  subPage: z.coerce.number().int().min(1).max(500).optional().default(1),
  subLimit: z.coerce.number().int().min(1).max(100).optional().default(15),
  txPage: z.coerce.number().int().min(1).max(500).optional().default(1),
  txLimit: z.coerce.number().int().min(1).max(100).optional().default(15),
});

export const createSubscriptionPlanSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Plan slug must be at least 2 characters")
    .max(80)
    .regex(SUB_SLUG_REGEX, "Slug may contain only lowercase letters, numbers, and hyphens"),
  name: z.string().trim().min(2, "Plan name must be at least 2 characters").max(100),
  description: z.string().trim().max(400).optional().default(""),
  tier: z.enum(["free", "premium"]).optional().default("free"),
  pricing: planPricingSchema.optional(),
  limits: planLimitsSchema.optional(),
  features: z.array(z.string().trim().max(160)).max(25).optional().default([]),
  badge: z.string().trim().max(40).optional().default(""),
  isActive: z.boolean().optional().default(true),
  isDefault: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
});

export const updateSubscriptionPlanSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(400).optional(),
  tier: z.enum(["free", "premium"]).optional(),
  pricing: planPricingSchema.partial().optional(),
  limits: planLimitsSchema.optional(),
  features: z.array(z.string().trim().max(160)).max(25).optional(),
  badge: z.string().trim().max(40).optional(),
  isActive: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
});

export const upsertUserSubscriptionSchema = z
  .object({
    planId: z.string().trim().min(1).optional(),
    planSlug: z.string().trim().toLowerCase().min(1).optional(),
    status: z.enum(["active", "trialing", "past_due", "canceled", "expired", "inactive"]).optional().default("active"),
    billingInterval: z.enum(["free", "monthly", "yearly", "manual"]).optional(),
    startsAt: z.string().trim().optional(),
    expiresAt: z.string().trim().nullable().optional(),
    adminNote: z.string().trim().max(300).optional().default(""),
  })
  .refine((body) => Boolean(body.planId || body.planSlug), {
    message: "Select a subscription plan (planId or planSlug is required)",
  });

export const listAdminAnalyticsQuerySchema = z.object({
  preset: z.enum(["today", "7d", "30d", "90d", "custom"]).optional().default("30d"),
  fromDate: z.string().trim().max(40).optional().default(""),
  toDate: z.string().trim().max(40).optional().default(""),
  compare: z
    .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
    .transform((v) => v === true || v === "true" || v === "1")
    .optional()
    .default(true),
  recordType: z
    .enum(["users", "generations", "ai_requests", "subscriptions", "transactions"])
    .optional()
    .default("users"),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(15),
});

export const exportAdminAnalyticsQuerySchema = z.object({
  preset: z.enum(["today", "7d", "30d", "90d", "custom"]).optional().default("30d"),
  fromDate: z.string().trim().max(40).optional().default(""),
  toDate: z.string().trim().max(40).optional().default(""),
  section: z
    .enum(["summary", "templates", "features", "users", "generations", "ai_requests", "subscriptions", "transactions"])
    .optional()
    .default("summary"),
  format: z.enum(["csv", "json"]).optional().default("csv"),
});

export const ADMIN_ROLE_ENUM = ADMIN_ROLES;
