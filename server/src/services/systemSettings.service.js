import fs from "node:fs";
import path from "node:path";

import mongoose from "mongoose";

import { env } from "../config/env.js";
import {
  ADMIN_LOCKOUT,
  BILLING_CONFIGURED,
  RATE_LIMITS,
  REQUIRE_AUTH,
  ROLE_PERMISSIONS,
  ROLES,
} from "../constants/index.js";
import { AVATAR_MIME, validateMagicBytes } from "../middlewares/upload.js";
import { AiControlConfig, SUPPORTED_GEMINI_MODELS } from "../models/AiControlConfig.js";
import { SystemSettings } from "../models/SystemSettings.js";
import { Template } from "../models/Template.js";
import { ApiError } from "../utils/ApiError.js";
import { getEmailIntegrationStatus } from "./adminSupport.service.js";
import { invalidateAiConfigCache, getAiControlConfig } from "./ai/aiTelemetry.service.js";
import { geminiService } from "./ai/gemini.service.js";
import { recordAuditLog } from "./auditLog.service.js";
import { isCloudinaryConfigured } from "./cloudinary.service.js";
import { ensureTemplatesSeeded, setDefaultAdminTemplate } from "./template.service.js";

let settingsCache = null;
let settingsCacheExpiresAt = 0;
const SETTINGS_CACHE_TTL_MS = 15_000;

export function invalidateSystemSettingsCache() {
  settingsCache = null;
  settingsCacheExpiresAt = 0;
}

function normalizeSettingsDoc(doc) {
  return {
    branding: {
      appName: doc?.branding?.appName || "ResumeBuddy",
      appTagline:
        doc?.branding?.appTagline || "AI Resume Builder, ATS Checker & Developer Portfolio Generator",
      logoUrl: doc?.branding?.logoUrl || "",
      faviconUrl: doc?.branding?.faviconUrl || "",
    },
    maintenanceMode: Boolean(doc?.maintenanceMode),
    maintenanceMessage:
      doc?.maintenanceMessage ||
      "Scheduled maintenance is currently in progress. Please check back shortly.",
    registrationEnabled: doc?.registrationEnabled !== false,
    allowGoogleSignUp: doc?.allowGoogleSignUp !== false,
    featureFlags: {
      aiResumeBuilder: doc?.featureFlags?.aiResumeBuilder !== false,
      atsChecker: doc?.featureFlags?.atsChecker !== false,
      aiOptimization: doc?.featureFlags?.aiOptimization !== false,
      portfolioBuilder: doc?.featureFlags?.portfolioBuilder !== false,
      githubReadmeGenerator: doc?.featureFlags?.githubReadmeGenerator !== false,
      publicBlog: doc?.featureFlags?.publicBlog !== false,
    },
    updatedAt: doc?.updatedAt || null,
  };
}

/** Returns cached global SystemSettings document (auto-initializing default row on first access). */
export async function getEffectiveSystemSettings() {
  if (settingsCache && Date.now() < settingsCacheExpiresAt) {
    return settingsCache;
  }
  if (mongoose.connection.readyState !== 1) {
    return normalizeSettingsDoc(null);
  }
  let doc = await SystemSettings.findOne({ key: "global" }).lean();
  if (!doc) {
    try {
      doc = (await SystemSettings.create({ key: "global" })).toObject();
    } catch {
      doc = await SystemSettings.findOne({ key: "global" }).lean();
    }
  }
  const normalized = normalizeSettingsDoc(doc);
  settingsCache = normalized;
  settingsCacheExpiresAt = Date.now() + SETTINGS_CACHE_TTL_MS;
  return normalized;
}

function getSafeGeminiStatus(aiConfig) {
  const rawKey = String(env.GEMINI_API_KEY || "").trim();
  const maskedKey = rawKey.length > 8 ? `${rawKey.slice(0, 4)}••••${rawKey.slice(-4)}` : rawKey ? "••••" : "";
  return {
    configured: geminiService.isConfigured(),
    activeModel: aiConfig?.activeModel || env.GEMINI_MODEL,
    maskedKey,
  };
}

function getSafeStorageStatus() {
  const cloudinaryActive = isCloudinaryConfigured();
  return {
    configured: cloudinaryActive,
    provider: cloudinaryActive ? "Cloudinary + Local Disk Fallback" : "Local Disk Storage (uploads/)",
    cloudName: cloudinaryActive ? env.CLOUDINARY_CLOUD_NAME || "Configured via URL" : "",
  };
}

/** Safe public runtime config read by SPA startup & registration screens (no secrets). */
export async function getPublicSystemSettings() {
  if (mongoose.connection.readyState !== 1) {
    const fallback = normalizeSettingsDoc(null);
    return {
      branding: fallback.branding,
      maintenanceMode: fallback.maintenanceMode,
      maintenanceMessage: fallback.maintenanceMessage,
      registrationEnabled: fallback.registrationEnabled,
      allowGoogleSignUp: fallback.allowGoogleSignUp,
      featureFlags: fallback.featureFlags,
      defaultResumeTemplateSlug: "classic-rose-serif",
      defaultPortfolioTemplateSlug: "creative",
    };
  }

  const [settings] = await Promise.all([getEffectiveSystemSettings(), ensureTemplatesSeeded()]);
  const [defaultResume, defaultPortfolio] = await Promise.all([
    Template.findOne({ type: "resume", isDefault: true }).select("slug name").lean(),
    Template.findOne({ type: "portfolio", isDefault: true }).select("slug name").lean(),
  ]);

  return {
    branding: settings.branding,
    maintenanceMode: settings.maintenanceMode,
    maintenanceMessage: settings.maintenanceMessage,
    registrationEnabled: settings.registrationEnabled,
    allowGoogleSignUp: settings.allowGoogleSignUp,
    featureFlags: settings.featureFlags,
    defaultResumeTemplateSlug: defaultResume?.slug || "classic-rose-serif",
    defaultPortfolioTemplateSlug: defaultPortfolio?.slug || "creative",
  };
}

/** Full admin System Settings snapshot (Super Admin only for edits; read-only secrets stripped). */
export async function getAdminSystemSettings() {
  await ensureTemplatesSeeded();
  const [settings, aiConfig, resumeTemplates, portfolioTemplates] = await Promise.all([
    getEffectiveSystemSettings(),
    getAiControlConfig(),
    Template.find({ type: "resume", isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .select("_id slug name tier isDefault category")
      .lean(),
    Template.find({ type: "portfolio", isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .select("_id slug name tier isDefault category")
      .lean(),
  ]);

  const defaultResume = resumeTemplates.find((t) => t.isDefault) || resumeTemplates[0] || null;
  const defaultPortfolio = portfolioTemplates.find((t) => t.isDefault) || portfolioTemplates[0] || null;

  return {
    settings,
    templates: {
      defaultResumeTemplateSlug: defaultResume?.slug || "",
      defaultPortfolioTemplateSlug: defaultPortfolio?.slug || "",
      resumeTemplates: resumeTemplates.map((t) => ({
        id: String(t._id),
        slug: t.slug,
        name: t.name,
        tier: t.tier,
        category: t.category,
        isDefault: Boolean(t.isDefault),
      })),
      portfolioTemplates: portfolioTemplates.map((t) => ({
        id: String(t._id),
        slug: t.slug,
        name: t.name,
        tier: t.tier,
        category: t.category,
        isDefault: Boolean(t.isDefault),
      })),
    },
    aiLimits: {
      activeModel: aiConfig?.activeModel || env.GEMINI_MODEL,
      supportedModels: [...SUPPORTED_GEMINI_MODELS],
      globalDailyLimit: aiConfig?.globalDailyLimit ?? null,
      globalMonthlyLimit: aiConfig?.globalMonthlyLimit ?? null,
      defaultUserDailyLimit: aiConfig?.defaultUserDailyLimit ?? null,
      defaultUserMonthlyLimit: aiConfig?.defaultUserMonthlyLimit ?? null,
      perUserRateLimitPerMin: aiConfig?.perUserRateLimitPerMin ?? 20,
    },
    integrations: {
      email: getEmailIntegrationStatus(),
      gemini: getSafeGeminiStatus(aiConfig),
      storage: getSafeStorageStatus(),
    },
    // Backward-compatible security snapshot fields
    nodeEnv: env.NODE_ENV,
    requireAuth: REQUIRE_AUTH,
    billingConfigured: BILLING_CONFIGURED,
    geminiConfigured: geminiService.isConfigured(),
    geminiModel: aiConfig?.activeModel || env.GEMINI_MODEL,
    rateLimits: RATE_LIMITS,
    lockoutPolicy: ADMIN_LOCKOUT,
    availableRoles: Object.values(ROLES),
    rolePermissions: ROLE_PERMISSIONS,
  };
}

/** Updates system settings, optional default templates, and global AI limits, logging every change. */
export async function updateAdminSystemSettings({ actor, data, req }) {
  const existing = await getEffectiveSystemSettings();
  const changedSections = [];

  const updateFields = { updatedBy: actor._id };

  if (data.branding) {
    updateFields.branding = {
      ...existing.branding,
      ...data.branding,
    };
    changedSections.push("branding");
  }
  if (typeof data.maintenanceMode === "boolean") {
    updateFields.maintenanceMode = data.maintenanceMode;
    if (data.maintenanceMode !== existing.maintenanceMode) {
      changedSections.push(`maintenanceMode:${data.maintenanceMode ? "enabled" : "disabled"}`);
    }
  }
  if (typeof data.maintenanceMessage === "string") {
    updateFields.maintenanceMessage = data.maintenanceMessage;
  }
  if (typeof data.registrationEnabled === "boolean") {
    updateFields.registrationEnabled = data.registrationEnabled;
    if (data.registrationEnabled !== existing.registrationEnabled) {
      changedSections.push(`registrationEnabled:${data.registrationEnabled}`);
    }
  }
  if (typeof data.allowGoogleSignUp === "boolean") {
    updateFields.allowGoogleSignUp = data.allowGoogleSignUp;
    if (data.allowGoogleSignUp !== existing.allowGoogleSignUp) {
      changedSections.push(`allowGoogleSignUp:${data.allowGoogleSignUp}`);
    }
  }
  if (data.featureFlags) {
    updateFields.featureFlags = {
      ...existing.featureFlags,
      ...data.featureFlags,
    };
    changedSections.push("featureFlags");
  }

  await SystemSettings.findOneAndUpdate(
    { key: "global" },
    { $set: updateFields },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true },
  );
  invalidateSystemSettingsCache();

  // Sync default resume template via Template registry if changed
  if (data.defaultResumeTemplateSlug) {
    const targetTpl = await Template.findOne({
      slug: data.defaultResumeTemplateSlug,
      type: "resume",
    })
      .select("_id slug isDefault")
      .lean();
    if (!targetTpl) throw ApiError.badRequest("Selected default resume template does not exist");
    if (!targetTpl.isDefault) {
      await setDefaultAdminTemplate({ actor, templateId: String(targetTpl._id), req });
      changedSections.push(`defaultResumeTemplate:${targetTpl.slug}`);
    }
  }

  // Sync default portfolio template via Template registry if changed
  if (data.defaultPortfolioTemplateSlug) {
    const targetTpl = await Template.findOne({
      slug: data.defaultPortfolioTemplateSlug,
      type: "portfolio",
    })
      .select("_id slug isDefault")
      .lean();
    if (!targetTpl) throw ApiError.badRequest("Selected default portfolio template does not exist");
    if (!targetTpl.isDefault) {
      await setDefaultAdminTemplate({ actor, templateId: String(targetTpl._id), req });
      changedSections.push(`defaultPortfolioTemplate:${targetTpl.slug}`);
    }
  }

  // Sync global AI usage limits into AiControlConfig
  if (data.aiLimits) {
    const aiUpdate = { updatedBy: actor._id };
    if (data.aiLimits.activeModel !== undefined) aiUpdate.activeModel = data.aiLimits.activeModel;
    if (data.aiLimits.globalDailyLimit !== undefined) aiUpdate.globalDailyLimit = data.aiLimits.globalDailyLimit;
    if (data.aiLimits.globalMonthlyLimit !== undefined) aiUpdate.globalMonthlyLimit = data.aiLimits.globalMonthlyLimit;
    if (data.aiLimits.defaultUserDailyLimit !== undefined) aiUpdate.defaultUserDailyLimit = data.aiLimits.defaultUserDailyLimit;
    if (data.aiLimits.defaultUserMonthlyLimit !== undefined) aiUpdate.defaultUserMonthlyLimit = data.aiLimits.defaultUserMonthlyLimit;
    if (data.aiLimits.perUserRateLimitPerMin !== undefined) aiUpdate.perUserRateLimitPerMin = data.aiLimits.perUserRateLimitPerMin;

    await AiControlConfig.findOneAndUpdate(
      { key: "global" },
      { $set: aiUpdate },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true },
    );
    invalidateAiConfigCache();
    changedSections.push("aiLimits");
  }

  await recordAuditLog({
    req,
    actor: actor._id,
    actorName: actor.name,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.settings.updated",
    status: "success",
    targetType: "system_settings",
    targetId: "global",
    summary: `Updated system settings (${changedSections.join(", ") || "configuration"})`,
    metadata: {
      changedSections,
      maintenanceMode: updateFields.maintenanceMode ?? existing.maintenanceMode,
      registrationEnabled: updateFields.registrationEnabled ?? existing.registrationEnabled,
      allowGoogleSignUp: updateFields.allowGoogleSignUp ?? existing.allowGoogleSignUp,
      featureFlags: updateFields.featureFlags ?? existing.featureFlags,
    },
  });

  return getAdminSystemSettings();
}

/** Processes uploaded logo or favicon asset (Cloudinary if configured, else local uploads/cms) and logs audit event. */
export async function processSystemAssetUpload({ actor, file, assetType = "logo", req }) {
  if (!file) throw ApiError.badRequest("Please attach an image file");

  await validateMagicBytes(file, AVATAR_MIME, "Invalid image file. Upload PNG, JPEG, or WebP up to 5MB.");

  let url = `/uploads/cms/${path.basename(file.path)}`;
  let storage = "local";

  if (isCloudinaryConfigured()) {
    try {
      const { v2: cloudinary } = await import("cloudinary");
      const uploaded = await cloudinary.uploader.upload(file.path, {
        folder: "ai-resume-builder/branding",
        public_id: `${assetType}_${Date.now()}`,
        resource_type: "image",
      });
      if (uploaded?.secure_url) {
        url = uploaded.secure_url;
        storage = "cloudinary";
        fs.unlink(file.path, () => {});
      }
    } catch {
      // Fallback to local saved file gracefully
    }
  }

  const field = assetType === "favicon" ? "branding.faviconUrl" : "branding.logoUrl";
  await SystemSettings.findOneAndUpdate(
    { key: "global" },
    { $set: { [field]: url, updatedBy: actor._id } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
  invalidateSystemSettingsCache();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorName: actor.name,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.settings.asset_uploaded",
    status: "success",
    targetType: "system_settings",
    targetId: assetType,
    summary: `Uploaded system ${assetType} (${storage})`,
    metadata: { assetType, storage },
  });

  return { url, storage, assetType };
}
