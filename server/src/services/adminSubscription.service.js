import mongoose from "mongoose";

import { BILLING_CONFIGURED, GUEST_EXPLORER_EMAIL } from "../constants/index.js";
import { PaymentTransaction } from "../models/PaymentTransaction.js";
import { Portfolio } from "../models/Portfolio.js";
import { Resume } from "../models/Resume.js";
import { SubscriptionPlan } from "../models/SubscriptionPlan.js";
import { UsageTransaction } from "../models/UsageTransaction.js";
import User from "../models/User.js";
import { UserSubscription } from "../models/UserSubscription.js";
import { ApiError } from "../utils/ApiError.js";
import { recordAuditLog } from "./auditLog.service.js";
import { FEATURE_PRICING_MATRIX } from "./billing.service.js";
import {
  ensureDefaultSubscriptionPlans,
  getPaymentGatewayStatus,
  resolveLegacyUserPlanTier,
} from "./subscription.service.js";

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatPlanDto(planDoc, subscriberCount = 0) {
  return {
    id: String(planDoc._id),
    slug: planDoc.slug,
    name: planDoc.name,
    description: planDoc.description || "",
    tier: planDoc.tier || "free",
    pricing: {
      currency: planDoc.pricing?.currency || "USD",
      monthlyPriceCents: planDoc.pricing?.monthlyPriceCents ?? 0,
      yearlyPriceCents: planDoc.pricing?.yearlyPriceCents ?? 0,
      billingIntervals: Array.isArray(planDoc.pricing?.billingIntervals)
        ? planDoc.pricing.billingIntervals
        : ["monthly", "yearly"],
    },
    limits: {
      maxResumes: planDoc.limits?.maxResumes ?? null,
      maxPortfolios: planDoc.limits?.maxPortfolios ?? null,
      aiDailyLimit: planDoc.limits?.aiDailyLimit ?? null,
      aiMonthlyLimit: planDoc.limits?.aiMonthlyLimit ?? null,
      allowPremiumTemplates: Boolean(planDoc.limits?.allowPremiumTemplates),
      allowedExports: {
        pdf: planDoc.limits?.allowedExports?.pdf !== false,
        docx: planDoc.limits?.allowedExports?.docx !== false,
        portfolioSource: planDoc.limits?.allowedExports?.portfolioSource !== false,
        portfolioStatic: planDoc.limits?.allowedExports?.portfolioStatic !== false,
      },
    },
    features: Array.isArray(planDoc.features) ? planDoc.features : [],
    badge: planDoc.badge || "",
    isActive: planDoc.isActive !== false,
    isDefault: Boolean(planDoc.isDefault),
    isBuiltIn: Boolean(planDoc.isBuiltIn),
    sortOrder: planDoc.sortOrder ?? 0,
    subscriberCount,
    createdAt: planDoc.createdAt,
    updatedAt: planDoc.updatedAt,
  };
}

/** Complete Admin Subscription & Pricing Management snapshot. */
export async function getAdminSubscriptionsData({
  search = "",
  planSlug = "all",
  subStatus = "all",
  txStatus = "all",
  subPage = 1,
  subLimit = 15,
  txPage = 1,
  txLimit = 15,
} = {}) {
  await ensureDefaultSubscriptionPlans();
  const paymentGateway = getPaymentGatewayStatus();

  const [plans, subCountsByPlan, defaultUsersCount, subStatusCounts, failedPaymentsCount, totalUsageTransactions, totalPaymentTransactions] =
    await Promise.all([
      SubscriptionPlan.find({}).sort({ sortOrder: 1, createdAt: 1 }).lean(),
      UserSubscription.aggregate([
        { $match: { status: { $in: ["active", "trialing"] } } },
        { $group: { _id: "$planSlug", count: { $sum: 1 } } },
      ]),
      User.countDocuments({ email: { $ne: GUEST_EXPLORER_EMAIL }, planTier: "free" }),
      UserSubscription.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      PaymentTransaction.countDocuments({ status: "failed" }),
      UsageTransaction.countDocuments({}),
      PaymentTransaction.countDocuments({}),
    ]);

  const countMap = new Map(subCountsByPlan.map((r) => [r._id, r.count]));
  const totalAssignedSubs = Array.from(countMap.values()).reduce((sum, n) => sum + n, 0);

  const formattedPlans = plans.map((p) => formatPlanDto(p, countMap.get(p.slug) ?? 0));
  const defaultPlan = formattedPlans.find((p) => p.isDefault && p.isActive) || formattedPlans[0] || null;

  // Subscriber query & filtering
  const subQuery = {};
  if (planSlug !== "all") {
    subQuery.planSlug = planSlug;
  }
  if (subStatus !== "all") {
    subQuery.status = subStatus;
  }
  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    const matchingUsers = await User.find({
      email: { $ne: GUEST_EXPLORER_EMAIL },
      $or: [{ name: regex }, { email: regex }],
    })
      .select("_id")
      .limit(100)
      .lean();
    const matchedIds = matchingUsers.map((u) => u._id);
    if (matchedIds.length === 0) {
      subQuery._id = { $in: [] };
    } else {
      subQuery.user = { $in: matchedIds };
    }
  }

  const safeSubPage = Math.max(1, Number(subPage) || 1);
  const safeSubLimit = Math.min(100, Math.max(1, Number(subLimit) || 15));
  const subSkip = (safeSubPage - 1) * safeSubLimit;

  const txQuery = {};
  if (txStatus !== "all") {
    txQuery.status = txStatus;
  }
  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    const matchingUsers = await User.find({ $or: [{ name: regex }, { email: regex }] })
      .select("_id")
      .limit(100)
      .lean();
    const matchedIds = matchingUsers.map((u) => u._id);
    txQuery.$or = [
      { externalPaymentId: regex },
      { planSlug: regex },
      { failureCode: regex },
      ...(matchedIds.length ? [{ user: { $in: matchedIds } }] : []),
    ];
  }

  const safeTxPage = Math.max(1, Number(txPage) || 1);
  const safeTxLimit = Math.min(100, Math.max(1, Number(txLimit) || 15));
  const txSkip = (safeTxPage - 1) * safeTxLimit;

  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [subRows, subTotal, expiringSoonCount, txRows, txTotal, totalRegisteredUsers] = await Promise.all([
    UserSubscription.find(subQuery)
      .sort({ updatedAt: -1 })
      .skip(subSkip)
      .limit(safeSubLimit)
      .populate("user", "name email role planTier isActive")
      .populate("plan", "name slug tier pricing")
      .lean(),
    UserSubscription.countDocuments(subQuery),
    UserSubscription.countDocuments({
      status: { $in: ["active", "trialing"] },
      expiresAt: { $gte: now, $lte: in7Days },
    }),
    PaymentTransaction.find(txQuery)
      .sort({ occurredAt: -1 })
      .skip(txSkip)
      .limit(safeTxLimit)
      .populate("user", "name email")
      .lean(),
    PaymentTransaction.countDocuments(txQuery),
    User.countDocuments({ email: { $ne: GUEST_EXPLORER_EMAIL } }),
  ]);

  // Attach real resume/portfolio counts for displayed subscribers
  const subUserIds = subRows.map((r) => r.user?._id).filter(Boolean);
  const [resumeAgg, portfolioAgg] = subUserIds.length
    ? await Promise.all([
        Resume.aggregate([
          { $match: { user: { $in: subUserIds }, "moderation.isRemoved": { $ne: true } } },
          { $group: { _id: "$user", count: { $sum: 1 } } },
        ]),
        Portfolio.aggregate([
          { $match: { userId: { $in: subUserIds }, "moderation.isRemoved": { $ne: true } } },
          { $group: { _id: "$userId", count: { $sum: 1 } } },
        ]),
      ])
    : [[], []];

  const rCountMap = new Map(resumeAgg.map((r) => [String(r._id), r.count]));
  const pCountMap = new Map(portfolioAgg.map((p) => [String(p._id), p.count]));

  const statusSummaryMap = new Map(subStatusCounts.map((s) => [s._id, s.count]));
  const premiumPlanSlugs = new Set(formattedPlans.filter((p) => p.tier === "premium").map((p) => p.slug));
  const premiumSubscribers = Array.from(countMap.entries())
    .filter(([slug]) => premiumPlanSlugs.has(slug))
    .reduce((acc, [, c]) => acc + c, 0);

  return {
    billingConfigured: BILLING_CONFIGURED,
    paymentGateway,
    planLabel: defaultPlan ? defaultPlan.name : "Free Open Access",
    overview: {
      totalPlans: formattedPlans.length,
      activePlans: formattedPlans.filter((p) => p.isActive).length,
      totalRegisteredUsers,
      assignedSubscriptions: totalAssignedSubs,
      activeSubscribers: (statusSummaryMap.get("active") ?? 0) + (statusSummaryMap.get("trialing") ?? 0),
      freePlanUsers: defaultUsersCount,
      premiumSubscribers,
      expiringSoonCount,
      failedPaymentsCount,
      totalPaymentTransactions,
      totalUsageTransactions,
    },
    plans: formattedPlans,
    subscribers: subRows.map((s) => ({
      id: String(s._id),
      user: s.user
        ? {
            id: String(s.user._id),
            name: s.user.name,
            email: s.user.email,
            role: s.user.role,
            isActive: s.user.isActive !== false,
          }
        : null,
      planId: s.plan ? String(s.plan._id) : null,
      planSlug: s.plan?.slug || s.planSlug,
      planName: s.plan?.name || s.planSlug,
      planTier: s.plan?.tier || "free",
      status: s.status,
      billingInterval: s.billingInterval,
      startsAt: s.startsAt,
      expiresAt: s.expiresAt,
      canceledAt: s.canceledAt,
      assignmentSource: s.assignmentSource,
      adminNote: s.adminNote || "",
      usage: s.user
        ? {
            resumesCount: rCountMap.get(String(s.user._id)) ?? 0,
            portfoliosCount: pCountMap.get(String(s.user._id)) ?? 0,
          }
        : { resumesCount: 0, portfoliosCount: 0 },
      updatedAt: s.updatedAt,
    })),
    subscribersPagination: {
      page: safeSubPage,
      limit: safeSubLimit,
      total: subTotal,
      totalPages: Math.max(1, Math.ceil(subTotal / safeSubLimit)),
    },
    transactions: txRows.map((tx) => ({
      id: String(tx._id),
      user: tx.user
        ? { id: String(tx.user._id), name: tx.user.name, email: tx.user.email }
        : null,
      planSlug: tx.planSlug,
      provider: tx.provider,
      externalPaymentId: tx.externalPaymentId,
      amountCents: tx.amountCents,
      currency: tx.currency,
      billingInterval: tx.billingInterval,
      status: tx.status,
      failureCode: tx.failureCode,
      failureMessage: tx.failureMessage,
      occurredAt: tx.occurredAt,
    })),
    transactionsPagination: {
      page: safeTxPage,
      limit: safeTxLimit,
      total: txTotal,
      totalPages: Math.max(1, Math.ceil(txTotal / safeTxLimit)),
    },
    features: FEATURE_PRICING_MATRIX,
  };
}

/** Admin endpoint: creates a new subscription plan in MongoDB. */
export async function createAdminSubscriptionPlan({ actor, data, req }) {
  await ensureDefaultSubscriptionPlans();
  const slug = data.slug.trim().toLowerCase();

  const existing = await SubscriptionPlan.exists({ slug });
  if (existing) {
    throw ApiError.conflict(`A subscription plan with slug "${slug}" already exists`);
  }

  const tier = data.tier || "free";
  if (tier === "free" && ((data.pricing?.monthlyPriceCents ?? 0) > 0 || (data.pricing?.yearlyPriceCents ?? 0) > 0)) {
    throw ApiError.badRequest("Free-tier plans must have $0 monthly and yearly pricing.");
  }

  if (data.isDefault) {
    await SubscriptionPlan.updateMany({ isDefault: true }, { $set: { isDefault: false } });
  }

  const nextSortOrder =
    data.sortOrder !== undefined
      ? data.sortOrder
      : ((await SubscriptionPlan.findOne({}).sort({ sortOrder: -1 }).select("sortOrder").lean())?.sortOrder ?? 0) + 1;

  const created = await SubscriptionPlan.create({
    slug,
    name: data.name,
    description: data.description || "",
    tier,
    pricing: {
      currency: data.pricing?.currency || "USD",
      monthlyPriceCents: tier === "free" ? 0 : (data.pricing?.monthlyPriceCents ?? 0),
      yearlyPriceCents: tier === "free" ? 0 : (data.pricing?.yearlyPriceCents ?? 0),
      billingIntervals: data.pricing?.billingIntervals?.length ? data.pricing.billingIntervals : ["monthly", "yearly"],
    },
    limits: {
      maxResumes: data.limits?.maxResumes ?? null,
      maxPortfolios: data.limits?.maxPortfolios ?? null,
      aiDailyLimit: data.limits?.aiDailyLimit ?? null,
      aiMonthlyLimit: data.limits?.aiMonthlyLimit ?? null,
      allowPremiumTemplates: Boolean(data.limits?.allowPremiumTemplates),
      allowedExports: {
        pdf: data.limits?.allowedExports?.pdf !== false,
        docx: data.limits?.allowedExports?.docx !== false,
        portfolioSource: data.limits?.allowedExports?.portfolioSource !== false,
        portfolioStatic: data.limits?.allowedExports?.portfolioStatic !== false,
      },
    },
    features: data.features || [],
    badge: data.badge || "",
    isActive: data.isDefault ? true : data.isActive !== false,
    isDefault: Boolean(data.isDefault),
    isBuiltIn: false,
    sortOrder: nextSortOrder,
    updatedBy: actor._id,
  });

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.subscription.plan_created",
    targetType: "subscription_plan",
    targetId: created._id,
    summary: `Created ${created.tier} plan "${created.name}" (${created.slug})`,
    metadata: { slug: created.slug, tier: created.tier, limits: created.limits, pricing: created.pricing },
  });

  return formatPlanDto(created.toObject(), 0);
}

/** Admin endpoint: updates an existing subscription plan (pricing, intervals, limits, template access, status). */
export async function updateAdminSubscriptionPlan({ actor, planId, data, req }) {
  await ensureDefaultSubscriptionPlans();
  if (!mongoose.isValidObjectId(planId)) {
    throw ApiError.badRequest("Invalid subscription plan ID");
  }

  const plan = await SubscriptionPlan.findById(planId);
  if (!plan) {
    throw ApiError.notFound("Subscription plan not found");
  }

  if (data.isActive === false && plan.isDefault) {
    throw ApiError.badRequest("Cannot deactivate the default workspace plan. Set another active plan as default first.");
  }

  if (data.isActive === false) {
    const otherActiveCount = await SubscriptionPlan.countDocuments({ isActive: true, _id: { $ne: plan._id } });
    if (otherActiveCount === 0) {
      throw ApiError.badRequest("At least one active subscription plan must remain enabled.");
    }
  }

  const nextTier = data.tier ?? plan.tier;
  if (nextTier === "free") {
    const mPrice = data.pricing?.monthlyPriceCents ?? plan.pricing?.monthlyPriceCents ?? 0;
    const yPrice = data.pricing?.yearlyPriceCents ?? plan.pricing?.yearlyPriceCents ?? 0;
    if (mPrice > 0 || yPrice > 0) {
      throw ApiError.badRequest("Free-tier plans must have zero monthly and yearly pricing.");
    }
  }

  if (data.name !== undefined) plan.name = data.name;
  if (data.description !== undefined) plan.description = data.description;
  if (data.tier !== undefined) plan.tier = data.tier;
  if (data.badge !== undefined) plan.badge = data.badge;
  if (data.features !== undefined) plan.features = data.features;
  if (data.sortOrder !== undefined) plan.sortOrder = data.sortOrder;

  if (data.pricing !== undefined) {
    plan.pricing = {
      currency: data.pricing.currency ?? plan.pricing?.currency ?? "USD",
      monthlyPriceCents: nextTier === "free" ? 0 : (data.pricing.monthlyPriceCents ?? plan.pricing?.monthlyPriceCents ?? 0),
      yearlyPriceCents: nextTier === "free" ? 0 : (data.pricing.yearlyPriceCents ?? plan.pricing?.yearlyPriceCents ?? 0),
      billingIntervals:
        data.pricing.billingIntervals ?? plan.pricing?.billingIntervals ?? ["monthly", "yearly"],
    };
  } else if (nextTier === "free") {
    plan.pricing.monthlyPriceCents = 0;
    plan.pricing.yearlyPriceCents = 0;
  }

  if (data.limits !== undefined) {
    const curLimits = plan.limits || {};
    plan.limits = {
      maxResumes: data.limits.maxResumes !== undefined ? data.limits.maxResumes : (curLimits.maxResumes ?? null),
      maxPortfolios: data.limits.maxPortfolios !== undefined ? data.limits.maxPortfolios : (curLimits.maxPortfolios ?? null),
      aiDailyLimit: data.limits.aiDailyLimit !== undefined ? data.limits.aiDailyLimit : (curLimits.aiDailyLimit ?? null),
      aiMonthlyLimit: data.limits.aiMonthlyLimit !== undefined ? data.limits.aiMonthlyLimit : (curLimits.aiMonthlyLimit ?? null),
      allowPremiumTemplates:
        data.limits.allowPremiumTemplates !== undefined
          ? Boolean(data.limits.allowPremiumTemplates)
          : Boolean(curLimits.allowPremiumTemplates),
      allowedExports: {
        pdf: data.limits.allowedExports?.pdf !== undefined ? data.limits.allowedExports.pdf : curLimits.allowedExports?.pdf !== false,
        docx: data.limits.allowedExports?.docx !== undefined ? data.limits.allowedExports.docx : curLimits.allowedExports?.docx !== false,
        portfolioSource:
          data.limits.allowedExports?.portfolioSource !== undefined
            ? data.limits.allowedExports.portfolioSource
            : curLimits.allowedExports?.portfolioSource !== false,
        portfolioStatic:
          data.limits.allowedExports?.portfolioStatic !== undefined
            ? data.limits.allowedExports.portfolioStatic
            : curLimits.allowedExports?.portfolioStatic !== false,
      },
    };
  }

  if (data.isActive !== undefined) {
    plan.isActive = data.isActive;
  }
  if (data.isDefault === true) {
    plan.isDefault = true;
    plan.isActive = true;
    await SubscriptionPlan.updateMany({ _id: { $ne: plan._id } }, { $set: { isDefault: false } });
  }

  plan.updatedBy = actor._id;
  await plan.save();

  // Keep User.planTier synced for active subscribers when tier changes
  const legacyTier = resolveLegacyUserPlanTier(plan);
  const activeSubIds = await UserSubscription.find({
    plan: plan._id,
    status: { $in: ["active", "trialing"] },
  }).distinct("user");
  if (activeSubIds.length > 0) {
    await User.updateMany({ _id: { $in: activeSubIds } }, { $set: { planTier: legacyTier } });
  }

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.subscription.plan_updated",
    targetType: "subscription_plan",
    targetId: plan._id,
    summary: `Updated plan "${plan.name}" (${plan.slug})`,
    metadata: { slug: plan.slug, updatedFields: Object.keys(data) },
  });

  const subCount = await UserSubscription.countDocuments({
    plan: plan._id,
    status: { $in: ["active", "trialing"] },
  });
  return formatPlanDto(plan.toObject(), subCount);
}

/** Admin endpoint: deletes a custom subscription plan when no subscribers reference it. */
export async function deleteAdminSubscriptionPlan({ actor, planId, req }) {
  await ensureDefaultSubscriptionPlans();
  if (!mongoose.isValidObjectId(planId)) {
    throw ApiError.badRequest("Invalid subscription plan ID");
  }

  const plan = await SubscriptionPlan.findById(planId);
  if (!plan) {
    throw ApiError.notFound("Subscription plan not found");
  }
  if (plan.isBuiltIn || plan.slug === "free") {
    throw ApiError.badRequest("Built-in Free default plan cannot be deleted. You can edit its limits instead.");
  }
  if (plan.isDefault) {
    throw ApiError.badRequest("Default plan cannot be deleted. Assign another default plan first.");
  }

  const refCount = await UserSubscription.countDocuments({ plan: plan._id });
  if (refCount > 0) {
    throw ApiError.conflict(
      `Cannot delete "${plan.name}" while ${refCount} subscriber record(s) still reference it. Reassign subscribers or deactivate the plan instead.`,
    );
  }

  await SubscriptionPlan.deleteOne({ _id: plan._id });

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.subscription.plan_deleted",
    targetType: "subscription_plan",
    targetId: plan._id,
    summary: `Deleted subscription plan "${plan.name}" (${plan.slug})`,
    metadata: { slug: plan.slug },
  });

  return { id: String(plan._id), slug: plan.slug };
}

/** Admin endpoint: assigns or updates a user's subscription plan, status, billing interval, and start/expiry dates. */
export async function upsertAdminUserSubscription({ actor, userId, data, req }) {
  await ensureDefaultSubscriptionPlans();
  if (!mongoose.isValidObjectId(userId)) {
    throw ApiError.badRequest("Invalid user ID");
  }

  const targetUser = await User.findById(userId).select("_id name email planTier");
  if (!targetUser || targetUser.email === GUEST_EXPLORER_EMAIL) {
    throw ApiError.notFound("Target user account not found");
  }

  const plan = data.planId
    ? await SubscriptionPlan.findById(data.planId).lean()
    : await SubscriptionPlan.findOne({ slug: data.planSlug.trim().toLowerCase() }).lean();

  if (!plan) {
    throw ApiError.notFound("Selected subscription plan not found");
  }
  if (!plan.isActive && (data.status === "active" || data.status === "trialing")) {
    throw ApiError.badRequest(`Plan "${plan.name}" is deactivated. Activate it before assigning active subscribers.`);
  }

  const startsAt = data.startsAt ? new Date(data.startsAt) : new Date();
  const expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
  if (Number.isNaN(startsAt.getTime())) {
    throw ApiError.badRequest("Invalid subscription start date");
  }
  if (expiresAt && (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= startsAt.getTime())) {
    throw ApiError.badRequest("Subscription expiry date must be after the start date");
  }

  const nextStatus = data.status || "active";
  const canceledAt = nextStatus === "canceled" ? new Date() : null;

  const updatedSub = await UserSubscription.findOneAndUpdate(
    { user: targetUser._id },
    {
      $set: {
        user: targetUser._id,
        plan: plan._id,
        planSlug: plan.slug,
        status: nextStatus,
        billingInterval: data.billingInterval || (plan.tier === "free" ? "free" : "monthly"),
        startsAt,
        expiresAt,
        canceledAt,
        assignmentSource: "admin_assigned",
        adminNote: data.adminNote || "",
        updatedBy: actor._id,
      },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  )
    .populate("plan", "name slug tier pricing")
    .lean();

  // Keep User.planTier synced strictly with active entitlement
  const isEntitled = (nextStatus === "active" || nextStatus === "trialing") && (!expiresAt || expiresAt > new Date());
  const nextLegacyTier = isEntitled ? resolveLegacyUserPlanTier(plan) : "free";
  if (targetUser.planTier !== nextLegacyTier) {
    await User.updateOne({ _id: targetUser._id }, { $set: { planTier: nextLegacyTier } });
  }

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.subscription.user_updated",
    targetType: "user",
    targetId: targetUser._id,
    summary: `Assigned "${plan.name}" (${nextStatus}) to ${targetUser.email}`,
    metadata: {
      planSlug: plan.slug,
      status: nextStatus,
      billingInterval: updatedSub.billingInterval,
      startsAt,
      expiresAt,
    },
  });

  return {
    id: String(updatedSub._id),
    userId: String(targetUser._id),
    planId: String(plan._id),
    planSlug: plan.slug,
    planName: plan.name,
    planTier: plan.tier,
    status: updatedSub.status,
    billingInterval: updatedSub.billingInterval,
    startsAt: updatedSub.startsAt,
    expiresAt: updatedSub.expiresAt,
    adminNote: updatedSub.adminNote,
  };
}
