import { ROLE_PERMISSIONS } from "../constants/index.js";
import * as adminAnalyticsService from "../services/adminAnalytics.service.js";
import * as adminService from "../services/admin.service.js";
import * as adminSubscriptionService from "../services/adminSubscription.service.js";
import * as adminSupportService from "../services/adminSupport.service.js";
import * as aiAdminService from "../services/ai/aiAdmin.service.js";
import * as auditLogService from "../services/auditLog.service.js";
import * as systemSettingsService from "../services/systemSettings.service.js";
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
  res.json(ApiResponse.ok({ user, permissions, token }, "Admin authenticated"));
});

export const loginAdminWithGoogle = asyncHandler(async (req, res) => {
  const { user, permissions, token } = await adminService.adminGoogleLogin({
    credential: req.validatedBody.credential,
    req,
  });
  setAuthCookie(res, token);
  res.json(ApiResponse.ok({ user, permissions, token }, "Admin authenticated with Google"));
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

export const fetchAdminReadmes = asyncHandler(async (req, res) => {
  const data = await adminService.listAdminReadmes(req.validatedQuery || req.query);
  res.json(ApiResponse.ok(data, "GitHub READMEs retrieved"));
});

export const fetchAdminReadmeDetails = asyncHandler(async (req, res) => {
  const details = await adminService.getAdminReadmeDetails(req.params.id);
  res.json(ApiResponse.ok(details, "GitHub README details retrieved"));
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

export const fetchAdminAiUsage = asyncHandler(async (req, res) => {
  const data = await aiAdminService.getAdminAiMonitoringData(req.validatedQuery || req.query);
  res.json(ApiResponse.ok(data, "AI usage & Gemini monitoring telemetry retrieved"));
});

export const updateAdminAiConfig = asyncHandler(async (req, res) => {
  const config = await aiAdminService.updateAdminAiConfig({
    actor: req.user,
    data: req.validatedBody,
    req,
  });
  res.json(ApiResponse.ok({ config }, "AI configuration and quotas updated"));
});

export const updateAdminUserAiLimits = asyncHandler(async (req, res) => {
  const user = await aiAdminService.updateAdminUserAiLimits({
    actor: req.user,
    targetUserId: req.params.id,
    data: req.validatedBody,
    req,
  });
  res.json(ApiResponse.ok({ user }, "User AI usage limits updated"));
});

export const pingAdminGeminiProvider = asyncHandler(async (_req, res) => {
  const result = await aiAdminService.runAdminAiHealthPing();
  res.json(ApiResponse.ok(result, result.ok ? "Gemini provider responded cleanly" : "Gemini health check failed"));
});

export const fetchAdminSubscriptions = asyncHandler(async (req, res) => {
  const data = await adminSubscriptionService.getAdminSubscriptionsData(req.validatedQuery || req.query);
  res.json(ApiResponse.ok(data, "Subscriptions and pricing configuration retrieved"));
});

export const createAdminSubscriptionPlan = asyncHandler(async (req, res) => {
  const plan = await adminSubscriptionService.createAdminSubscriptionPlan({
    actor: req.user,
    data: req.validatedBody,
    req,
  });
  res.status(201).json(ApiResponse.ok({ plan }, "Subscription plan created"));
});

export const updateAdminSubscriptionPlan = asyncHandler(async (req, res) => {
  const plan = await adminSubscriptionService.updateAdminSubscriptionPlan({
    actor: req.user,
    planId: req.params.id,
    data: req.validatedBody,
    req,
  });
  res.json(ApiResponse.ok({ plan }, "Subscription plan updated"));
});

export const removeAdminSubscriptionPlan = asyncHandler(async (req, res) => {
  const result = await adminSubscriptionService.deleteAdminSubscriptionPlan({
    actor: req.user,
    planId: req.params.id,
    req,
  });
  res.json(ApiResponse.ok(result, "Subscription plan deleted"));
});

export const upsertAdminUserSubscription = asyncHandler(async (req, res) => {
  const subscription = await adminSubscriptionService.upsertAdminUserSubscription({
    actor: req.user,
    userId: req.params.userId,
    data: req.validatedBody,
    req,
  });
  res.json(ApiResponse.ok({ subscription }, "Subscriber plan updated"));
});

export const fetchAdminAnalytics = asyncHandler(async (req, res) => {
  const data = await adminAnalyticsService.getComprehensiveAnalytics(req.validatedQuery || req.query);
  res.json(ApiResponse.ok(data, "Comprehensive platform analytics retrieved"));
});

export const exportAdminAnalyticsReport = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || req.query;
  const report = await adminAnalyticsService.generateAnalyticsExport({
    actor: req.user,
    preset: q.preset,
    fromDate: q.fromDate,
    toDate: q.toDate,
    section: q.section,
    format: q.format,
    req,
  });
  res.setHeader("Content-Type", report.contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${report.filename}"`);
  res.send(report.body);
});

export const fetchAdminSupport = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || req.query;
  const data = await adminSupportService.listAdminSupportTickets({
    actorId: req.user?._id,
    search: q.search,
    category: q.category,
    status: q.status,
    priority: q.priority,
    assignedTo: q.assignedTo,
    page: q.page,
    limit: q.limit,
  });
  res.json(ApiResponse.ok(data, "Support & feedback tickets retrieved"));
});

export const fetchAdminSupportById = asyncHandler(async (req, res) => {
  const ticket = await adminSupportService.getAdminSupportTicketById(req.params.id);
  res.json(ApiResponse.ok({ ticket }, "Support ticket details retrieved"));
});

export const updateAdminSupport = asyncHandler(async (req, res) => {
  const b = req.validatedBody;
  const ticket = await adminSupportService.updateAdminSupportTicket({
    actor: req.user,
    id: req.params.id,
    status: b.status,
    priority: b.priority,
    assignedTo: b.assignedTo,
    adminNotes: b.adminNotes,
    resolutionSummary: b.resolutionSummary,
    req,
  });
  res.json(ApiResponse.ok({ ticket }, "Support ticket updated"));
});

export const addAdminSupportNote = asyncHandler(async (req, res) => {
  const ticket = await adminSupportService.addAdminSupportNote({
    actor: req.user,
    id: req.params.id,
    body: req.validatedBody.body,
    req,
  });
  res.json(ApiResponse.ok({ ticket }, "Internal note added"));
});

export const replyAdminSupportTicket = asyncHandler(async (req, res) => {
  const ticket = await adminSupportService.replyAdminSupportTicket({
    actor: req.user,
    id: req.params.id,
    message: req.validatedBody.message,
    nextStatus: req.validatedBody.nextStatus,
    req,
  });
  res.json(ApiResponse.ok({ ticket }, "Reply recorded on ticket"));
});

export const fetchAdminSettings = asyncHandler(async (_req, res) => {
  const settings = await systemSettingsService.getAdminSystemSettings();
  res.json(ApiResponse.ok({ settings }, "System configuration snapshot retrieved"));
});

export const updateAdminSettings = asyncHandler(async (req, res) => {
  const settings = await systemSettingsService.updateAdminSystemSettings({
    actor: req.user,
    data: req.validatedBody,
    req,
  });
  res.json(ApiResponse.ok({ settings }, "System settings updated"));
});

export const uploadAdminSystemAsset = asyncHandler(async (req, res) => {
  const assetType = req.body?.assetType === "favicon" ? "favicon" : "logo";
  const result = await systemSettingsService.processSystemAssetUpload({
    actor: req.user,
    file: req.file,
    assetType,
    req,
  });
  res.status(201).json(ApiResponse.created(result, `System ${assetType} uploaded`));
});

export const fetchAdminAuditLogs = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || req.query;
  const data = await auditLogService.listAuditLogs({
    action: q.action,
    status: q.status,
    targetType: q.targetType,
    fromDate: q.fromDate,
    toDate: q.toDate,
    search: q.search,
    page: q.page,
    limit: q.limit,
  });
  res.json(ApiResponse.ok(data, "Audit logs retrieved"));
});

export const exportAdminAuditLogs = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || req.query;
  const report = await auditLogService.exportAuditLogs({
    actor: req.user,
    req,
    action: q.action,
    status: q.status,
    targetType: q.targetType,
    fromDate: q.fromDate,
    toDate: q.toDate,
    search: q.search,
    format: q.format,
  });
  res.setHeader("Content-Type", report.contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${report.filename}"`);
  res.send(report.body);
});

export const rejectAuditLogMutation = asyncHandler(async (req, res) => {
  await auditLogService.recordAuditLog({
    req,
    actor: req.user?._id,
    actorName: req.user?.name,
    actorEmail: req.user?.email,
    actorRole: req.user?.role,
    action: "admin.audit.tamper_denied",
    status: "denied",
    targetType: "audit_log",
    targetId: req.params?.id || "collection",
    summary: `Blocked ${req.method} attempt to modify immutable audit logs`,
  });
  res.status(403).json({
    success: false,
    message: "Security policy: Admin audit logs are append-only and cannot be modified or deleted.",
  });
});
