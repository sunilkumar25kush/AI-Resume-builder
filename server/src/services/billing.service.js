import { BILLING_CONFIGURED, RATE_LIMITS, STORAGE_LIMITS } from "../constants/index.js";
import { UsageTransaction, BILLING_OPERATIONS } from "../models/UsageTransaction.js";
import { ApiError } from "../utils/ApiError.js";
import { getEffectiveUserEntitlements, getPaymentGatewayStatus } from "./subscription.service.js";

/**
 * Honest feature-level pricing and entitlement matrix derived strictly from
 * actual project configuration. When BILLING_CONFIGURED is false, all features
 * are unmetered/free and bounded only by API rate limits and file size caps.
 */
export const FEATURE_PRICING_MATRIX = Object.freeze([
  {
    id: "resume_creation",
    label: "Resume creation",
    access: "free",
    creditsRequired: 0,
    rateLimit: `${RATE_LIMITS.GLOBAL.max} requests / 15 min (global API)`,
    whatYouReceive: "Blank or template-initialized resume saved directly to your workspace",
    exportRestriction: "No export paywall — completed resumes export freely to PDF, DOCX, and JSON",
  },
  {
    id: "resume_upload_parse",
    label: "Resume upload and parsing",
    access: "free",
    creditsRequired: 0,
    rateLimit: `PDF or DOCX up to ${Math.round(STORAGE_LIMITS.MAX_FILE_SIZE / (1024 * 1024))} MB`,
    whatYouReceive: "Automatic extraction of contact, links, summary, skills, experience, education, and projects",
    exportRestriction: "Parsed data stays editable and exportable without upgrade locks",
  },
  {
    id: "ats_analysis",
    label: "ATS analysis",
    access: "free",
    creditsRequired: 0,
    rateLimit: "Deterministic scoring (instant, zero AI cost)",
    whatYouReceive: "Job Match, Resume Quality, and Parsing Compatibility breakdown with factor audit",
    exportRestriction: "Your resume content is always preserved regardless of ATS score",
  },
  {
    id: "ai_optimization",
    label: "AI optimization",
    access: "free",
    creditsRequired: 0,
    rateLimit: `${RATE_LIMITS.AI.max} AI requests / min (cached when inputs unchanged)`,
    whatYouReceive: "Grounded AI suggestions for summary, bullets, projects, skills, and clarity",
    exportRestriction: "Accepted edits save back into your existing resume with full export access",
  },
  {
    id: "ai_resume_generation",
    label: "AI resume generation",
    access: "free",
    creditsRequired: 0,
    rateLimit: `${RATE_LIMITS.AI.max} AI requests / min`,
    whatYouReceive: "Job-tailored resume copy preserving your verified career facts",
    exportRestriction: "Full live editor, customization studio, and PDF/DOCX export included",
  },
  {
    id: "pdf_export",
    label: "PDF export",
    access: "free",
    creditsRequired: 0,
    rateLimit: "No export cap configured",
    whatYouReceive: "Print-ready A4 PDF via headless Chromium (with client PDF fallback)",
    exportRestriction: "Free access — no watermarks or payment screens",
  },
  {
    id: "docx_export",
    label: "DOCX export",
    access: "free",
    creditsRequired: 0,
    rateLimit: "No export cap configured",
    whatYouReceive: "Editable Microsoft Word (.docx) resume document",
    exportRestriction: "Generated in-browser with no credit deductions",
  },
  {
    id: "portfolio_generation",
    label: "Portfolio generation",
    access: "free",
    creditsRequired: 0,
    rateLimit: `${RATE_LIMITS.AI.max} AI requests / min`,
    whatYouReceive: "Interactive developer portfolio site built from your resume across 8 visual templates",
    exportRestriction: "Drafts, public /p/:slug links, and code exports remain unlocked",
  },
  {
    id: "portfolio_export",
    label: "Portfolio export",
    access: "free",
    creditsRequired: 0,
    rateLimit: "No export cap configured",
    whatYouReceive: "Complete React + Vite source ZIP or static HTML/CSS/JS bundle",
    exportRestriction: "Full code export with no subscription lock",
  },
]);

export function getFeaturePolicy(operation, policyOverride = null) {
  const base = FEATURE_PRICING_MATRIX.find((f) => f.id === operation);
  if (!base) {
    throw ApiError.badRequest(`Unknown billing operation: ${operation}`);
  }
  const overrideFee = policyOverride?.featureCosts?.[operation];
  const billingConfigured = policyOverride?.billingConfigured ?? BILLING_CONFIGURED;
  const creditsRequired = billingConfigured && typeof overrideFee === "number" ? overrideFee : base.creditsRequired;

  return {
    ...base,
    creditsRequired,
    access: creditsRequired > 0 ? "paid" : "free",
    requiresConfirmation: billingConfigured && creditsRequired > 0,
  };
}

/**
 * Server-side credit/subscription enforcement gate.
 * Supports configurable test/runtime policy injection while strictly refusing
 * negative credit states, unverified frontend counts, or duplicate charges.
 */
export async function assertOperationAllowed({
  userId,
  operation,
  idempotencyKey,
  policyOverride = null,
}) {
  const feature = getFeaturePolicy(operation, policyOverride);
  const billingConfigured = policyOverride?.billingConfigured ?? BILLING_CONFIGURED;

  if (idempotencyKey) {
    const existing = await UsageTransaction.findOne({ user: userId, idempotencyKey }).lean();
    if (existing && (existing.status === "completed" || existing.status === "cached")) {
      return {
        allowed: true,
        alreadyProcessed: true,
        existingTransaction: existing,
        feature,
        billingConfigured,
      };
    }
  }

  if (billingConfigured && feature.creditsRequired > 0) {
    const subscriptionActive = policyOverride?.subscriptionActive ?? false;
    const availableCredits = Number(policyOverride?.availableCredits ?? 0);
    if (!subscriptionActive && availableCredits < feature.creditsRequired) {
      throw new ApiError(
        402,
        `Insufficient credits for ${feature.label}: requires ${feature.creditsRequired} credits, available ${availableCredits}. Your existing work has been preserved.`,
      );
    }
  }

  return {
    allowed: true,
    alreadyProcessed: false,
    existingTransaction: null,
    feature,
    billingConfigured,
  };
}

/**
 * Records an executed operation ONLY after successful completion.
 * Cached hits and idempotent retries never incur duplicate deductions.
 */
export async function recordCompletedOperation({
  userId,
  operation,
  resourceId = "",
  idempotencyKey,
  cached = false,
  description = "",
  metadata = null,
  policyOverride = null,
}) {
  if (!userId || !BILLING_OPERATIONS.includes(operation)) return null;

  const feature = getFeaturePolicy(operation, policyOverride);
  const creditsCharged = cached ? 0 : feature.creditsRequired;
  const status = cached ? "cached" : "completed";

  if (idempotencyKey) {
    const existing = await UsageTransaction.findOne({ user: userId, idempotencyKey }).lean();
    if (existing) return existing;
  }

  try {
    const created = await UsageTransaction.create({
      user: userId,
      operation,
      resourceId: resourceId ? String(resourceId) : "",
      ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey).slice(0, 160) } : {}),
      creditsRequired: feature.creditsRequired,
      creditsCharged,
      status,
      description: description || feature.whatYouReceive,
      metadata,
    });
    return created.toObject();
  } catch (err) {
    if (err?.code === 11000 && idempotencyKey) {
      return UsageTransaction.findOne({ user: userId, idempotencyKey }).lean();
    }
    throw err;
  }
}

/**
 * Records a non-billable failure event for generation/export failure monitoring.
 */
export async function recordFailedOperation({
  userId,
  operation,
  resourceId = "",
  reason = "",
  metadata = null,
}) {
  if (!userId || !BILLING_OPERATIONS.includes(operation)) return null;
  try {
    const created = await UsageTransaction.create({
      user: userId,
      operation,
      resourceId: resourceId ? String(resourceId) : "",
      creditsRequired: 0,
      creditsCharged: 0,
      status: "failed",
      description: String(reason || `${operation} failed`).slice(0, 290),
      metadata,
    });
    return created.toObject();
  } catch {
    return null;
  }
}

/**
 * Returns authoritative server-computed plan status, credits, usage, and feature pricing.
 */
export async function getBillingStatus(userId, policyOverride = null) {
  const billingConfigured = policyOverride?.billingConfigured ?? BILLING_CONFIGURED;
  const gateway = getPaymentGatewayStatus();
  const [totalTransactions, creditAgg, opBreakdown, entitlements] = await Promise.all([
    UsageTransaction.countDocuments({ user: userId }),
    UsageTransaction.aggregate([
      { $match: { user: userId } },
      { $group: { _id: null, totalCharged: { $sum: "$creditsCharged" } } },
    ]).catch(() => []),
    UsageTransaction.aggregate([
      { $match: { user: userId, status: "completed" } },
      { $group: { _id: "$operation", count: { $sum: 1 } } },
    ]).catch(() => []),
    getEffectiveUserEntitlements(userId).catch(() => null),
  ]);

  const usedCredits = Number(creditAgg?.[0]?.totalCharged ?? 0);
  const availableCredits = billingConfigured ? Math.max(0, Number(policyOverride?.availableCredits ?? 0)) : null;

  const operationCounts = {};
  for (const row of opBreakdown) {
    if (row?._id) operationCounts[row._id] = row.count;
  }

  const features = FEATURE_PRICING_MATRIX.map((f) => getFeaturePolicy(f.id, policyOverride));
  const activePlan = entitlements?.plan || null;

  return {
    billingConfigured,
    paymentGateway: gateway,
    planName: billingConfigured
      ? String(policyOverride?.planName || activePlan?.name || "Configured Plan")
      : String(activePlan?.name || "Free Plan (Open Access)"),
    subscriptionStatus: entitlements?.subscriptionStatus && entitlements.subscriptionStatus !== "default_free"
      ? entitlements.subscriptionStatus
      : billingConfigured
        ? "active"
        : "not_configured",
    planLimits: activePlan?.limits || null,
    expiresAt: entitlements?.subscription?.expiresAt || null,
    availableCredits,
    availableCreditsLabel: billingConfigured
      ? `${availableCredits} credits`
      : "Unlimited",
    usedCredits,
    usedCreditsLabel: `${usedCredits} credits (${totalTransactions} recorded actions)`,
    remainingUsageLabel: billingConfigured
      ? `${availableCredits} credits remaining`
      : "Unlimited usage",
    policyNote: billingConfigured
      ? "Active credit policy enforced server-side before execution and deducted after success."
      : "No paid subscription tiers, payment gateway, or credit caps are configured in this project. All 9 core features are free and bounded only by API rate limits and file size limits.",
    rateLimits: {
      global: { max: RATE_LIMITS.GLOBAL.max, windowMinutes: Math.round(RATE_LIMITS.GLOBAL.windowMs / 60000) },
      auth: { max: RATE_LIMITS.AUTH.max, windowMinutes: Math.round(RATE_LIMITS.AUTH.windowMs / 60000) },
      ai: { max: RATE_LIMITS.AI.max, windowMinutes: Math.round(RATE_LIMITS.AI.windowMs / 60000) },
    },
    storageLimits: {
      maxFileSizeMb: Math.round(STORAGE_LIMITS.MAX_FILE_SIZE / (1024 * 1024)),
      allowedTypes: ["PDF", "DOCX"],
    },
    operationCounts,
    totalTransactions,
    features,
  };
}

export async function listTransactions(userId, { page = 1, limit = 20 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [transactions, total] = await Promise.all([
    UsageTransaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select("-__v")
      .lean(),
    UsageTransaction.countDocuments({ user: userId }),
  ]);

  return {
    transactions,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit) || 1,
    },
  };
}
