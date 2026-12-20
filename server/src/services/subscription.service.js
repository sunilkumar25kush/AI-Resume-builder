import mongoose from "mongoose";

import { Portfolio } from "../models/Portfolio.js";
import { Resume } from "../models/Resume.js";
import { SubscriptionPlan } from "../models/SubscriptionPlan.js";
import User from "../models/User.js";
import { UserSubscription } from "../models/UserSubscription.js";
import { ApiError } from "../utils/ApiError.js";
import { resolveTemplateConfig } from "./template.service.js";

const DEFAULT_FREE_PLAN_SEED = Object.freeze({
  slug: "free",
  name: "Free Open Access",
  description: "Default open workspace access across core resume, ATS, portfolio, and README tools.",
  tier: "free",
  pricing: {
    currency: "USD",
    monthlyPriceCents: 0,
    yearlyPriceCents: 0,
    billingIntervals: ["monthly", "yearly"],
  },
  limits: {
    maxResumes: null,
    maxPortfolios: null,
    aiDailyLimit: null,
    aiMonthlyLimit: null,
    allowPremiumTemplates: false,
    allowedExports: {
      pdf: true,
      docx: true,
      portfolioSource: true,
      portfolioStatic: true,
    },
  },
  features: [
    "All free resume & portfolio templates",
    "Deterministic ATS score checker",
    "PDF, DOCX, and portfolio exports",
  ],
  badge: "Default",
  isActive: true,
  isDefault: true,
  isBuiltIn: true,
  sortOrder: 0,
});

/** Detects whether a real payment gateway (Stripe / Razorpay) is configured on the backend. */
export function getPaymentGatewayStatus() {
  const hasStripe = Boolean(String(process.env.STRIPE_SECRET_KEY || "").trim());
  const hasRazorpay = Boolean(
    String(process.env.RAZORPAY_KEY_ID || "").trim() && String(process.env.RAZORPAY_KEY_SECRET || "").trim(),
  );

  if (hasStripe) {
    return {
      configured: true,
      provider: "stripe",
      label: "Stripe Connected",
      note: "Live Stripe payment gateway credentials detected.",
    };
  }

  if (hasRazorpay) {
    return {
      configured: true,
      provider: "razorpay",
      label: "Razorpay Connected",
      note: "Live Razorpay payment gateway credentials detected.",
    };
  }

  return {
    configured: false,
    provider: null,
    label: "No Payment Gateway Connected",
    note: "Plans, usage quotas, and subscriber assignments are administrator-managed until Stripe or Razorpay credentials are configured. No synthetic charges or fake revenue metrics are generated.",
  };
}

let seedPromise = null;

/** Ensures the built-in Free default plan exists cleanly without creating fake paid subscriptions. */
export async function ensureDefaultSubscriptionPlans() {
  if (mongoose.connection.readyState !== 1) return null;
  if (!seedPromise) {
    seedPromise = (async () => {
      const freeExists = await SubscriptionPlan.exists({ slug: "free" });
      if (!freeExists) {
        const hasDefault = await SubscriptionPlan.exists({ isDefault: true, isActive: true });
        await SubscriptionPlan.create({
          ...DEFAULT_FREE_PLAN_SEED,
          isDefault: !hasDefault,
        }).catch(() => {});
      }
    })().finally(() => {
      seedPromise = null;
    });
  }
  await seedPromise;
  return SubscriptionPlan.findOne({ slug: "free" }).lean();
}

/** Resolves the fallback default active plan (built-in Free plan if none marked default). */
export async function getDefaultSubscriptionPlan() {
  if (mongoose.connection.readyState !== 1) {
    return { ...DEFAULT_FREE_PLAN_SEED };
  }
  await ensureDefaultSubscriptionPlans();
  const plan =
    (await SubscriptionPlan.findOne({ isDefault: true, isActive: true }).sort({ sortOrder: 1 }).lean()) ||
    (await SubscriptionPlan.findOne({ slug: "free" }).lean()) ||
    (await SubscriptionPlan.findOne({ isActive: true, tier: "free" }).sort({ sortOrder: 1 }).lean());

  return plan || { ...DEFAULT_FREE_PLAN_SEED };
}

/**
 * Resolves a user's authoritative active subscription and effective plan limits.
 * Expired, canceled, past_due, or inactive subscriptions automatically fall back to the default Free plan.
 */
export async function getEffectiveUserEntitlements(userId) {
  const defaultPlan = await getDefaultSubscriptionPlan();
  if (!userId || !mongoose.isValidObjectId(userId) || mongoose.connection.readyState !== 1) {
    return {
      plan: defaultPlan,
      subscription: null,
      subscriptionStatus: "default_free",
      isExpiredFallback: false,
    };
  }

  const now = new Date();
  const subDoc = await UserSubscription.findOne({ user: userId }).populate("plan").lean();

  if (subDoc && subDoc.plan) {
    const expiredByDate = subDoc.expiresAt ? new Date(subDoc.expiresAt).getTime() <= now.getTime() : false;
    const isEntitledStatus = subDoc.status === "active" || subDoc.status === "trialing";

    if (expiredByDate && isEntitledStatus) {
      void UserSubscription.updateOne({ _id: subDoc._id }, { $set: { status: "expired" } }).catch(() => {});
      void User.updateOne({ _id: userId }, { $set: { planTier: "free" } }).catch(() => {});
    }

    if (isEntitledStatus && !expiredByDate) {
      return {
        plan: subDoc.plan,
        subscription: subDoc,
        subscriptionStatus: subDoc.status,
        isExpiredFallback: false,
      };
    }

    return {
      plan: defaultPlan,
      subscription: { ...subDoc, status: expiredByDate ? "expired" : subDoc.status },
      subscriptionStatus: expiredByDate ? "expired" : subDoc.status,
      isExpiredFallback: true,
    };
  }

  // Compatibility bridge: if User.planTier was previously changed (e.g., via /admin/users) without a UserSubscription row
  const userDoc = await User.findById(userId).select("planTier").lean();
  if (userDoc?.planTier && userDoc.planTier !== "free") {
    const matched = await SubscriptionPlan.findOne({ slug: userDoc.planTier, isActive: true }).lean();
    if (matched) {
      return {
        plan: matched,
        subscription: null,
        subscriptionStatus: "active",
        isExpiredFallback: false,
      };
    }
  }

  return {
    plan: defaultPlan,
    subscription: null,
    subscriptionStatus: "default_free",
    isExpiredFallback: false,
  };
}

/** Enforces plan maxResumes limit server-side before creating/duplicating/generating a resume. */
export async function assertResumeCreationAllowed(userId) {
  if (!userId || !mongoose.isValidObjectId(userId) || mongoose.connection.readyState !== 1) return null;
  const { plan } = await getEffectiveUserEntitlements(userId);
  const maxResumes = plan?.limits?.maxResumes;

  if (typeof maxResumes === "number" && maxResumes >= 0) {
    const currentCount = await Resume.countDocuments({
      user: userId,
      "moderation.isRemoved": { $ne: true },
    });
    if (currentCount >= maxResumes) {
      throw ApiError.forbidden(
        `Resume limit reached (${currentCount}/${maxResumes}) on your "${plan.name}" plan. Upgrade your plan or remove an existing resume to create a new one.`,
      );
    }
  }
  return plan;
}

/** Enforces plan maxPortfolios limit server-side before creating or AI-generating a portfolio. */
export async function assertPortfolioCreationAllowed(userId) {
  if (!userId || !mongoose.isValidObjectId(userId) || mongoose.connection.readyState !== 1) return null;
  const { plan } = await getEffectiveUserEntitlements(userId);
  const maxPortfolios = plan?.limits?.maxPortfolios;

  if (typeof maxPortfolios === "number" && maxPortfolios >= 0) {
    const currentCount = await Portfolio.countDocuments({
      userId,
      "moderation.isRemoved": { $ne: true },
    });
    if (currentCount >= maxPortfolios) {
      throw ApiError.forbidden(
        `Portfolio limit reached (${currentCount}/${maxPortfolios}) on your "${plan.name}" plan. Upgrade your plan or delete an existing portfolio to continue.`,
      );
    }
  }
  return plan;
}

/** Enforces premium template restrictions server-side on creation, selection, and export. */
export async function assertTemplateAccessAllowed(userId, type, templateSlugOrLegacy) {
  if (!templateSlugOrLegacy || mongoose.connection.readyState !== 1) return null;
  const resolved = await resolveTemplateConfig(type, templateSlugOrLegacy);
  if (resolved.tier !== "premium") {
    return resolved;
  }

  const { plan } = await getEffectiveUserEntitlements(userId);
  if (!plan?.limits?.allowPremiumTemplates) {
    throw ApiError.forbidden(
      `The "${resolved.slug}" ${type} template is marked Premium and requires a subscription plan with premium template access. Current plan: ${plan?.name || "Free Open Access"}.`,
    );
  }
  return resolved;
}

/** Enforces export format entitlement if restricted by plan configuration. */
export async function assertExportAllowed(userId, exportType) {
  if (!userId || !mongoose.isValidObjectId(userId) || mongoose.connection.readyState !== 1) return null;
  const { plan } = await getEffectiveUserEntitlements(userId);
  const allowedExports = plan?.limits?.allowedExports;
  if (allowedExports && allowedExports[exportType] === false) {
    throw ApiError.forbidden(
      `Export format "${exportType}" is disabled on your current "${plan.name}" plan.`,
    );
  }
  return plan;
}

/** Maps a SubscriptionPlan tier/slug onto User.planTier enum ("free" | "pro" | "enterprise") cleanly. */
export function resolveLegacyUserPlanTier(plan) {
  if (!plan || plan.tier === "free") return "free";
  if (String(plan.slug || "").toLowerCase().includes("enterprise")) return "enterprise";
  return "pro";
}
