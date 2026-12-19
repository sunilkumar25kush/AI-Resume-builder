import { ROLE_PERMISSIONS } from "../constants/index.js";
import * as adminService from "../services/admin.service.js";
import * as auditLogService from "../services/auditLog.service.js";
import * as templateService from "../services/template.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { COOKIE_NAME, COOKIE_OPTIONS, clearAuthCookie } from "../utils/token.js";

const setAuthCookie = (res, token) => res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);

export const loginAdmin = asyncHandler(async (req, res) => {
  const { user, permissions, token } = await adminService.adminLogin({
    email: req.validatedBody.email,
    password: req.validatedBody.password,
    req,
  });
  setAuthCookie(res, token);
  res.json(ApiResponse.ok({ user, permissions }, "Admin authenticated"));
});

export const logoutAdmin = asyncHandler(async (req, res) => {
  await adminService.adminLogout({ req });
  clearAuthCookie(res);
  res.json(ApiResponse.ok(null, "Admin logged out securely"));
});

export const logoutAllAdminSessions = asyncHandler(async (req, res) => {
  await adminService.adminLogoutAll({ user: req.user, req });
  clearAuthCookie(res);
  res.json(ApiResponse.ok(null, "All active sessions revoked"));
});

export const getAdminSession = asyncHandler(async (req, res) => {
  res.json(
    ApiResponse.ok(
      {
        user: req.user.toSafeJSON(),
        permissions: ROLE_PERMISSIONS[req.user.role] || [],
      },
      "Admin session verified",
    ),
  );
});

export const fetchAdminOverview = asyncHandler(async (_req, res) => {
  const data = await adminService.getAdminOverview();
  res.json(ApiResponse.ok(data, "Admin overview metrics retrieved"));
});

export const fetchAdminUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listAdminUsers(req.validatedQuery || req.query);
  res.json(ApiResponse.ok(data, "Users retrieved"));
});

export const fetchAdminUserDetails = asyncHandler(async (req, res) => {
  const details = await adminService.getAdminUserDetails(req.params.id);
  res.json(ApiResponse.ok(details, "User profile details retrieved"));
});

export const updateAdminUserDetails = asyncHandler(async (req, res) => {
  const user = await adminService.updateAdminUserDetails({
    actor: req.user,
    targetUserId: req.params.id,
    data: req.validatedBody,
    req,
  });
  res.json(ApiResponse.ok({ user }, "User details updated"));
});

export const resetAdminUserAccess = asyncHandler(async (req, res) => {
  const result = await adminService.resetUserAccess({
    actor: req.user,
    targetUserId: req.params.id,
    ...req.validatedBody,
    req,
  });
  res.json(ApiResponse.ok(result, "User access reset completed"));
});

export const removeAdminUser = asyncHandler(async (req, res) => {
  const result = await adminService.deleteAdminUser({
    actor: req.user,
    targetUserId: req.params.id,
    req,
  });
  res.json(ApiResponse.ok(result, "User account permanently deleted"));
});

export const changeAdminUserRole = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserRole({
    actor: req.user,
    targetUserId: req.params.id,
    role: req.validatedBody.role,
    req,
  });
  res.json(ApiResponse.ok({ user }, "User role updated"));
});

export const changeAdminUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus({
    actor: req.user,
    targetUserId: req.params.id,
    isActive: req.validatedBody.isActive,
    reason: req.validatedBody.reason,
    req,
  });
  res.json(ApiResponse.ok({ user }, user.isActive ? "Account reactivated" : "Account suspended"));
});

export const revokeAdminUserSessions = asyncHandler(async (req, res) => {
  const result = await adminService.revokeUserSessions({
    actor: req.user,
    targetUserId: req.params.id,
    req,
  });
  res.json(ApiResponse.ok(result, "User sessions revoked"));
});

export const fetchAdminResumes = asyncHandler(async (req, res) => {
  const data = await adminService.listAdminResumes(req.validatedQuery || req.query);
  res.json(ApiResponse.ok(data, "Resumes overview retrieved"));
});

export const fetchAdminResumeDetails = asyncHandler(async (req, res) => {
  const details = await adminService.getAdminResumeDetails(req.params.id);
  res.json(ApiResponse.ok(details, "Resume metadata retrieved"));
});

export const moderateRemoveAdminResume = asyncHandler(async (req, res) => {
  const result = await adminService.removeAdminResume({
    actor: req.user,
    resumeId: req.params.id,
    reason: req.validatedBody.reason,
    req,
  });
  res.json(ApiResponse.ok(result, "Resume removed for policy moderation"));
});

export const moderateRestoreAdminResume = asyncHandler(async (req, res) => {
  const result = await adminService.restoreAdminResume({
    actor: req.user,
    resumeId: req.params.id,
    req,
  });
  res.json(ApiResponse.ok(result, "Resume restored cleanly"));
});

export const fetchAdminPortfolios = asyncHandler(async (req, res) => {
  const data = await adminService.listAdminPortfolios(req.validatedQuery || req.query);
  res.json(ApiResponse.ok(data, "Portfolios overview retrieved"));
});

export const fetchAdminPortfolioDetails = asyncHandler(async (req, res) => {
  const details = await adminService.getAdminPortfolioDetails(req.params.id);
  res.json(ApiResponse.ok(details, "Portfolio metadata retrieved"));
});

export const moderateRemoveAdminPortfolio = asyncHandler(async (req, res) => {
  const result = await adminService.removeAdminPortfolio({
    actor: req.user,
    portfolioId: req.params.id,
    reason: req.validatedBody.reason,
    req,
  });
  res.json(ApiResponse.ok(result, "Portfolio unpublished and removed for policy moderation"));
});

export const moderateRestoreAdminPortfolio = asyncHandler(async (req, res) => {
  const result = await adminService.restoreAdminPortfolio({
    actor: req.user,
    portfolioId: req.params.id,
    req,
  });
  res.json(ApiResponse.ok(result, "Portfolio restored cleanly"));
});

export const fetchAdminTemplates = asyncHandler(async (req, res) => {
  const data = await templateService.listAdminTemplates(req.validatedQuery || req.query);
  res.json(ApiResponse.ok(data, "Templates retrieved"));
});

export const uploadAdminTemplatePreview = asyncHandler(async (req, res) => {
  const previewImage = await templateService.processTemplatePreviewUpload(req.file);
  res.status(201).json(ApiResponse.ok({ previewImage }, "Template preview image uploaded"));
});

export const createAdminTemplate = asyncHandler(async (req, res) => {
  const template = await templateService.createAdminTemplate({
    actor: req.user,
    data: req.validatedBody,
    req,
  });
  res.status(201).json(ApiResponse.ok({ template }, "Template created"));
});

export const updateAdminTemplate = asyncHandler(async (req, res) => {
  const template = await templateService.updateAdminTemplate({
    actor: req.user,
    templateId: req.params.id,
    data: req.validatedBody,
    req,
  });
  res.json(ApiResponse.ok({ template }, "Template updated"));
});

export const reorderAdminTemplates = asyncHandler(async (req, res) => {
  const data = await templateService.reorderAdminTemplates({
    actor: req.user,
    type: req.validatedBody.type,
    orderedIds: req.validatedBody.orderedIds,
    req,
  });
  res.json(ApiResponse.ok(data, "Template display order updated"));
});

export const setAdminTemplateDefault = asyncHandler(async (req, res) => {
  const template = await templateService.setDefaultAdminTemplate({
    actor: req.user,
    templateId: req.params.id,
    req,
  });
  res.json(ApiResponse.ok({ template }, "Default template updated"));
});

export const removeAdminTemplate = asyncHandler(async (req, res) => {
  const migrateToSlug = req.body?.migrateToSlug || req.query?.migrateToSlug || "";
  const result = await templateService.deleteAdminTemplate({
    actor: req.user,
    templateId: req.params.id,
    migrateToSlug,
    req,
  });
  res.json(ApiResponse.ok(result, "Template deleted cleanly"));
});

export const fetchAdminAiUsage = asyncHandler(async (_req, res) => {
  const data = await adminService.getAdminAiUsageSummary();
  res.json(ApiResponse.ok(data, "AI usage telemetry retrieved"));
});

export const fetchAdminSubscriptions = asyncHandler(async (_req, res) => {
  const data = await adminService.getAdminSubscriptionsSummary();
  res.json(ApiResponse.ok(data, "Subscription configuration retrieved"));
});

export const fetchAdminAnalytics = asyncHandler(async (_req, res) => {
  const data = await adminService.getAdminAnalytics();
  res.json(ApiResponse.ok(data, "Analytics retrieved"));
});

export const fetchAdminSupport = asyncHandler(async (req, res) => {
  const data = await adminService.listSupportMessages(req.validatedQuery || req.query);
  res.json(ApiResponse.ok(data, "Support inquiries retrieved"));
});

export const updateAdminSupport = asyncHandler(async (req, res) => {
  const ticket = await adminService.updateSupportMessage({
    actor: req.user,
    id: req.params.id,
    status: req.validatedBody.status,
    adminNotes: req.validatedBody.adminNotes,
    req,
  });
  res.json(ApiResponse.ok({ ticket }, "Support inquiry updated"));
});

export const fetchAdminSettings = asyncHandler(async (_req, res) => {
  const settings = adminService.getAdminSettingsSnapshot();
  res.json(ApiResponse.ok({ settings }, "System configuration snapshot retrieved"));
});

export const fetchAdminAuditLogs = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || req.query;
  const data = await auditLogService.listAuditLogs({
    action: q.action,
    actorEmail: q.search,
    page: q.page,
    limit: q.limit,
  });
  res.json(ApiResponse.ok(data, "Audit logs retrieved"));
});
