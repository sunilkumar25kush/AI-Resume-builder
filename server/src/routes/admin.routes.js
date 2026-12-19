import { Router } from "express";

import { ROLES } from "../constants/index.js";
import {
  changeAdminUserRole,
  changeAdminUserStatus,
  createAdminTemplate,
  fetchAdminAiUsage,
  fetchAdminAnalytics,
  fetchAdminAuditLogs,
  fetchAdminOverview,
  fetchAdminPortfolioDetails,
  fetchAdminPortfolios,
  fetchAdminResumeDetails,
  fetchAdminResumes,
  fetchAdminSettings,
  fetchAdminSubscriptions,
  fetchAdminSupport,
  fetchAdminTemplates,
  fetchAdminUserDetails,
  fetchAdminUsers,
  getAdminSession,
  loginAdmin,
  logoutAdmin,
  logoutAllAdminSessions,
  moderateRemoveAdminPortfolio,
  moderateRemoveAdminResume,
  moderateRestoreAdminPortfolio,
  moderateRestoreAdminResume,
  removeAdminTemplate,
  removeAdminUser,
  reorderAdminTemplates,
  resetAdminUserAccess,
  revokeAdminUserSessions,
  setAdminTemplateDefault,
  updateAdminSupport,
  updateAdminTemplate,
  updateAdminUserDetails,
  uploadAdminTemplatePreview,
} from "../controllers/admin.controller.js";
import { protectAdmin, requirePermission, restrictTo } from "../middlewares/auth.js";
import { adminAuthLimiter } from "../middlewares/rateLimiter.js";
import { uploadTemplatePreview } from "../middlewares/upload.js";
import { validate } from "../middlewares/validate.js";
import {
  adminLoginSchema,
  createTemplateSchema,
  listAdminTemplatesQuerySchema,
  listAdminUsersQuerySchema,
  listAuditLogsQuerySchema,
  listCollectionQuerySchema,
  moderateContentSchema,
  reorderTemplatesSchema,
  resetUserAccessSchema,
  updateSupportMessageSchema,
  updateTemplateSchema,
  updateUserDetailsSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from "../validations/admin.validation.js";

const router = Router();

// Admin authentication endpoints
router.post("/auth/login", adminAuthLimiter, validate({ body: adminLoginSchema }), loginAdmin);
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
router.get("/ai-usage", requirePermission("ai_usage:read"), fetchAdminAiUsage);
router.get("/subscriptions", requirePermission("subscriptions:read"), fetchAdminSubscriptions);
router.get("/analytics", requirePermission("analytics:read"), fetchAdminAnalytics);

// Support & Audit Logs
router.get("/support", requirePermission("support:manage"), validate({ query: listCollectionQuerySchema }), fetchAdminSupport);
router.patch(
  "/support/:id",
  requirePermission("support:manage"),
  validate({ body: updateSupportMessageSchema }),
  updateAdminSupport,
);
router.get("/settings", requirePermission("settings:read"), fetchAdminSettings);
router.get("/audit-logs", requirePermission("audit:read"), validate({ query: listAuditLogsQuerySchema }), fetchAdminAuditLogs);

export default router;
