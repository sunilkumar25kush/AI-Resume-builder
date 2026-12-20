import mongoose from "mongoose";

import { env } from "../../config/env.js";
import { AiControlConfig, SUPPORTED_GEMINI_MODELS } from "../../models/AiControlConfig.js";
import { AI_FEATURE_KEYS, AI_REQUEST_STATUSES, AiRequestLog } from "../../models/AiRequestLog.js";
import User from "../../models/User.js";
import { ApiError } from "../../utils/ApiError.js";
import { recordAuditLog } from "../auditLog.service.js";
import { getAiControlConfig, invalidateAiConfigCache } from "./aiTelemetry.service.js";
import { geminiService } from "./gemini.service.js";

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildDateRange(fromDate, toDate) {
  if (!fromDate && !toDate) return null;
  const range = {};
  if (fromDate) {
    const f = new Date(fromDate);
    if (!Number.isNaN(f.getTime())) range.$gte = f;
  }
  if (toDate) {
    const t = new Date(toDate);
    if (!Number.isNaN(t.getTime())) {
      t.setUTCHours(23, 59, 59, 999);
      range.$lte = t;
    }
  }
  return Object.keys(range).length ? range : null;
}

/** Never expose full GEMINI_API_KEY — return only configured flag and masked tail (never plaintext). */
function getSafeKeyInfo() {
  const raw = String(env.GEMINI_API_KEY || "").trim();
  if (!raw) {
    return { configured: false, masked: "" };
  }
  const tail = raw.length > 4 ? raw.slice(-4) : "****";
  return { configured: true, masked: `••••${tail}` };
}

/** Comprehensive AI telemetry dashboard metrics, filtered request history, and control config. */
export async function getAdminAiMonitoringData({
  feature = "all",
  status = "all",
  errorCategory = "all",
  search = "",
  fromDate = "",
  toDate = "",
  page = 1,
  limit = 20,
} = {}) {
  const config = await getAiControlConfig();
  const safeKey = getSafeKeyInfo();

  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const fourteenDaysAgo = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
  fourteenDaysAgo.setUTCHours(0, 0, 0, 0);

  const historyQuery = {};
  if (feature !== "all" && AI_FEATURE_KEYS.includes(feature)) {
    historyQuery.feature = feature;
  }
  if (status !== "all" && AI_REQUEST_STATUSES.includes(status)) {
    historyQuery.status = status;
  }
  if (errorCategory !== "all") {
    historyQuery.errorCategory = errorCategory;
  }
  const dateRange = buildDateRange(fromDate, toDate);
  if (dateRange) {
    historyQuery.createdAt = dateRange;
  }
  if (search.trim()) {
    const trimmed = search.trim();
    const regex = new RegExp(escapeRegex(trimmed), "i");
    const userOr = [{ name: regex }, { email: regex }];
    if (mongoose.isValidObjectId(trimmed)) {
      userOr.push({ _id: new mongoose.Types.ObjectId(trimmed) });
    }
    const matchedUsers = await User.find({ $or: userOr }).select("_id").limit(100).lean();
    const userIds = matchedUsers.map((u) => u._id);
    const orClauses = [{ model: regex }, { errorCategory: regex }, { feature: regex }];
    if (userIds.length > 0) orClauses.push({ user: { $in: userIds } });
    historyQuery.$or = orClauses;
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [
    statusStats,
    dailyCount,
    monthlyCount,
    latencyTokenAgg,
    featureAgg,
    errorAgg,
    seriesAgg,
    historyRows,
    historyTotal,
    userOverrides,
  ] = await Promise.all([
    AiRequestLog.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    AiRequestLog.countDocuments({ createdAt: { $gte: startOfDay } }),
    AiRequestLog.countDocuments({ createdAt: { $gte: startOfMonth } }),
    AiRequestLog.aggregate([
      {
        $group: {
          _id: null,
          avgDurationMs: { $avg: "$durationMs" },
          requestsWithTokens: { $sum: { $cond: ["$tokensExposed", 1, 0] } },
          promptTokens: { $sum: { $ifNull: ["$promptTokens", 0] } },
          completionTokens: { $sum: { $ifNull: ["$completionTokens", 0] } },
          totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
        },
      },
    ]),
    AiRequestLog.aggregate([
      {
        $group: {
          _id: "$feature",
          total: { $sum: 1 },
          success: { $sum: { $cond: [{ $eq: ["$status", "success"] }, 1, 0] } },
          error: { $sum: { $cond: [{ $eq: ["$status", "error"] }, 1, 0] } },
          blocked: { $sum: { $cond: [{ $eq: ["$status", "blocked"] }, 1, 0] } },
          avgDurationMs: { $avg: "$durationMs" },
          totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
    AiRequestLog.aggregate([
      { $match: { status: { $in: ["error", "blocked"] }, errorCategory: { $ne: "" } } },
      { $group: { _id: "$errorCategory", count: { $sum: 1 }, lastOccurredAt: { $max: "$createdAt" } } },
      { $sort: { count: -1 } },
    ]),
    AiRequestLog.aggregate([
      { $match: { createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          total: { $sum: 1 },
          success: { $sum: { $cond: [{ $eq: ["$status", "success"] }, 1, 0] } },
          error: { $sum: { $cond: [{ $ne: ["$status", "success"] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    AiRequestLog.find(historyQuery)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("user", "name email role")
      .lean(),
    AiRequestLog.countDocuments(historyQuery),
    User.find({
      $or: [
        { "aiLimits.dailyLimit": { $ne: null } },
        { "aiLimits.monthlyLimit": { $ne: null } },
        { "aiLimits.isAiBlocked": true },
      ],
    })
      .select("name email role aiLimits")
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean(),
  ]);

  const statusMap = new Map(statusStats.map((s) => [s._id, s.count]));
  const successfulRequests = statusMap.get("success") ?? 0;
  const failedRequests = statusMap.get("error") ?? 0;
  const blockedRequests = statusMap.get("blocked") ?? 0;
  const totalRequests = successfulRequests + failedRequests + blockedRequests;
  const errorRatePercent =
    successfulRequests + failedRequests > 0
      ? Number(((failedRequests / (successfulRequests + failedRequests)) * 100).toFixed(1))
      : 0;

  const ltRow = latencyTokenAgg[0] || {};
  const seriesMap = new Map(seriesAgg.map((r) => [r._id, r]));
  const dailySeries = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(fourteenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const row = seriesMap.get(key);
    dailySeries.push({
      date: key,
      total: row?.total ?? 0,
      success: row?.success ?? 0,
      error: row?.error ?? 0,
    });
  }

  return {
    provider: {
      configured: safeKey.configured,
      maskedKey: safeKey.masked,
      activeModel: config.activeModel || env.GEMINI_MODEL,
      supportedModels: [...SUPPORTED_GEMINI_MODELS],
    },
    overview: {
      totalRequests,
      successfulRequests,
      failedRequests,
      blockedRequests,
      dailyRequests: dailyCount,
      monthlyRequests: monthlyCount,
      averageDurationMs: ltRow.avgDurationMs ? Math.round(ltRow.avgDurationMs) : 0,
      errorRatePercent,
      tokenUsage: {
        requestsWithTokens: ltRow.requestsWithTokens ?? 0,
        promptTokens: ltRow.requestsWithTokens > 0 ? ltRow.promptTokens : null,
        completionTokens: ltRow.requestsWithTokens > 0 ? ltRow.completionTokens : null,
        totalTokens: ltRow.requestsWithTokens > 0 ? ltRow.totalTokens : null,
      },
    },
    featureBreakdown: featureAgg.map((f) => ({
      feature: f._id,
      total: f.total,
      success: f.success,
      error: f.error,
      blocked: f.blocked,
      avgDurationMs: f.avgDurationMs ? Math.round(f.avgDurationMs) : 0,
      totalTokens: f.totalTokens || null,
    })),
    errorBreakdown: errorAgg.map((e) => ({
      errorCategory: e._id,
      count: e.count,
      lastOccurredAt: e.lastOccurredAt,
    })),
    dailySeries,
    config: {
      activeModel: config.activeModel || env.GEMINI_MODEL,
      enabledFeatures: config.enabledFeatures || {
        resume_generation: true,
        jd_tailoring: true,
        content_improvement: true,
        portfolio_generation: true,
        ai_suggestions: true,
        readme_generation: true,
      },
      globalDailyLimit: config.globalDailyLimit ?? null,
      globalMonthlyLimit: config.globalMonthlyLimit ?? null,
      defaultUserDailyLimit: config.defaultUserDailyLimit ?? null,
      defaultUserMonthlyLimit: config.defaultUserMonthlyLimit ?? null,
      perUserRateLimitPerMin: config.perUserRateLimitPerMin ?? 20,
      updatedAt: config.updatedAt || null,
    },
    history: historyRows.map((h) => ({
      id: String(h._id),
      user: h.user
        ? { id: String(h.user._id), name: (h.user.name || h.user.email || "User").trim(), email: h.user.email || "" }
        : null,
      feature: h.feature,
      model: h.model,
      status: h.status,
      errorCategory: h.errorCategory || "",
      httpStatus: h.httpStatus ?? null,
      durationMs: h.durationMs ?? 0,
      promptTokens: h.tokensExposed ? h.promptTokens : null,
      completionTokens: h.tokensExposed ? h.completionTokens : null,
      totalTokens: h.tokensExposed ? h.totalTokens : null,
      tokensExposed: Boolean(h.tokensExposed),
      createdAt: h.createdAt,
    })),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: historyTotal,
      totalPages: Math.max(1, Math.ceil(historyTotal / safeLimit)),
    },
    userOverrides: userOverrides.map((u) => ({
      id: String(u._id),
      name: (u.name || u.email || "User").trim(),
      email: u.email || "",
      role: u.role,
      aiLimits: {
        dailyLimit: u.aiLimits?.dailyLimit ?? null,
        monthlyLimit: u.aiLimits?.monthlyLimit ?? null,
        isAiBlocked: Boolean(u.aiLimits?.isAiBlocked),
        note: u.aiLimits?.note || "",
      },
    })),
  };
}

/** Updates global AI controls: model selection, feature toggles, quotas, and per-minute rate limit. */
export async function updateAdminAiConfig({ actor, data, req }) {
  const existing = await getAiControlConfig();
  const nextFeatures = {
    ...(existing.enabledFeatures || {}),
    ...(data.enabledFeatures || {}),
  };

  const setFields = {
    enabledFeatures: nextFeatures,
    updatedBy: actor._id,
  };
  if (data.activeModel !== undefined) setFields.activeModel = data.activeModel;
  if (data.globalDailyLimit !== undefined) setFields.globalDailyLimit = data.globalDailyLimit;
  if (data.globalMonthlyLimit !== undefined) setFields.globalMonthlyLimit = data.globalMonthlyLimit;
  if (data.defaultUserDailyLimit !== undefined) setFields.defaultUserDailyLimit = data.defaultUserDailyLimit;
  if (data.defaultUserMonthlyLimit !== undefined) setFields.defaultUserMonthlyLimit = data.defaultUserMonthlyLimit;
  if (data.perUserRateLimitPerMin !== undefined) setFields.perUserRateLimitPerMin = data.perUserRateLimitPerMin;

  const updated = await AiControlConfig.findOneAndUpdate(
    { key: "global" },
    { $set: setFields },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true },
  ).lean();

  invalidateAiConfigCache();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.ai.config_updated",
    targetType: "ai_config",
    targetId: "global",
    summary: `Updated Gemini model (${updated.activeModel}) & AI quotas/feature controls`,
    metadata: {
      activeModel: updated.activeModel,
      globalDailyLimit: updated.globalDailyLimit,
      globalMonthlyLimit: updated.globalMonthlyLimit,
      defaultUserDailyLimit: updated.defaultUserDailyLimit,
      defaultUserMonthlyLimit: updated.defaultUserMonthlyLimit,
      perUserRateLimitPerMin: updated.perUserRateLimitPerMin,
      enabledFeatures: updated.enabledFeatures,
    },
  });

  return updated;
}

/** Updates per-user daily/monthly AI usage caps and AI access block status. */
export async function updateAdminUserAiLimits({ actor, targetUserId, data, req }) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw ApiError.badRequest("Invalid user ID format");
  }
  const user = await User.findById(targetUserId);
  if (!user) {
    throw ApiError.notFound("Target user not found");
  }

  const nextLimits = {
    dailyLimit: data.dailyLimit !== undefined ? data.dailyLimit : (user.aiLimits?.dailyLimit ?? null),
    monthlyLimit: data.monthlyLimit !== undefined ? data.monthlyLimit : (user.aiLimits?.monthlyLimit ?? null),
    isAiBlocked: data.isAiBlocked !== undefined ? data.isAiBlocked : Boolean(user.aiLimits?.isAiBlocked),
    note: data.note !== undefined ? data.note : (user.aiLimits?.note || ""),
  };

  user.aiLimits = nextLimits;
  await user.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.ai.user_limits_updated",
    targetType: "user",
    targetId: user._id,
    summary: `Updated AI limits for ${user.email} (daily: ${nextLimits.dailyLimit ?? "default"}, monthly: ${nextLimits.monthlyLimit ?? "default"}, blocked: ${nextLimits.isAiBlocked})`,
    metadata: nextLimits,
  });

  return {
    id: String(user._id),
    name: (user.name || user.email || "User").trim(),
    email: user.email,
    aiLimits: nextLimits,
  };
}

/** Runs a real server-side Gemini diagnostic ping using stored backend credentials only. */
export async function runAdminAiHealthPing() {
  return geminiService.ping({ bypassQuotas: true });
}
