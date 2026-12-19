import { apiClient } from "./client";
import type { ApiEnvelope, LoginInput, User, UserRole } from "@/types";

export interface AdminAuthSession {
  user: User;
  permissions: string[];
}

export interface AdminAuditLogRecord {
  _id: string;
  actor?: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  metadata?: Record<string, unknown> | null;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
  isActive: boolean;
  planTier: "free" | "pro" | "enterprise";
  authProvider: "email" | "google";
  lastLoginAt: string | null;
  lastLogoutAt: string | null;
  lastActiveAt: string | null;
  suspendedReason: string;
  suspendedAt: string | null;
  tokenVersion: number;
  createdAt: string;
  counts: {
    resumes: number;
    portfolios: number;
    readmes: number;
  };
}

export interface AdminUserDetailsResponse {
  personal: {
    id: string;
    name: string;
    email: string;
    avatar: string;
    phone: string;
    location: string;
    targetJobTitle: string;
    linkedin: string;
    github: string;
    website: string;
  };
  account: {
    id: string;
    role: UserRole;
    isActive: boolean;
    authProvider: "email" | "google";
    tokenVersion: number;
    isLocked: boolean;
    lockUntil: string | null;
    failedLoginAttempts: number;
    suspendedReason: string;
    suspendedAt: string | null;
    lastLoginAt: string | null;
    lastLogoutAt: string | null;
    lastActiveAt: string | null;
    createdAt: string;
    updatedAt: string;
  };
  subscription: {
    planTier: "free" | "pro" | "enterprise";
    billingConfigured: boolean;
    planLabel: string;
    totalCreditsUsed: number;
    totalTransactions: number;
  };
  resumes: Array<{
    id: string;
    title: string;
    fileName: string;
    template: string;
    aiChangesCount: number;
    createdAt: string;
    updatedAt: string;
  }>;
  portfolios: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    isPublic: boolean;
    template: string;
    createdAt: string;
    updatedAt: string;
  }>;
  aiStats: {
    totalOptimizations: number;
    averageAtsScore: number | null;
    totalUsageTransactions: number;
    readmesCount: number;
    operationBreakdown: Array<{ operation: string; count: number; creditsCharged: number }>;
  };
  activityHistory: {
    transactions: Array<{
      id: string;
      operation: string;
      status: string;
      creditsCharged: number;
      description: string;
      createdAt: string;
    }>;
    auditEvents: Array<{
      id: string;
      action: string;
      actorEmail: string;
      actorRole: string;
      summary: string;
      ip: string;
      createdAt: string;
    }>;
  };
}

export interface AdminTimeSeriesPoint {
  date: string;
  label: string;
  count: number;
}

export interface AdminRecentRegistration {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  authProvider: "email" | "google";
  createdAt: string;
}

export interface AdminSystemHealth {
  databaseStatus: "healthy" | "degraded";
  geminiConfigured: boolean;
  geminiModel: string;
  uptimeSeconds: number;
  memoryRssMb: number;
  nodeVersion: string;
  requireAuth: boolean;
  billingConfigured: boolean;
}

export interface AdminOverviewResponse {
  metrics: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    adminStaffCount: number;
    totalResumes: number;
    totalPortfolios: number;
    publishedPortfolios: number;
    totalReadmes: number;
    totalOptimizations: number;
    aiGenerations: number;
    publishedBlogPosts: number;
    openSupportCount: number;
    auditEventsToday: number;
    billingConfigured: boolean;
    monthlyRevenue: number | null;
  };
  charts: {
    userGrowth: AdminTimeSeriesPoint[];
    resumeGeneration: AdminTimeSeriesPoint[];
    portfolioGeneration: AdminTimeSeriesPoint[];
    aiUsage: AdminTimeSeriesPoint[];
  };
  recentRegistrations: AdminRecentRegistration[];
  recentAuditLogs: AdminAuditLogRecord[];
  systemHealth: AdminSystemHealth;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminContentOwner {
  id: string;
  name: string;
  email: string;
  role?: UserRole;
  isActive?: boolean;
  planTier?: "free" | "pro" | "enterprise";
}

export interface AdminModerationState {
  isRemoved: boolean;
  reason: string;
  previousStatus?: string;
  removedAt: string | null;
  removedBy?: { id: string; name: string; email: string } | null;
  restoredAt: string | null;
  restoredBy?: { id: string; name: string; email: string } | null;
}

export interface AdminContentFailureEvent {
  id: string;
  operation: string;
  resourceId: string;
  status: "failed" | "blocked";
  reason: string;
  owner: { id: string; name: string; email: string } | null;
  createdAt: string;
}

export interface AdminResumeListItem {
  id: string;
  title: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  template: string;
  status: "parsed" | "error";
  parseError: string;
  aiChangesCount: number;
  versionsCount: number;
  optimizationsCount: number;
  pdfExportsCount: number;
  aiGenerationsCount: number;
  failedOpsCount: number;
  moderation: AdminModerationState;
  owner: AdminContentOwner | null;
  updatedAt: string;
  createdAt: string;
}

export interface AdminResumeListResponse {
  items: AdminResumeListItem[];
  summary: {
    totalResumes: number;
    successfulResumes: number;
    failedResumes: number;
    removedResumes: number;
    totalVersions: number;
    totalAiOptimizations: number;
    totalPdfExports: number;
    failedGenerationsCount: number;
    templateOptions: string[];
  };
  recentFailures: AdminContentFailureEvent[];
  pagination: PaginationMeta;
}

export interface AdminResumeDetailsResponse {
  metadata: {
    id: string;
    title: string;
    fileName: string;
    fileType: string;
    fileSize: number;
    template: string;
    status: "parsed" | "error";
    parseError: string;
    parseWarnings: string[];
    hasCustomStyling: boolean;
    sectionCount: number;
    hiddenSectionsCount: number;
    aiChangesCount: number;
    moderation: AdminModerationState;
    createdAt: string;
    updatedAt: string;
  };
  owner: AdminContentOwner | null;
  generationHistory: Array<{
    id: string;
    version: number;
    source: string;
    template: string;
    note: string;
    createdAt: string;
  }>;
  aiTailoringActivity: {
    recentChanges: Array<{ type: string; section: string; reason: string }>;
    optimizations: Array<{
      id: string;
      jdTitle: string;
      jdCompany: string;
      atsScore: number | null;
      matchPercent: number | null;
      createdAt: string;
    }>;
  };
  usageActivity: Array<{
    id: string;
    operation: string;
    status: string;
    creditsCharged: number;
    description: string;
    createdAt: string;
  }>;
}

export interface AdminPortfolioListItem {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published" | "archived";
  isPublic: boolean;
  template: string;
  theme: string;
  sectionsCount: {
    projects: number;
    experience: number;
    skills: number;
    certifications: number;
  };
  generationsCount: number;
  exportsCount: number;
  failedOpsCount: number;
  moderation: AdminModerationState;
  owner: AdminContentOwner | null;
  updatedAt: string;
  createdAt: string;
}

export interface AdminPortfolioListResponse {
  items: AdminPortfolioListItem[];
  summary: {
    totalPortfolios: number;
    publishedCount: number;
    draftCount: number;
    archivedCount: number;
    removedCount: number;
    totalGenerations: number;
    totalExports: number;
    failedGenerationsCount: number;
    templateOptions: string[];
  };
  recentFailures: AdminContentFailureEvent[];
  pagination: PaginationMeta;
}

export interface AdminPortfolioDetailsResponse {
  metadata: {
    id: string;
    title: string;
    slug: string;
    status: "draft" | "published" | "archived";
    isPublic: boolean;
    publishedAt: string | null;
    customDomain: string;
    linkedResumeId: string | null;
    design: {
      template: string;
      theme: string;
      fontFamily: string;
      primaryColor: string;
      layout: string;
      heroStyle: string;
      sectionOrder: string[];
    };
    sectionStats: {
      skillsCount: number;
      experienceCount: number;
      educationCount: number;
      projectsCount: number;
      certificationsCount: number;
    };
    moderation: AdminModerationState;
    createdAt: string;
    updatedAt: string;
  };
  owner: AdminContentOwner | null;
  usageActivity: Array<{
    id: string;
    operation: string;
    status: string;
    creditsCharged: number;
    description: string;
    createdAt: string;
  }>;
}

export interface TemplateDesignTokens {
  accentColor?: string;
  primaryColor?: string;
  fontFamily?: string;
  fontSize?: string;
  theme?: "" | "light" | "dark" | "system";
  density?: string;
  headerLayout?: "split" | "center" | "left";
  sectionSpacing?: string;
  showPhoto?: boolean;
  layout?: string;
  heroStyle?: string;
  backgroundEffect?: string;
}

export interface AdminTemplateRecord {
  id: string;
  slug: string;
  type: "resume" | "portfolio";
  name: string;
  description: string;
  category: string;
  baseRendererId: string;
  previewImage: string;
  tier: "free" | "premium";
  isActive: boolean;
  isDefault: boolean;
  sortOrder: number;
  isBuiltIn: boolean;
  badge: string;
  idealFor: string;
  features: string[];
  designTokens: TemplateDesignTokens;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTemplatesListResponse {
  items: AdminTemplateRecord[];
  renderers: {
    resume: string[];
    portfolio: string[];
  };
}

export interface AdminSupportTicket {
  _id: string;
  name: string;
  email: string;
  topic: string;
  subject: string;
  message: string;
  status: "new" | "in_progress" | "reviewed" | "resolved" | "archived";
  adminNotes?: string;
  resolvedAt?: string | null;
  resolvedBy?: { name: string; email: string } | null;
  createdAt: string;
}

export const adminApi = {
  async login(payload: LoginInput): Promise<AdminAuthSession> {
    const res = await apiClient.post<ApiEnvelope<AdminAuthSession>>("/admin/auth/login", payload);
    return res.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post("/admin/auth/logout");
  },

  async logoutAll(): Promise<void> {
    await apiClient.post("/admin/auth/logout-all");
  },

  async me(): Promise<AdminAuthSession> {
    const res = await apiClient.get<ApiEnvelope<AdminAuthSession>>("/admin/auth/me");
    return res.data.data;
  },

  async getOverview(): Promise<AdminOverviewResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminOverviewResponse>>("/admin/overview");
    return res.data.data;
  },

  async listUsers(params: {
    search?: string;
    role?: string;
    status?: string;
    plan?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await apiClient.get<ApiEnvelope<{ users: AdminUserRecord[]; pagination: PaginationMeta }>>(
      "/admin/users",
      { params },
    );
    return res.data.data;
  },

  async getUserDetails(userId: string): Promise<AdminUserDetailsResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminUserDetailsResponse>>(`/admin/users/${userId}`);
    return res.data.data;
  },

  async updateUserDetails(
    userId: string,
    payload: {
      name?: string;
      email?: string;
      phone?: string;
      location?: string;
      targetJobTitle?: string;
      linkedin?: string;
      github?: string;
      website?: string;
      planTier?: "free" | "pro" | "enterprise";
    },
  ): Promise<User> {
    const res = await apiClient.patch<ApiEnvelope<{ user: User }>>(`/admin/users/${userId}`, payload);
    return res.data.data.user;
  },

  async resetUserAccess(
    userId: string,
    payload: { unlockAccount?: boolean; revokeSessions?: boolean; issuePasswordReset?: boolean } = {},
  ): Promise<{ tokenVersion: number; resetIssued: boolean; actionsTaken: string[] }> {
    const res = await apiClient.post<
      ApiEnvelope<{ tokenVersion: number; resetIssued: boolean; actionsTaken: string[] }>
    >(`/admin/users/${userId}/reset-access`, payload);
    return res.data.data;
  },

  async deleteUser(userId: string): Promise<{ deletedId: string; deletedEmail: string }> {
    const res = await apiClient.delete<ApiEnvelope<{ deletedId: string; deletedEmail: string }>>(
      `/admin/users/${userId}`,
    );
    return res.data.data;
  },

  async updateUserRole(userId: string, role: UserRole): Promise<User> {
    const res = await apiClient.patch<ApiEnvelope<{ user: User }>>(`/admin/users/${userId}/role`, { role });
    return res.data.data.user;
  },

  async updateUserStatus(userId: string, isActive: boolean, reason = ""): Promise<User> {
    const res = await apiClient.patch<ApiEnvelope<{ user: User }>>(`/admin/users/${userId}/status`, {
      isActive,
      reason,
    });
    return res.data.data.user;
  },

  async revokeUserSessions(userId: string): Promise<{ tokenVersion: number }> {
    const res = await apiClient.post<ApiEnvelope<{ tokenVersion: number }>>(`/admin/users/${userId}/revoke-sessions`);
    return res.data.data;
  },

  async listResumes(
    params: {
      search?: string;
      template?: string;
      status?: string;
      fromDate?: string;
      toDate?: string;
      page?: number;
      limit?: number;
    } = {},
  ): Promise<AdminResumeListResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminResumeListResponse>>("/admin/resumes", { params });
    return res.data.data;
  },

  async getResumeDetails(resumeId: string): Promise<AdminResumeDetailsResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminResumeDetailsResponse>>(`/admin/resumes/${resumeId}`);
    return res.data.data;
  },

  async removeResume(resumeId: string, reason: string): Promise<{ id: string; moderation: AdminModerationState }> {
    const res = await apiClient.post<ApiEnvelope<{ id: string; moderation: AdminModerationState }>>(
      `/admin/resumes/${resumeId}/remove`,
      { reason },
    );
    return res.data.data;
  },

  async restoreResume(resumeId: string): Promise<{ id: string; moderation: AdminModerationState }> {
    const res = await apiClient.post<ApiEnvelope<{ id: string; moderation: AdminModerationState }>>(
      `/admin/resumes/${resumeId}/restore`,
    );
    return res.data.data;
  },

  async listPortfolios(
    params: {
      search?: string;
      template?: string;
      status?: string;
      fromDate?: string;
      toDate?: string;
      page?: number;
      limit?: number;
    } = {},
  ): Promise<AdminPortfolioListResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminPortfolioListResponse>>("/admin/portfolios", { params });
    return res.data.data;
  },

  async getPortfolioDetails(portfolioId: string): Promise<AdminPortfolioDetailsResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminPortfolioDetailsResponse>>(`/admin/portfolios/${portfolioId}`);
    return res.data.data;
  },

  async removePortfolio(
    portfolioId: string,
    reason: string,
  ): Promise<{ id: string; status: string; moderation: AdminModerationState }> {
    const res = await apiClient.post<ApiEnvelope<{ id: string; status: string; moderation: AdminModerationState }>>(
      `/admin/portfolios/${portfolioId}/remove`,
      { reason },
    );
    return res.data.data;
  },

  async restorePortfolio(
    portfolioId: string,
  ): Promise<{ id: string; status: string; moderation: AdminModerationState }> {
    const res = await apiClient.post<ApiEnvelope<{ id: string; status: string; moderation: AdminModerationState }>>(
      `/admin/portfolios/${portfolioId}/restore`,
    );
    return res.data.data;
  },

  async getTemplates(
    params: {
      type?: "all" | "resume" | "portfolio";
      search?: string;
      category?: string;
      tier?: string;
      status?: string;
    } = {},
  ): Promise<AdminTemplatesListResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminTemplatesListResponse>>("/admin/templates", { params });
    return res.data.data;
  },

  async uploadTemplatePreview(file: File): Promise<string> {
    const formData = new FormData();
    formData.append("preview", file);
    const res = await apiClient.post<ApiEnvelope<{ previewImage: string }>>(
      "/admin/templates/upload-preview",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data.data.previewImage;
  },

  async createTemplate(payload: {
    slug: string;
    type: "resume" | "portfolio";
    name: string;
    description?: string;
    category?: string;
    baseRendererId: string;
    previewImage?: string;
    tier?: "free" | "premium";
    isActive?: boolean;
    isDefault?: boolean;
    sortOrder?: number;
    badge?: string;
    idealFor?: string;
    features?: string[];
    designTokens?: TemplateDesignTokens;
  }): Promise<AdminTemplateRecord> {
    const res = await apiClient.post<ApiEnvelope<{ template: AdminTemplateRecord }>>("/admin/templates", payload);
    return res.data.data.template;
  },

  async updateTemplate(
    id: string,
    payload: Partial<{
      name: string;
      description: string;
      category: string;
      baseRendererId: string;
      previewImage: string;
      tier: "free" | "premium";
      isActive: boolean;
      isDefault: boolean;
      sortOrder: number;
      badge: string;
      idealFor: string;
      features: string[];
      designTokens: TemplateDesignTokens;
    }>,
  ): Promise<AdminTemplateRecord> {
    const res = await apiClient.patch<ApiEnvelope<{ template: AdminTemplateRecord }>>(
      `/admin/templates/${id}`,
      payload,
    );
    return res.data.data.template;
  },

  async reorderTemplates(type: "resume" | "portfolio", orderedIds: string[]): Promise<AdminTemplatesListResponse> {
    const res = await apiClient.patch<ApiEnvelope<AdminTemplatesListResponse>>("/admin/templates/reorder", {
      type,
      orderedIds,
    });
    return res.data.data;
  },

  async setDefaultTemplate(id: string): Promise<AdminTemplateRecord> {
    const res = await apiClient.post<ApiEnvelope<{ template: AdminTemplateRecord }>>(
      `/admin/templates/${id}/set-default`,
    );
    return res.data.data.template;
  },

  async deleteTemplate(
    id: string,
    migrateToSlug?: string,
  ): Promise<{ deletedId: string; deletedSlug: string; migratedCount: number; migratedTo: string | null }> {
    const res = await apiClient.delete<
      ApiEnvelope<{ deletedId: string; deletedSlug: string; migratedCount: number; migratedTo: string | null }>
    >(`/admin/templates/${id}`, {
      data: migrateToSlug ? { migrateToSlug } : undefined,
    });
    return res.data.data;
  },

  async getAiUsage() {
    const res = await apiClient.get<
      ApiEnvelope<{
        aiConfigured: boolean;
        activeModel: string;
        optimizationCount: number;
        operationBreakdown: Array<{ operation: string; count: number; creditsCharged: number }>;
        recentTransactions: Array<{
          id: string;
          operation: string;
          status: string;
          creditsCharged: number;
          description: string;
          userEmail: string;
          createdAt: string;
        }>;
      }>
    >("/admin/ai-usage");
    return res.data.data;
  },

  async getSubscriptions() {
    const res = await apiClient.get<
      ApiEnvelope<{
        billingConfigured: boolean;
        planLabel: string;
        totalTransactions: number;
        features: Array<{
          id: string;
          label: string;
          access: string;
          creditsRequired: number;
          rateLimit: string;
          whatYouReceive: string;
          exportRestriction: string;
        }>;
      }>
    >("/admin/subscriptions");
    return res.data.data;
  },

  async getAnalytics() {
    const res = await apiClient.get<
      ApiEnvelope<{
        usersByRole: Array<{ role: string; count: number }>;
        newUsersLast7Days: number;
        averageAtsScore: number | null;
        totalAtsScans: number;
      }>
    >("/admin/analytics");
    return res.data.data;
  },

  async listSupport(params: { status?: string; page?: number; limit?: number } = {}) {
    const res = await apiClient.get<ApiEnvelope<{ messages: AdminSupportTicket[]; pagination: PaginationMeta }>>(
      "/admin/support",
      { params },
    );
    return res.data.data;
  },

  async updateSupport(id: string, payload: { status: AdminSupportTicket["status"]; adminNotes?: string }) {
    const res = await apiClient.patch<ApiEnvelope<{ ticket: AdminSupportTicket }>>(`/admin/support/${id}`, payload);
    return res.data.data.ticket;
  },

  async getSettings() {
    const res = await apiClient.get<
      ApiEnvelope<{
        settings: {
          nodeEnv: string;
          requireAuth: boolean;
          billingConfigured: boolean;
          geminiConfigured: boolean;
          geminiModel: string;
          rateLimits: Record<string, { windowMs: number; max: number }>;
          lockoutPolicy: { MAX_FAILED_ATTEMPTS: number; LOCK_WINDOW_MS: number };
          availableRoles: UserRole[];
          rolePermissions: Record<string, string[]>;
        };
      }>
    >("/admin/settings");
    return res.data.data.settings;
  },

  async listAuditLogs(params: { action?: string; search?: string; page?: number; limit?: number } = {}) {
    const res = await apiClient.get<
      ApiEnvelope<{
        logs: AdminAuditLogRecord[];
        actions: string[];
        pagination: PaginationMeta;
      }>
    >("/admin/audit-logs", { params });
    return res.data.data;
  },
};
