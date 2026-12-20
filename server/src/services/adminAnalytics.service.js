import { GUEST_EXPLORER_EMAIL } from "../constants/index.js";
import { AiRequestLog } from "../models/AiRequestLog.js";
import { Optimization } from "../models/Optimization.js";
import { Portfolio } from "../models/Portfolio.js";
import { PaymentTransaction } from "../models/PaymentTransaction.js";
import { Resume } from "../models/Resume.js";
import { SubscriptionPlan } from "../models/SubscriptionPlan.js";
import { UsageTransaction } from "../models/UsageTransaction.js";
import User from "../models/User.js";
import { UserSubscription } from "../models/UserSubscription.js";
import { ApiError } from "../utils/ApiError.js";
import { recordAuditLog } from "./auditLog.service.js";
import { getPaymentGatewayStatus } from "./subscription.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
}

function endOfUtcDay(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
}

/** Resolves preset ('today' | '7d' | '30d' | '90d' | 'custom') and comparison period bounds in UTC. */
export function resolveAnalyticsDateRange({ preset = "30d", fromDate = "", toDate = "" } = {}) {
  const now = new Date();
  let start;
  let end = now;

  if (preset === "today") {
    start = startOfUtcDay(now);
  } else if (preset === "7d") {
    const d = new Date(now.getTime() - 6 * DAY_MS);
    start = startOfUtcDay(d);
  } else if (preset === "90d") {
    const d = new Date(now.getTime() - 89 * DAY_MS);
    start = startOfUtcDay(d);
  } else if (preset === "custom" && fromDate && toDate) {
    const parsedFrom = new Date(fromDate);
    const parsedTo = new Date(toDate);
    if (Number.isNaN(parsedFrom.getTime()) || Number.isNaN(parsedTo.getTime())) {
      throw ApiError.badRequest("Invalid custom date range");
    }
    start = startOfUtcDay(parsedFrom);
    end = endOfUtcDay(parsedTo);
    if (end.getTime() < start.getTime()) {
      throw ApiError.badRequest("End date must be on or after start date");
    }
    const maxSpanDays = 366;
    if ((end.getTime() - start.getTime()) / DAY_MS > maxSpanDays) {
      throw ApiError.badRequest(`Custom date range cannot exceed ${maxSpanDays} days`);
    }
  } else {
    const d = new Date(now.getTime() - 29 * DAY_MS);
    start = startOfUtcDay(d);
  }

  const dayCount = Math.max(1, Math.min(366, Math.ceil((endOfUtcDay(end).getTime() - start.getTime()) / DAY_MS)));
  const durationMs = Math.max(DAY_MS, end.getTime() - start.getTime());
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs + 1);

  return {
    preset,
    start,
    end,
    prevStart,
    prevEnd,
    dayCount,
    fromIso: start.toISOString(),
    toIso: end.toISOString(),
    prevFromIso: prevStart.toISOString(),
    prevToIso: prevEnd.toISOString(),
  };
}

function calcDeltaPercent(current, previous) {
  if (typeof previous !== "number" || previous === 0) {
    return current > 0 ? null : 0;
  }
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

async function aggregateDailyBuckets(Model, match, dateField, start, end) {
  const rows = await Model.aggregate([
    { $match: { ...match, [dateField]: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: `$${dateField}`, timezone: "UTC" } },
        count: { $sum: 1 },
      },
    },
  ]);

  const map = new Map(rows.map((r) => [r._id, r.count]));
  const points = [];
  let cursor = startOfUtcDay(start);
  const lastDay = startOfUtcDay(end);
  while (cursor.getTime() <= lastDay.getTime() && points.length < 370) {
    const iso = cursor.toISOString().slice(0, 10);
    const label = cursor.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    points.push({ date: iso, label, count: map.get(iso) ?? 0 });
    cursor = new Date(cursor.getTime() + DAY_MS);
  }
  return points;
}

async function fetchPaginatedRecords({
  recordType = "users",
  start,
  end,
  page = 1,
  limit = 15,
}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 15));
  const skip = (safePage - 1) * safeLimit;
  const rangeFilter = { $gte: start, $lte: end };

  if (recordType === "generations") {
    const q = { createdAt: rangeFilter };
    const [rows, total] = await Promise.all([
      UsageTransaction.find(q)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .populate("user", "name email")
        .lean(),
      UsageTransaction.countDocuments(q),
    ]);
    return {
      recordType,
      items: rows.map((r) => ({
        id: String(r._id),
        primary: r.operation,
        secondary: r.user ? `${r.user.name} (${r.user.email})` : "Deleted user",
        status: r.status,
        meta: r.description || r.resourceId || "—",
        createdAt: r.createdAt,
      })),
      pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.max(1, Math.ceil(total / safeLimit)) },
    };
  }

  if (recordType === "ai_requests") {
    const q = { createdAt: rangeFilter };
    const [rows, total] = await Promise.all([
      AiRequestLog.find(q)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .populate("user", "name email")
        .lean(),
      AiRequestLog.countDocuments(q),
    ]);
    return {
      recordType,
      items: rows.map((r) => ({
        id: String(r._id),
        primary: r.feature,
        secondary: r.user ? `${r.user.name} (${r.user.email})` : "System",
        status: r.status,
        meta: `${r.model} · ${r.durationMs}ms · ${r.tokensExposed ? `${r.totalTokens ?? 0} tok` : "tokens n/a"}${r.errorCategory ? ` · ${r.errorCategory}` : ""}`,
        createdAt: r.createdAt,
      })),
      pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.max(1, Math.ceil(total / safeLimit)) },
    };
  }

  if (recordType === "subscriptions") {
    const q = { updatedAt: rangeFilter };
    const [rows, total] = await Promise.all([
      UserSubscription.find(q)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .populate("user", "name email")
        .populate("plan", "name slug tier")
        .lean(),
      UserSubscription.countDocuments(q),
    ]);
    return {
      recordType,
      items: rows.map((r) => ({
        id: String(r._id),
        primary: r.plan?.name || r.planSlug,
        secondary: r.user ? `${r.user.name} (${r.user.email})` : "Deleted user",
        status: r.status,
        meta: `${r.billingInterval}${r.expiresAt ? ` · Expires ${new Date(r.expiresAt).toLocaleDateString()}` : " · No expiry"}`,
        createdAt: r.updatedAt || r.createdAt,
      })),
      pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.max(1, Math.ceil(total / safeLimit)) },
    };
  }

  if (recordType === "transactions") {
    const q = { occurredAt: rangeFilter };
    const [rows, total] = await Promise.all([
      PaymentTransaction.find(q)
        .sort({ occurredAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .populate("user", "name email")
        .lean(),
      PaymentTransaction.countDocuments(q),
    ]);
    return {
      recordType,
      items: rows.map((r) => ({
        id: String(r._id),
        primary: `${r.currency} ${(r.amountCents / 100).toFixed(2)} (${r.provider})`,
        secondary: r.user ? `${r.user.name} (${r.user.email})` : "Deleted user",
        status: r.status,
        meta: r.failureMessage || r.externalPaymentId || r.planSlug || "—",
        createdAt: r.occurredAt,
      })),
      pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.max(1, Math.ceil(total / safeLimit)) },
    };
  }

  // Default: users registered in window
  const q = { email: { $ne: GUEST_EXPLORER_EMAIL }, createdAt: rangeFilter };
  const [rows, total] = await Promise.all([
    User.find(q)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select("name email role planTier isActive lastActiveAt createdAt")
      .lean(),
    User.countDocuments(q),
  ]);
  return {
    recordType: "users",
    items: rows.map((u) => ({
      id: String(u._id),
      primary: u.name,
      secondary: u.email,
      status: u.isActive === false ? "suspended" : "active",
      meta: `${u.role} · ${u.planTier || "free"}`,
      createdAt: u.createdAt,
    })),
    pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.max(1, Math.ceil(total / safeLimit)) },
  };
}

/** Computes comprehensive database-backed analytics across User, Product, AI, and Business pillars. */
export async function getComprehensiveAnalytics({
  preset = "30d",
  fromDate = "",
  toDate = "",
  compare = true,
  recordType = "users",
  page = 1,
  limit = 15,
} = {}) {
  const range = resolveAnalyticsDateRange({ preset, fromDate, toDate });
  const { start, end, prevStart, prevEnd } = range;
  const nonGuestMatch = { email: { $ne: GUEST_EXPLORER_EMAIL } };
  const activeInWindowQuery = {
    ...nonGuestMatch,
    $or: [
      { lastActiveAt: { $gte: start, $lte: end } },
      { lastLoginAt: { $gte: start, $lte: end } },
    ],
  };

  const [
    totalUsers,
    enabledUsers,
    totalSuspendedUsers,
    newRegistrations,
    activeUsersInPeriod,
    suspensionsInPeriod,
    cohortEligibleCount,
    cohortRetainedCount,
    usersByRoleAgg,
    resumesGenerated,
    portfoliosGenerated,
    resumeTemplatesAgg,
    portfolioTemplatesAgg,
    featureUsageAgg,
    aiStatsAgg,
    aiFeatureAgg,
    subscriptionStatusAgg,
    planDistributionAgg,
    freeUsersTotal,
    premiumUsersTotal,
    revenueAgg,
    failedPaymentsInPeriod,
    atsAgg,
    userSeries,
    resumeSeries,
    portfolioSeries,
    aiSeries,
    revenueSeries,
    recordsBlock,
  ] = await Promise.all([
    User.countDocuments(nonGuestMatch),
    User.countDocuments({ ...nonGuestMatch, isActive: true }),
    User.countDocuments({ ...nonGuestMatch, isActive: false }),
    User.countDocuments({ ...nonGuestMatch, createdAt: { $gte: start, $lte: end } }),
    User.countDocuments(activeInWindowQuery),
    User.countDocuments({ ...nonGuestMatch, suspendedAt: { $gte: start, $lte: end } }),
    User.countDocuments({ ...nonGuestMatch, createdAt: { $lt: start } }),
    User.countDocuments({
      ...nonGuestMatch,
      createdAt: { $lt: start },
      $or: [
        { lastActiveAt: { $gte: start, $lte: end } },
        { lastLoginAt: { $gte: start, $lte: end } },
      ],
    }),
    User.aggregate([{ $match: nonGuestMatch }, { $group: { _id: "$role", count: { $sum: 1 } } }]),
    Resume.countDocuments({ createdAt: { $gte: start, $lte: end }, "moderation.isRemoved": { $ne: true } }),
    Portfolio.countDocuments({ createdAt: { $gte: start, $lte: end }, "moderation.isRemoved": { $ne: true } }),
    Resume.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end }, "moderation.isRemoved": { $ne: true } } },
      { $group: { _id: "$template", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Portfolio.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end }, "moderation.isRemoved": { $ne: true } } },
      { $group: { _id: "$design.template", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    UsageTransaction.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: "$operation",
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
          cached: { $sum: { $cond: [{ $eq: ["$status", "cached"] }, 1, 0] } },
          failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
          blocked: { $sum: { $cond: [{ $eq: ["$status", "blocked"] }, 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
    AiRequestLog.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          success: { $sum: { $cond: [{ $eq: ["$status", "success"] }, 1, 0] } },
          failed: { $sum: { $cond: [{ $eq: ["$status", "error"] }, 1, 0] } },
          blocked: { $sum: { $cond: [{ $eq: ["$status", "blocked"] }, 1, 0] } },
          avgDurationMs: { $avg: "$durationMs" },
          requestsWithTokens: { $sum: { $cond: ["$tokensExposed", 1, 0] } },
          promptTokens: { $sum: { $ifNull: ["$promptTokens", 0] } },
          completionTokens: { $sum: { $ifNull: ["$completionTokens", 0] } },
          totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
        },
      },
    ]),
    AiRequestLog.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: "$feature",
          total: { $sum: 1 },
          success: { $sum: { $cond: [{ $eq: ["$status", "success"] }, 1, 0] } },
          failed: { $sum: { $cond: [{ $eq: ["$status", "error"] }, 1, 0] } },
          blocked: { $sum: { $cond: [{ $eq: ["$status", "blocked"] }, 1, 0] } },
          avgDurationMs: { $avg: "$durationMs" },
          totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
    UserSubscription.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    UserSubscription.aggregate([
      { $match: { status: { $in: ["active", "trialing"] } } },
      { $group: { _id: "$planSlug", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    User.countDocuments({ ...nonGuestMatch, planTier: "free" }),
    User.countDocuments({ ...nonGuestMatch, planTier: { $ne: "free" } }),
    PaymentTransaction.aggregate([
      { $match: { status: "succeeded", occurredAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: "$currency",
          amountCents: { $sum: "$amountCents" },
          count: { $sum: 1 },
        },
      },
    ]),
    PaymentTransaction.countDocuments({ status: "failed", occurredAt: { $gte: start, $lte: end } }),
    Optimization.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: null, avgScore: { $avg: "$result.atsScore" }, count: { $sum: 1 } } },
    ]),
    aggregateDailyBuckets(User, nonGuestMatch, "createdAt", start, end),
    aggregateDailyBuckets(Resume, { "moderation.isRemoved": { $ne: true } }, "createdAt", start, end),
    aggregateDailyBuckets(Portfolio, { "moderation.isRemoved": { $ne: true } }, "createdAt", start, end),
    aggregateDailyBuckets(AiRequestLog, {}, "createdAt", start, end),
    aggregateDailyBuckets(PaymentTransaction, { status: "succeeded" }, "occurredAt", start, end),
    fetchPaginatedRecords({ recordType, start, end, page, limit }),
  ]);

  let comparison = null;
  if (compare) {
    const [
      prevRegistrations,
      prevActiveUsers,
      prevSuspensions,
      prevResumes,
      prevPortfolios,
      prevAiRequests,
      prevAiFailed,
      prevRevenueAgg,
      prevUserSeries,
      prevResumeSeries,
      prevPortfolioSeries,
      prevAiSeries,
    ] = await Promise.all([
      User.countDocuments({ ...nonGuestMatch, createdAt: { $gte: prevStart, $lte: prevEnd } }),
      User.countDocuments({
        ...nonGuestMatch,
        $or: [
          { lastActiveAt: { $gte: prevStart, $lte: prevEnd } },
          { lastLoginAt: { $gte: prevStart, $lte: prevEnd } },
        ],
      }),
      User.countDocuments({ ...nonGuestMatch, suspendedAt: { $gte: prevStart, $lte: prevEnd } }),
      Resume.countDocuments({ createdAt: { $gte: prevStart, $lte: prevEnd }, "moderation.isRemoved": { $ne: true } }),
      Portfolio.countDocuments({ createdAt: { $gte: prevStart, $lte: prevEnd }, "moderation.isRemoved": { $ne: true } }),
      AiRequestLog.countDocuments({ createdAt: { $gte: prevStart, $lte: prevEnd } }),
      AiRequestLog.countDocuments({ status: "error", createdAt: { $gte: prevStart, $lte: prevEnd } }),
      PaymentTransaction.aggregate([
        { $match: { status: "succeeded", occurredAt: { $gte: prevStart, $lte: prevEnd } } },
        { $group: { _id: null, amountCents: { $sum: "$amountCents" } } },
      ]),
      aggregateDailyBuckets(User, nonGuestMatch, "createdAt", prevStart, prevEnd),
      aggregateDailyBuckets(Resume, { "moderation.isRemoved": { $ne: true } }, "createdAt", prevStart, prevEnd),
      aggregateDailyBuckets(Portfolio, { "moderation.isRemoved": { $ne: true } }, "createdAt", prevStart, prevEnd),
      aggregateDailyBuckets(AiRequestLog, {}, "createdAt", prevStart, prevEnd),
    ]);

    const currentRevenueCents = revenueAgg.reduce((acc, r) => acc + r.amountCents, 0);
    const prevRevenueCents = prevRevenueAgg[0]?.amountCents ?? 0;
    const curAi = aiStatsAgg[0]?.total ?? 0;
    const curAiErr = aiStatsAgg[0]?.failed ?? 0;

    comparison = {
      previousPeriod: { fromIso: range.prevFromIso, toIso: range.prevToIso },
      deltas: {
        newRegistrations: { previous: prevRegistrations, changePercent: calcDeltaPercent(newRegistrations, prevRegistrations) },
        activeUsersInPeriod: { previous: prevActiveUsers, changePercent: calcDeltaPercent(activeUsersInPeriod, prevActiveUsers) },
        suspensionsInPeriod: { previous: prevSuspensions, changePercent: calcDeltaPercent(suspensionsInPeriod, prevSuspensions) },
        resumesGenerated: { previous: prevResumes, changePercent: calcDeltaPercent(resumesGenerated, prevResumes) },
        portfoliosGenerated: { previous: prevPortfolios, changePercent: calcDeltaPercent(portfoliosGenerated, prevPortfolios) },
        aiTotalRequests: { previous: prevAiRequests, changePercent: calcDeltaPercent(curAi, prevAiRequests) },
        aiFailedRequests: { previous: prevAiFailed, changePercent: calcDeltaPercent(curAiErr, prevAiFailed) },
        revenueCents: { previous: prevRevenueCents, changePercent: calcDeltaPercent(currentRevenueCents, prevRevenueCents) },
      },
      series: {
        userRegistrations: prevUserSeries,
        resumesGenerated: prevResumeSeries,
        portfoliosGenerated: prevPortfolioSeries,
        aiRequests: prevAiSeries,
      },
    };
  }

  // Compute genuine generation success rate across generation operations
  const GENERATION_OPS = new Set([
    "resume_creation",
    "resume_upload_parse",
    "ai_resume_generation",
    "portfolio_generation",
  ]);
  let genSuccess = 0;
  let genFailed = 0;
  for (const row of featureUsageAgg) {
    if (GENERATION_OPS.has(row._id)) {
      genSuccess += row.completed + row.cached;
      genFailed += row.failed;
    }
  }
  const genTotalOutcomes = genSuccess + genFailed;
  const generationSuccessRatePercent =
    genTotalOutcomes > 0 ? Number(((genSuccess / genTotalOutcomes) * 100).toFixed(1)) : null;

  const aiRow = aiStatsAgg[0] || {};
  const aiTotal = aiRow.total ?? 0;
  const aiSuccess = aiRow.success ?? 0;
  const aiFailed = aiRow.failed ?? 0;
  const aiBlocked = aiRow.blocked ?? 0;
  const aiDenominator = aiSuccess + aiFailed;
  const aiErrorRatePercent = aiDenominator > 0 ? Number(((aiFailed / aiDenominator) * 100).toFixed(1)) : 0;

  const gateway = getPaymentGatewayStatus();
  const planDocs = await SubscriptionPlan.find({}).select("slug name tier").lean();
  const planMap = new Map(planDocs.map((p) => [p.slug, p]));
  const subStatusMap = new Map(subscriptionStatusAgg.map((s) => [s._id, s.count]));
  const totalPlansRatioBase = freeUsersTotal + premiumUsersTotal;

  const retentionRatePercent =
    cohortEligibleCount > 0 ? Number(((cohortRetainedCount / cohortEligibleCount) * 100).toFixed(1)) : null;

  return {
    period: {
      preset: range.preset,
      fromIso: range.fromIso,
      toIso: range.toIso,
      dayCount: range.dayCount,
    },
    userAnalytics: {
      totalUsers,
      enabledUsers,
      totalSuspendedUsers,
      newRegistrations,
      activeUsersInPeriod,
      suspensionsInPeriod,
      retention: {
        eligibleCohortCount: cohortEligibleCount,
        retainedCount: cohortRetainedCount,
        retentionRatePercent,
      },
      usersByRole: usersByRoleAgg.map((r) => ({ role: r._id, count: r.count })),
    },
    productAnalytics: {
      resumesGenerated,
      portfoliosGenerated,
      atsScansInPeriod: atsAgg[0]?.count ?? 0,
      averageAtsScore: atsAgg[0]?.avgScore ? Math.round(atsAgg[0].avgScore) : null,
      generationSuccessRate: {
        completedCount: genSuccess,
        failedCount: genFailed,
        successRatePercent: generationSuccessRatePercent,
      },
      mostPopularTemplates: {
        resume: resumeTemplatesAgg.map((t) => ({ slug: t._id || "unknown", count: t.count })),
        portfolio: portfolioTemplatesAgg.map((t) => ({ slug: t._id || "unknown", count: t.count })),
      },
      mostUsedFeatures: featureUsageAgg.map((f) => ({
        operation: f._id,
        total: f.total,
        completed: f.completed,
        cached: f.cached,
        failed: f.failed,
        blocked: f.blocked,
      })),
    },
    aiAnalytics: {
      totalGeminiRequests: aiTotal,
      successfulRequests: aiSuccess,
      failedRequests: aiFailed,
      blockedRequests: aiBlocked,
      errorRatePercent: aiErrorRatePercent,
      averageResponseMs: aiRow.avgDurationMs ? Math.round(aiRow.avgDurationMs) : 0,
      tokenUsage: {
        requestsWithTokens: aiRow.requestsWithTokens ?? 0,
        promptTokens: (aiRow.requestsWithTokens ?? 0) > 0 ? aiRow.promptTokens : null,
        completionTokens: (aiRow.requestsWithTokens ?? 0) > 0 ? aiRow.completionTokens : null,
        totalTokens: (aiRow.requestsWithTokens ?? 0) > 0 ? aiRow.totalTokens : null,
      },
      featureUsage: aiFeatureAgg.map((f) => ({
        feature: f._id,
        total: f.total,
        success: f.success,
        failed: f.failed,
        blocked: f.blocked,
        avgDurationMs: f.avgDurationMs ? Math.round(f.avgDurationMs) : 0,
        totalTokens: f.totalTokens > 0 ? f.totalTokens : null,
      })),
    },
    businessAnalytics: {
      gatewayConfigured: gateway.configured,
      gatewayLabel: gateway.label,
      subscriptionStats: {
        active: subStatusMap.get("active") ?? 0,
        trialing: subStatusMap.get("trialing") ?? 0,
        pastDue: subStatusMap.get("past_due") ?? 0,
        canceled: subStatusMap.get("canceled") ?? 0,
        expired: subStatusMap.get("expired") ?? 0,
        inactive: subStatusMap.get("inactive") ?? 0,
        byPlan: planDistributionAgg.map((p) => ({
          planSlug: p._id,
          planName: planMap.get(p._id)?.name || p._id,
          tier: planMap.get(p._id)?.tier || "free",
          subscribers: p.count,
        })),
      },
      freeVsPremiumUsers: {
        freeUsers: freeUsersTotal,
        premiumUsers: premiumUsersTotal,
        freePercent: totalPlansRatioBase > 0 ? Number(((freeUsersTotal / totalPlansRatioBase) * 100).toFixed(1)) : 100,
        premiumPercent:
          totalPlansRatioBase > 0 ? Number(((premiumUsersTotal / totalPlansRatioBase) * 100).toFixed(1)) : 0,
      },
      revenue: {
        hasRealPayments: revenueAgg.length > 0,
        byCurrency: revenueAgg.map((r) => ({
          currency: r._id || "USD",
          amountCents: r.amountCents,
          transactionCount: r.count,
        })),
        failedPaymentsInPeriod,
      },
    },
    charts: {
      userRegistrations: userSeries,
      resumesGenerated: resumeSeries,
      portfoliosGenerated: portfolioSeries,
      aiRequests: aiSeries,
      revenueEvents: revenueSeries,
    },
    comparison,
    records: recordsBlock.items,
    recordsType: recordsBlock.recordType,
    recordsPagination: recordsBlock.pagination,
  };
}

function escapeCsvCell(value) {
  let str = value === null || value === undefined ? "" : String(value);
  // Protect spreadsheets against formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(headers, rows) {
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}

/** Generates downloadable CSV or JSON analytics report strictly from database metrics. */
export async function generateAnalyticsExport({
  actor,
  preset = "30d",
  fromDate = "",
  toDate = "",
  section = "summary",
  format = "csv",
  req,
}) {
  const data = await getComprehensiveAnalytics({
    preset,
    fromDate,
    toDate,
    compare: true,
    recordType:
      section === "users" ||
      section === "generations" ||
      section === "ai_requests" ||
      section === "subscriptions" ||
      section === "transactions"
        ? section
        : "users",
    page: 1,
    limit: 500,
  });

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.analytics.exported",
    targetType: "analytics_report",
    targetId: section,
    summary: `Exported ${format.toUpperCase()} analytics report (${section}, ${data.period.preset})`,
    metadata: { preset: data.period.preset, section, format },
  });

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    return {
      filename: `resumebuddy-analytics-${section}-${stamp}.json`,
      contentType: "application/json; charset=utf-8",
      body: JSON.stringify(data, null, 2),
    };
  }

  let csv = "";
  if (section === "templates") {
    const rows = [
      ...data.productAnalytics.mostPopularTemplates.resume.map((t) => ["resume", t.slug, t.count]),
      ...data.productAnalytics.mostPopularTemplates.portfolio.map((t) => ["portfolio", t.slug, t.count]),
    ];
    csv = toCsv(["Template Type", "Template Slug", "Count"], rows);
  } else if (section === "features") {
    const rows = data.productAnalytics.mostUsedFeatures.map((f) => [
      f.operation,
      f.total,
      f.completed,
      f.cached,
      f.failed,
      f.blocked,
    ]);
    csv = toCsv(["Feature Operation", "Total", "Completed", "Cached", "Failed", "Blocked"], rows);
  } else if (
    section === "users" ||
    section === "generations" ||
    section === "ai_requests" ||
    section === "subscriptions" ||
    section === "transactions"
  ) {
    const rows = data.records.map((r) => [
      r.id,
      r.primary,
      r.secondary,
      r.status,
      r.meta,
      r.createdAt ? new Date(r.createdAt).toISOString() : "",
    ]);
    csv = toCsv(["Record ID", "Primary", "User / Secondary", "Status", "Details", "Timestamp (UTC)"], rows);
  } else {
    const rows = [
      ["Period", `${data.period.fromIso} to ${data.period.toIso}`, `${data.period.dayCount} days`],
      ["User Analytics", "Total Users", data.userAnalytics.totalUsers],
      ["User Analytics", "New Registrations (Period)", data.userAnalytics.newRegistrations],
      ["User Analytics", "Active Users (Period)", data.userAnalytics.activeUsersInPeriod],
      ["User Analytics", "Retention Rate (%)", data.userAnalytics.retention.retentionRatePercent ?? "N/A (no prior cohort)"],
      ["User Analytics", "Suspensions (Total / Period)", `${data.userAnalytics.totalSuspendedUsers} / ${data.userAnalytics.suspensionsInPeriod}`],
      ["Product Analytics", "Resumes Generated (Period)", data.productAnalytics.resumesGenerated],
      ["Product Analytics", "Portfolios Generated (Period)", data.productAnalytics.portfoliosGenerated],
      [
        "Product Analytics",
        "Generation Success Rate (%)",
        data.productAnalytics.generationSuccessRate.successRatePercent ?? "N/A",
      ],
      ["AI Analytics", "Total Gemini Requests (Period)", data.aiAnalytics.totalGeminiRequests],
      ["AI Analytics", "Successful Requests", data.aiAnalytics.successfulRequests],
      ["AI Analytics", "Failed Requests", data.aiAnalytics.failedRequests],
      ["AI Analytics", "Blocked Requests", data.aiAnalytics.blockedRequests],
      ["AI Analytics", "Token Usage", data.aiAnalytics.tokenUsage.totalTokens ?? "Not exposed"],
      ["Business Analytics", "Free Users", data.businessAnalytics.freeVsPremiumUsers.freeUsers],
      ["Business Analytics", "Premium Users", data.businessAnalytics.freeVsPremiumUsers.premiumUsers],
      ["Business Analytics", "Failed Payments (Period)", data.businessAnalytics.revenue.failedPaymentsInPeriod],
      [
        "Business Analytics",
        "Real Revenue (Period)",
        data.businessAnalytics.revenue.hasRealPayments
          ? data.businessAnalytics.revenue.byCurrency
              .map((c) => `${c.currency} ${(c.amountCents / 100).toFixed(2)}`)
              .join("; ")
          : "No live payment transactions",
      ],
    ];
    csv = toCsv(["Category", "Metric", "Value"], rows);
  }

  return {
    filename: `resumebuddy-analytics-${section}-${stamp}.csv`,
    contentType: "text/csv; charset=utf-8",
    body: csv,
  };
}
