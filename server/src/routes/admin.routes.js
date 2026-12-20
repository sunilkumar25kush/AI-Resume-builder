import { Router } from "express";

import { ROLES } from "../constants/index.js";
import {
  addAdminSupportNote,
  changeAdminUserRole,
  changeAdminUserStatus,
  createAdminSubscriptionPlan,
  createAdminTemplate,
  exportAdminAnalyticsReport,
  exportAdminAuditLogs,
  fetchAdminAiUsage,
  fetchAdminAnalytics,
  fetchAdminAuditLogs,
  fetchAdminOverview,
  fetchAdminPortfolioDetails,
  fetchAdminPortfolios,
  fetchAdminReadmeDetails,
  fetchAdminReadmes,
  fetchAdminResumeDetails,
  fetchAdminResumes,
  fetchAdminSettings,
  fetchAdminSubscriptions,
  fetchAdminSupport,
  fetchAdminSupportById,
  fetchAdminTemplates,
  fetchAdminUserDetails,
  fetchAdminUsers,
  getAdminSession,
  loginAdmin,
  loginAdminWithGoogle,
  logoutAdmin,
  logoutAllAdminSessions,
  moderateRemoveAdminPortfolio,
  moderateRemoveAdminResume,
  moderateRestoreAdminPortfolio,
  moderateRestoreAdminResume,
  pingAdminGeminiProvider,
  rejectAuditLogMutation,
  removeAdminSubscriptionPlan,
  removeAdminTemplate,
  removeAdminUser,
  reorderAdminTemplates,
  replyAdminSupportTicket,
  resetAdminUserAccess,
  revokeAdminUserSessions,
  setAdminTemplateDefault,
  updateAdminAiConfig,
  updateAdminSettings,
  updateAdminSubscriptionPlan,
  updateAdminSupport,
  updateAdminTemplate,
  updateAdminUserAiLimits,
  updateAdminUserDetails,
  uploadAdminSystemAsset,
  uploadAdminTemplatePreview,
  upsertAdminUserSubscription,
} from "../controllers/admin.controller.js";
import {
  discardAdminContentDraft,
  fetchAdminContent,
  publishAdminContent,
  saveAdminContentDraft,
  uploadAdminContentImage,
} from "../controllers/content.controller.js";
import { protectAdmin, requirePermission, restrictTo } from "../middlewares/auth.js";
import { adminAuthLimiter } from "../middlewares/rateLimiter.js";
import { uploadCmsImage, uploadTemplatePreview } from "../middlewares/upload.js";
import { validate } from "../middlewares/validate.js";
import {
  addSupportNoteSchema,
  adminGoogleLoginSchema,
  adminLoginSchema,
  createSubscriptionPlanSchema,
  createTemplateSchema,
  exportAdminAnalyticsQuerySchema,
  exportAuditLogsQuerySchema,
  listAdminAiUsageQuerySchema,
  listAdminAnalyticsQuerySchema,
  listAdminSubscriptionsQuerySchema,
  listAdminSupportQuerySchema,
  listAdminTemplatesQuerySchema,
  listAdminUsersQuerySchema,
  listAuditLogsQuerySchema,
  listCollectionQuerySchema,
  moderateContentSchema,
  reorderTemplatesSchema,
  replySupportTicketSchema,
  resetUserAccessSchema,
  updateAiConfigSchema,
  updateSubscriptionPlanSchema,
  updateSupportMessageSchema,
  updateSystemSettingsSchema,
  updateTemplateSchema,
  updateUserAiLimitsSchema,
  updateUserDetailsSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  upsertUserSubscriptionSchema,
} from "../validations/admin.validation.js";
import { updateCmsDraftSchema } from "../validations/content.validation.js";

const router = Router();

// Admin authentication endpoints
router.post("/auth/login", adminAuthLimiter, validate({ body: adminLoginSchema }), loginAdmin);
router.post("/auth/google", adminAuthLimiter, validate({ body: adminGoogleLoginSchema }), loginAdminWithGoogle);
router.post("/auth/logout", logoutAdmin);
router.post("/auth/logout-all", protectAdmin, logoutAllAdminSessions);
router.get("/auth/me", protectAdmin, getAdminSession);

// All subsequent routes require a verified, active, non-suspended Admin Panel session
router.use(protectAdmin);

router.get("/overview", requirePermission("dashboard:read"), fetchAdminOverview);

// User, RBAC, Details, Edit, Suspension, Access Reset, Deletion & Session Revocation endpoints
router.get("/users", requirePermission("users:read"), validate({ query: listAdminUsersQuerySchema }), fetchAdminUsers);
router.get("/users/:id", requirePermission("users:read"), fetchAdminUserDetails);
router.patch(
  "/users/:id",
  requirePermission("users:edit"),
  validate({ body: updateUserDetailsSchema }),
  updateAdminUserDetails,
);
router.patch(
  "/users/:id/role",
  restrictTo(ROLES.SUPER_ADMIN),
  validate({ body: updateUserRoleSchema }),
  changeAdminUserRole,
);
router.patch(
  "/users/:id/status",
  requirePermission("users:suspend"),
  validate({ body: updateUserStatusSchema }),
  changeAdminUserStatus,
);
router.post("/users/:id/revoke-sessions", requirePermission("users:suspend"), revokeAdminUserSessions);
router.post(
  "/users/:id/reset-access",
  requirePermission("users:suspend"),
  validate({ body: resetUserAccessSchema }),
  resetAdminUserAccess,
);
router.delete("/users/:id", requirePermission("users:delete"), removeAdminUser);

// Platform resource, moderation & telemetry views
router.get("/resumes", requirePermission("resumes:read"), validate({ query: listCollectionQuerySchema }), fetchAdminResumes);
router.get("/resumes/:id", requirePermission("resumes:read"), fetchAdminResumeDetails);
router.post(
  "/resumes/:id/remove",
  requirePermission("resumes:moderate"),
  validate({ body: moderateContentSchema }),
  moderateRemoveAdminResume,
);
router.post("/resumes/:id/restore", requirePermission("resumes:moderate"), moderateRestoreAdminResume);

router.get("/portfolios", requirePermission("portfolios:read"), validate({ query: listCollectionQuerySchema }), fetchAdminPortfolios);
router.get("/portfolios/:id", requirePermission("portfolios:read"), fetchAdminPortfolioDetails);
router.post(
  "/portfolios/:id/remove",
  requirePermission("portfolios:moderate"),
  validate({ body: moderateContentSchema }),
  moderateRemoveAdminPortfolio,
);
router.post("/portfolios/:id/restore", requirePermission("portfolios:moderate"), moderateRestoreAdminPortfolio);
router.get("/readmes", requirePermission("portfolios:read"), validate({ query: listCollectionQuerySchema }), fetchAdminReadmes);
router.get("/readmes/:id", requirePermission("portfolios:read"), fetchAdminReadmeDetails);
router.get("/templates", requirePermission("templates:read"), validate({ query: listAdminTemplatesQuerySchema }), fetchAdminTemplates);
router.post(
  "/templates/upload-preview",
  requirePermission("templates:manage"),
  uploadTemplatePreview.single("preview"),
  uploadAdminTemplatePreview,
);
router.patch(
  "/templates/reorder",
  requirePermission("templates:manage"),
  validate({ body: reorderTemplatesSchema }),
  reorderAdminTemplates,
);
router.post(
  "/templates",
  requirePermission("templates:manage"),
  validate({ body: createTemplateSchema }),
  createAdminTemplate,
);
router.patch(
  "/templates/:id",
  requirePermission("templates:manage"),
  validate({ body: updateTemplateSchema }),
  updateAdminTemplate,
);
router.post("/templates/:id/set-default", requirePermission("templates:manage"), setAdminTemplateDefault);
router.delete("/templates/:id", requirePermission("templates:manage"), removeAdminTemplate);
router.get("/ai-usage", requirePermission("ai_usage:read"), validate({ query: listAdminAiUsageQuerySchema }), fetchAdminAiUsage);
router.patch("/ai-usage/config", requirePermission("ai_usage:manage"), validate({ body: updateAiConfigSchema }), updateAdminAiConfig);
router.patch("/ai-usage/users/:id/limits", requirePermission("ai_usage:manage"), validate({ body: updateUserAiLimitsSchema }), updateAdminUserAiLimits);
router.post("/ai-usage/ping", requirePermission("ai_usage:manage"), pingAdminGeminiProvider);
router.get("/subscriptions", requirePermission("subscriptions:read"), validate({ query: listAdminSubscriptionsQuerySchema }), fetchAdminSubscriptions);
router.post("/subscriptions/plans", requirePermission("subscriptions:manage"), validate({ body: createSubscriptionPlanSchema }), createAdminSubscriptionPlan);
router.patch("/subscriptions/plans/:id", requirePermission("subscriptions:manage"), validate({ body: updateSubscriptionPlanSchema }), updateAdminSubscriptionPlan);
router.delete("/subscriptions/plans/:id", requirePermission("subscriptions:manage"), removeAdminSubscriptionPlan);
router.patch("/subscriptions/subscribers/:userId", requirePermission("subscriptions:manage"), validate({ body: upsertUserSubscriptionSchema }), upsertAdminUserSubscription);
router.get("/analytics", requirePermission("analytics:read"), validate({ query: listAdminAnalyticsQuerySchema }), fetchAdminAnalytics);
router.get("/analytics/export", requirePermission("analytics:read"), validate({ query: exportAdminAnalyticsQuerySchema }), exportAdminAnalyticsReport);

// Support & Audit Logs
router.get("/support", requirePermission("support:manage"), validate({ query: listAdminSupportQuerySchema }), fetchAdminSupport);
router.get("/support/:id", requirePermission("support:manage"), fetchAdminSupportById);
router.patch(
  "/support/:id",
  requirePermission("support:manage"),
  validate({ body: updateSupportMessageSchema }),
  updateAdminSupport,
);
router.post(
  "/support/:id/notes",
  requirePermission("support:manage"),
  validate({ body: addSupportNoteSchema }),
  addAdminSupportNote,
);
router.post(
  "/support/:id/reply",
  requirePermission("support:manage"),
  validate({ body: replySupportTicketSchema }),
  replyAdminSupportTicket,
);
// System Settings & Security Policies
router.get("/settings", requirePermission("settings:read"), fetchAdminSettings);
router.patch(
  "/settings",
  requirePermission("settings:manage"),
  validate({ body: updateSystemSettingsSchema }),
  updateAdminSettings,
);
router.post(
  "/settings/upload-asset",
  requirePermission("settings:manage"),
  uploadCmsImage.single("image"),
  uploadAdminSystemAsset,
);

// Immutable Admin Audit Logs (Read & Export only — modification strictly prohibited)
router.get("/audit-logs", requirePermission("audit:read"), validate({ query: listAuditLogsQuerySchema }), fetchAdminAuditLogs);
router.get("/audit-logs/export", requirePermission("audit:read"), validate({ query: exportAuditLogsQuerySchema }), exportAdminAuditLogs);
router.all(["/audit-logs", "/audit-logs/:id"], rejectAuditLogMutation);

// Website Content Management System (CMS)
router.get("/content", requirePermission("content:manage"), fetchAdminContent);
router.patch("/content/draft", requirePermission("content:manage"), validate({ body: updateCmsDraftSchema }), saveAdminContentDraft);
router.post("/content/publish", requirePermission("content:manage"), publishAdminContent);
router.post("/content/reset-draft", requirePermission("content:manage"), discardAdminContentDraft);
router.post("/content/upload-image", requirePermission("content:manage"), uploadCmsImage.single("image"), uploadAdminContentImage);

export default router;
