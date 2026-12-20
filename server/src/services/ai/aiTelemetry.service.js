import { AsyncLocalStorage } from "node:async_hooks";

import mongoose from "mongoose";

import { env } from "../../config/env.js";
import { AiControlConfig } from "../../models/AiControlConfig.js";
import { AiRequestLog } from "../../models/AiRequestLog.js";
import User from "../../models/User.js";
import { ApiError } from "../../utils/ApiError.js";
import { getEffectiveUserEntitlements } from "../subscription.service.js";

const aiContextStorage = new AsyncLocalStorage();

let configCache = null;
let configCacheExpiresAt = 0;
const CONFIG_TTL_MS = 5_000;

export function runWithAiUserContext(userId, fn) {
  return aiContextStorage.run({ userId: userId ? String(userId) : null }, fn);
}

export function getCurrentAiUserId() {
  return aiContextStorage.getStore()?.userId || null;
}

export function invalidateAiConfigCache() {
  configCache = null;
  configCacheExpiresAt = 0;
}

/** Loads singleton AI configuration & quotas from MongoDB (with safe env fallback if DB unavailable). */
export async function getAiControlConfig() {
  if (mongoose.connection.readyState !== 1) {
    return {
      key: "global",
      activeModel: env.GEMINI_MODEL || "gemini-2.5-flash",
      enabledFeatures: {
        resume_generation: true,
        jd_tailoring: true,
        content_improvement: true,
        portfolio_generation: true,
        ai_suggestions: true,
        readme_generation: true,
      },
      globalDailyLimit: null,
      globalMonthlyLimit: null,
      defaultUserDailyLimit: null,
      defaultUserMonthlyLimit: null,
      perUserRateLimitPerMin: 20,
    };
  }

  const now = Date.now();
  if (configCache && now < configCacheExpiresAt) {
    return configCache;
  }

  const doc = await AiControlConfig.findOneAndUpdate(
    { key: "global" },
    { $setOnInsert: { key: "global", activeModel: env.GEMINI_MODEL || "gemini-2.5-flash" } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  ).lean();

  configCache = doc;
  configCacheExpiresAt = now + CONFIG_TTL_MS;
  return doc;
}

/** Privacy-safe AI telemetry logger — stores ONLY metadata, latency, and real provider token counts. */
export async function logAiRequest({
  userId = null,
  feature,
  model,
  status,
  errorCategory = "",
  httpStatus = null,
  durationMs = 0,
  usageMetadata = null,
}) {
  if (mongoose.connection.readyState !== 1) return null;

  const hasPromptTokens = typeof usageMetadata?.promptTokenCount === "number";
  const hasCompletionTokens = typeof usageMetadata?.candidatesTokenCount === "number";
  const hasTotalTokens = typeof usageMetadata?.totalTokenCount === "number";
  const tokensExposed = hasPromptTokens || hasCompletionTokens || hasTotalTokens;

  try {
    return await AiRequestLog.create({
      user: userId && mongoose.isValidObjectId(userId) ? userId : null,
      feature,
      model: String(model || env.GEMINI_MODEL || "gemini-2.5-flash"),
      status,
      errorCategory: String(errorCategory || ""),
      httpStatus: typeof httpStatus === "number" ? httpStatus : null,
      durationMs: Math.max(0, Math.round(Number(durationMs) || 0)),
      promptTokens: hasPromptTokens ? usageMetadata.promptTokenCount : null,
      completionTokens: hasCompletionTokens ? usageMetadata.candidatesTokenCount : null,
      totalTokens: hasTotalTokens ? usageMetadata.totalTokenCount : null,
      tokensExposed,
    });
  } catch {
    return null;
  }
}

/** Enforces admin feature switches, global daily/monthly quotas, per-user limits, and per-minute rate limits. */
export async function assertAiAccessAllowed({ userId = null, feature, model }) {
  const cfg = await getAiControlConfig();
  const effectiveModel = model || cfg.activeModel || env.GEMINI_MODEL;

  // 1. Admin feature toggle check (applies even if quota limits are disabled)
  if (feature && feature !== "health_ping" && cfg.enabledFeatures?.[feature] === false) {
    void logAiRequest({
      userId,
      feature,
      model: effectiveModel,
      status: "blocked",
      errorCategory: "FEATURE_DISABLED",
      httpStatus: 403,
      durationMs: 0,
    });
    throw ApiError.forbidden(`AI feature "${feature.replace(/_/g, " ")}" is currently disabled by administrator policy.`);
  }

  if (mongoose.connection.readyState !== 1 || feature === "health_ping") {
    return cfg;
  }

  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const oneMinuteAgo = new Date(now.getTime() - 60_000);

  // 2. Global daily/monthly usage enforcement
  if (typeof cfg.globalDailyLimit === "number" && cfg.globalDailyLimit >= 0) {
    const globalDayCount = await AiRequestLog.countDocuments({
      status: "success",
      createdAt: { $gte: startOfDay },
    });
    if (globalDayCount >= cfg.globalDailyLimit) {
      void logAiRequest({
        userId,
        feature,
        model: effectiveModel,
        status: "blocked",
        errorCategory: "QUOTA_EXCEEDED",
        httpStatus: 429,
        durationMs: 0,
      });
      throw ApiError.tooManyRequests("Platform daily AI quota reached. Please try again tomorrow.");
    }
  }

  if (typeof cfg.globalMonthlyLimit === "number" && cfg.globalMonthlyLimit >= 0) {
    const globalMonthCount = await AiRequestLog.countDocuments({
      status: "success",
      createdAt: { $gte: startOfMonth },
    });
    if (globalMonthCount >= cfg.globalMonthlyLimit) {
      void logAiRequest({
        userId,
        feature,
        model: effectiveModel,
        status: "blocked",
        errorCategory: "QUOTA_EXCEEDED",
        httpStatus: 429,
        durationMs: 0,
      });
      throw ApiError.tooManyRequests("Platform monthly AI quota reached.");
    }
  }

  // 3. Per-user AI limits, blocks, and dynamic rate limit
  if (userId && mongoose.isValidObjectId(userId)) {
    const userDoc = await User.findById(userId).select("aiLimits").lean();
    if (userDoc?.aiLimits?.isAiBlocked) {
      void logAiRequest({
        userId,
        feature,
        model: effectiveModel,
        status: "blocked",
        errorCategory: "QUOTA_EXCEEDED",
        httpStatus: 403,
        durationMs: 0,
      });
      throw ApiError.forbidden("AI access has been restricted for your account by an administrator.");
    }

    if (typeof cfg.perUserRateLimitPerMin === "number" && cfg.perUserRateLimitPerMin > 0) {
      const recentMinCount = await AiRequestLog.countDocuments({
        user: userId,
        status: { $in: ["success", "error"] },
        createdAt: { $gte: oneMinuteAgo },
      });
      if (recentMinCount >= cfg.perUserRateLimitPerMin) {
        void logAiRequest({
          userId,
          feature,
          model: effectiveModel,
          status: "blocked",
          errorCategory: "AI_RATE_LIMIT",
          httpStatus: 429,
          durationMs: 0,
        });
        throw ApiError.tooManyRequests("Too many AI requests per minute. Please slow down and try again shortly.");
      }
    }

    let effectiveDaily =
      typeof userDoc?.aiLimits?.dailyLimit === "number" ? userDoc.aiLimits.dailyLimit : null;
    let effectiveMonthly =
      typeof userDoc?.aiLimits?.monthlyLimit === "number" ? userDoc.aiLimits.monthlyLimit : null;

    if (effectiveDaily === null || effectiveMonthly === null) {
      const { plan } = await getEffectiveUserEntitlements(userId);
      if (effectiveDaily === null && typeof plan?.limits?.aiDailyLimit === "number") {
        effectiveDaily = plan.limits.aiDailyLimit;
      }
      if (effectiveMonthly === null && typeof plan?.limits?.aiMonthlyLimit === "number") {
        effectiveMonthly = plan.limits.aiMonthlyLimit;
      }
    }

    if (effectiveDaily === null) {
      effectiveDaily = cfg.defaultUserDailyLimit;
    }
    if (effectiveMonthly === null) {
      effectiveMonthly = cfg.defaultUserMonthlyLimit;
    }

    if (typeof effectiveDaily === "number" && effectiveDaily >= 0) {
      const userDayCount = await AiRequestLog.countDocuments({
        user: userId,
        status: "success",
        createdAt: { $gte: startOfDay },
      });
      if (userDayCount >= effectiveDaily) {
        void logAiRequest({
          userId,
          feature,
          model: effectiveModel,
          status: "blocked",
          errorCategory: "QUOTA_EXCEEDED",
          httpStatus: 429,
          durationMs: 0,
        });
        throw ApiError.tooManyRequests(`Daily AI request limit (${effectiveDaily}) reached for your account.`);
      }
    }

    if (typeof effectiveMonthly === "number" && effectiveMonthly >= 0) {
      const userMonthCount = await AiRequestLog.countDocuments({
        user: userId,
        status: "success",
        createdAt: { $gte: startOfMonth },
      });
      if (userMonthCount >= effectiveMonthly) {
        void logAiRequest({
          userId,
          feature,
          model: effectiveModel,
          status: "blocked",
          errorCategory: "QUOTA_EXCEEDED",
          httpStatus: 429,
          durationMs: 0,
        });
        throw ApiError.tooManyRequests(`Monthly AI request limit (${effectiveMonthly}) reached for your account.`);
      }
    }
  }

  return cfg;
}
