import { apiClient, setAuthToken } from "./client";
import type {
  ApiEnvelope,
  GithubReadme,
  LoginInput,
  ParsedResumeData,
  ResumeCustomization,
  User,
  UserRole,
} from "@/types";
import type { Portfolio } from "@/types/portfolio";

export interface AdminAuthSession {
  user: User;
  permissions: string[];
  token?: string;
}

export type AuditStatus = "success" | "failure" | "denied";

export interface AdminAuditLogRecord {
  _id: string;
  adminId?: string;
  actor?: string | null;
  actorName?: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  status: AuditStatus;
  targetType: string;
  targetId: string;
  summary: string;
  metadata?: Record<string, unknown> | null;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

export interface AdminSystemSettingsResponse {
  settings: {
    branding: {
      appName: string;
      appTagline: string;
      logoUrl: string;
      faviconUrl: string;
    };
    maintenanceMode: boolean;
    maintenanceMessage: string;
    registrationEnabled: boolean;
    allowGoogleSignUp: boolean;
    featureFlags: {
      aiResumeBuilder: boolean;
      atsChecker: boolean;
      aiOptimization: boolean;
      portfolioBuilder: boolean;
      githubReadmeGenerator: boolean;
      publicBlog: boolean;
    };
    updatedAt: string | null;
  };
  templates: {
    defaultResumeTemplateSlug: string;
    defaultPortfolioTemplateSlug: string;
    resumeTemplates: Array<{ id: string; slug: string; name: string; tier: string; category: string; isDefault: boolean }>;
    portfolioTemplates: Array<{ id: string; slug: string; name: string; tier: string; category: string; isDefault: boolean }>;
  };
  aiLimits: {
    activeModel: string;
    supportedModels: string[];
    globalDailyLimit: number | null;
    globalMonthlyLimit: number | null;
    defaultUserDailyLimit: number | null;
    defaultUserMonthlyLimit: number | null;
    perUserRateLimitPerMin: number;
  };
  integrations: {
    email: { configured: boolean; provider: string; note: string };
    gemini: { configured: boolean; activeModel: string; maskedKey: string };
    storage: { configured: boolean; provider: string; cloudName: string };
  };
  nodeEnv: string;
  requireAuth: boolean;
  billingConfigured: boolean;
  geminiConfigured: boolean;
  geminiModel: string;
  rateLimits: Record<string, { windowMs: number; max: number }>;
  lockoutPolicy: { MAX_FAILED_ATTEMPTS: number; LOCK_WINDOW_MS: number };
  availableRoles: UserRole[];
  rolePermissions: Record<string, string[]>;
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
    status?: string;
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
  readmes: Array<{
    id: string;
    title: string;
    template: string;
    status: string;
    sourceOption: string;
    githubUsername: string;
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
  previewDocument?: {
    _id: string;
    fileName: string;
    template: string;
    customization?: ResumeCustomization;
    parsedData: ParsedResumeData;
  };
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
  previewPortfolio?: Portfolio;
}

export interface AdminReadmeListItem {
  id: string;
  title: string;
  template: string;
  status: "draft" | "published";
  sourceOption: string;
  githubUsername: string;
  owner: AdminContentOwner | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReadmeListResponse {
  items: AdminReadmeListItem[];
  summary: {
    totalAll: number;
    publishedCount: number;
    draftCount: number;
    templateOptions: string[];
  };
  pagination: PaginationMeta;
}

export interface AdminReadmeDetailsResponse {
  metadata: {
    id: string;
    title: string;
    template: string;
    status: "draft" | "published";
    sourceOption: string;
    githubUsername: string;
    sectionCount: number;
    contentLength: number;
    createdAt: string;
    updatedAt: string;
  };
  owner: AdminContentOwner | null;
  previewReadme: Partial<GithubReadme> & { _id: string; userId?: string };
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

export type AiFeatureKey =
  | "resume_generation"
  | "jd_tailoring"
  | "content_improvement"
  | "portfolio_generation"
  | "ai_suggestions"
  | "readme_generation"
  | "health_ping";

export interface AiControlConfigDto {
  activeModel: string;
  enabledFeatures: {
    resume_generation: boolean;
    jd_tailoring: boolean;
    content_improvement: boolean;
    portfolio_generation: boolean;
    ai_suggestions: boolean;
    readme_generation: boolean;
  };
  globalDailyLimit: number | null;
  globalMonthlyLimit: number | null;
  defaultUserDailyLimit: number | null;
  defaultUserMonthlyLimit: number | null;
  perUserRateLimitPerMin: number;
  updatedAt: string | null;
}

export interface AiRequestHistoryItem {
  id: string;
  user: { id: string; name: string; email: string } | null;
  feature: AiFeatureKey;
  model: string;
  status: "success" | "error" | "blocked";
  errorCategory: string;
  httpStatus: number | null;
  durationMs: number;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  tokensExposed: boolean;
  createdAt: string;
}

export interface AiUserOverrideRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  aiLimits: {
    dailyLimit: number | null;
    monthlyLimit: number | null;
    isAiBlocked: boolean;
    note: string;
  };
}

export interface AdminAiMonitoringResponse {
  provider: {
    configured: boolean;
    maskedKey: string;
    activeModel: string;
    supportedModels: string[];
  };
  overview: {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    blockedRequests: number;
    dailyRequests: number;
    monthlyRequests: number;
    averageDurationMs: number;
    errorRatePercent: number;
    tokenUsage: {
      requestsWithTokens: number;
      promptTokens: number | null;
      completionTokens: number | null;
      totalTokens: number | null;
    };
  };
  featureBreakdown: Array<{
    feature: AiFeatureKey;
    total: number;
    success: number;
    error: number;
    blocked: number;
    avgDurationMs: number;
    totalTokens: number | null;
  }>;
  errorBreakdown: Array<{
    errorCategory: string;
    count: number;
    lastOccurredAt: string;
  }>;
  dailySeries: Array<{
    date: string;
    total: number;
    success: number;
    error: number;
  }>;
  config: AiControlConfigDto;
  history: AiRequestHistoryItem[];
  pagination: PaginationMeta;
  userOverrides: AiUserOverrideRecord[];
}

export type SubscriptionPlanTier = "free" | "premium";
export type SubscriptionCurrency = "USD" | "INR" | "EUR" | "GBP";
export type BillingIntervalOption = "monthly" | "yearly";
export type SubscriberStatus = "active" | "trialing" | "past_due" | "canceled" | "expired" | "inactive";
export type SubscriberInterval = "free" | "monthly" | "yearly" | "manual";

export interface SubscriptionPlanDto {
  id: string;
  slug: string;
  name: string;
  description: string;
  tier: SubscriptionPlanTier;
  pricing: {
    currency: SubscriptionCurrency;
    monthlyPriceCents: number;
    yearlyPriceCents: number;
    billingIntervals: BillingIntervalOption[];
  };
  limits: {
    maxResumes: number | null;
    maxPortfolios: number | null;
    aiDailyLimit: number | null;
    aiMonthlyLimit: number | null;
    allowPremiumTemplates: boolean;
    allowedExports: {
      pdf: boolean;
      docx: boolean;
      portfolioSource: boolean;
      portfolioStatic: boolean;
    };
  };
  features: string[];
  badge: string;
  isActive: boolean;
  isDefault: boolean;
  isBuiltIn: boolean;
  sortOrder: number;
  subscriberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSubscriberRecord {
  id: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    isActive: boolean;
  } | null;
  planId: string | null;
  planSlug: string;
  planName: string;
  planTier: SubscriptionPlanTier;
  status: SubscriberStatus;
  billingInterval: SubscriberInterval;
  startsAt: string;
  expiresAt: string | null;
  canceledAt: string | null;
  assignmentSource: "system_default" | "admin_assigned" | "gateway_webhook";
  adminNote: string;
  usage: {
    resumesCount: number;
    portfoliosCount: number;
  };
  updatedAt: string;
}

export interface AdminPaymentTransactionRecord {
  id: string;
  user: { id: string; name: string; email: string } | null;
  planSlug: string;
  provider: string;
  externalPaymentId: string;
  amountCents: number;
  currency: string;
  billingInterval: string;
  status: "succeeded" | "failed" | "pending" | "refunded";
  failureCode: string;
  failureMessage: string;
  occurredAt: string;
}

export interface AdminSubscriptionsResponse {
  billingConfigured: boolean;
  paymentGateway: {
    configured: boolean;
    provider: string | null;
    label: string;
    note: string;
  };
  planLabel: string;
  overview: {
    totalPlans: number;
    activePlans: number;
    totalRegisteredUsers: number;
    assignedSubscriptions: number;
    activeSubscribers: number;
    freePlanUsers: number;
    premiumSubscribers: number;
    expiringSoonCount: number;
    failedPaymentsCount: number;
    totalPaymentTransactions: number;
    totalUsageTransactions: number;
  };
  plans: SubscriptionPlanDto[];
  subscribers: AdminSubscriberRecord[];
  subscribersPagination: PaginationMeta;
  transactions: AdminPaymentTransactionRecord[];
  transactionsPagination: PaginationMeta;
  features: Array<{
    id: string;
    label: string;
    access: string;
    creditsRequired: number;
    rateLimit: string;
    whatYouReceive: string;
    exportRestriction: string;
  }>;
}

export type AnalyticsDatePreset = "today" | "7d" | "30d" | "90d" | "custom";
export type AnalyticsRecordType = "users" | "generations" | "ai_requests" | "subscriptions" | "transactions";
export type AnalyticsExportSection =
  | "summary"
  | "templates"
  | "features"
  | "users"
  | "generations"
  | "ai_requests"
  | "subscriptions"
  | "transactions";

export interface AnalyticsDeltaMetric {
  previous: number;
  changePercent: number | null;
}

export interface AdminAnalyticsResponse {
  period: {
    preset: AnalyticsDatePreset;
    fromIso: string;
    toIso: string;
    dayCount: number;
  };
  userAnalytics: {
    totalUsers: number;
    enabledUsers: number;
    totalSuspendedUsers: number;
    newRegistrations: number;
    activeUsersInPeriod: number;
    suspensionsInPeriod: number;
    retention: {
      eligibleCohortCount: number;
      retainedCount: number;
      retentionRatePercent: number | null;
    };
    usersByRole: Array<{ role: UserRole; count: number }>;
  };
  productAnalytics: {
    resumesGenerated: number;
    portfoliosGenerated: number;
    atsScansInPeriod: number;
    averageAtsScore: number | null;
    generationSuccessRate: {
      completedCount: number;
      failedCount: number;
      successRatePercent: number | null;
    };
    mostPopularTemplates: {
      resume: Array<{ slug: string; count: number }>;
      portfolio: Array<{ slug: string; count: number }>;
    };
    mostUsedFeatures: Array<{
      operation: string;
      total: number;
      completed: number;
      cached: number;
      failed: number;
      blocked: number;
    }>;
  };
  aiAnalytics: {
    totalGeminiRequests: number;
    successfulRequests: number;
    failedRequests: number;
    blockedRequests: number;
    errorRatePercent: number;
    averageResponseMs: number;
    tokenUsage: {
      requestsWithTokens: number;
      promptTokens: number | null;
      completionTokens: number | null;
      totalTokens: number | null;
    };
    featureUsage: Array<{
      feature: string;
      total: number;
      success: number;
      failed: number;
      blocked: number;
      avgDurationMs: number;
      totalTokens: number | null;
    }>;
  };
  businessAnalytics: {
    gatewayConfigured: boolean;
    gatewayLabel: string;
    subscriptionStats: {
      active: number;
      trialing: number;
      pastDue: number;
      canceled: number;
      expired: number;
      inactive: number;
      byPlan: Array<{
        planSlug: string;
        planName: string;
        tier: SubscriptionPlanTier;
        subscribers: number;
      }>;
    };
    freeVsPremiumUsers: {
      freeUsers: number;
      premiumUsers: number;
      freePercent: number;
      premiumPercent: number;
    };
    revenue: {
      hasRealPayments: boolean;
      byCurrency: Array<{
        currency: string;
        amountCents: number;
        transactionCount: number;
      }>;
      failedPaymentsInPeriod: number;
    };
  };
  charts: {
    userRegistrations: AdminTimeSeriesPoint[];
    resumesGenerated: AdminTimeSeriesPoint[];
    portfoliosGenerated: AdminTimeSeriesPoint[];
    aiRequests: AdminTimeSeriesPoint[];
    revenueEvents: AdminTimeSeriesPoint[];
  };
  comparison: {
    previousPeriod: { fromIso: string; toIso: string };
    deltas: {
      newRegistrations: AnalyticsDeltaMetric;
      activeUsersInPeriod: AnalyticsDeltaMetric;
      suspensionsInPeriod: AnalyticsDeltaMetric;
      resumesGenerated: AnalyticsDeltaMetric;
      portfoliosGenerated: AnalyticsDeltaMetric;
      aiTotalRequests: AnalyticsDeltaMetric;
      aiFailedRequests: AnalyticsDeltaMetric;
      revenueCents: AnalyticsDeltaMetric;
    };
    series: {
      userRegistrations: AdminTimeSeriesPoint[];
      resumesGenerated: AdminTimeSeriesPoint[];
      portfoliosGenerated: AdminTimeSeriesPoint[];
      aiRequests: AdminTimeSeriesPoint[];
    };
  } | null;
  records: Array<{
    id: string;
    primary: string;
    secondary: string;
    status: string;
    meta: string;
    createdAt: string;
  }>;
  recordsType: AnalyticsRecordType;
  recordsPagination: PaginationMeta;
}

export type SupportCategory = "feedback" | "bug_report" | "feature_request" | "support_request";
export type SupportStatus = "open" | "in_progress" | "waiting_for_user" | "resolved" | "closed";
export type SupportPriority = "low" | "medium" | "high" | "urgent";

export interface SupportInternalNote {
  _id: string;
  author?: string | null;
  authorName: string;
  authorEmail: string;
  authorRole: string;
  body: string;
  createdAt: string;
}

export interface SupportTicketReply {
  _id: string;
  author?: string | null;
  authorName: string;
  authorEmail: string;
  authorRole: string;
  message: string;
  deliveryStatus: "in_app_only" | "email_not_configured" | "email_sent";
  deliveryDetail?: string;
  createdAt: string;
}

export interface SupportResolutionEntry {
  _id: string;
  action: string;
  summary: string;
  actor?: string | null;
  actorEmail: string;
  actorRole: string;
  previousStatus?: string;
  newStatus?: string;
  previousPriority?: string;
  newPriority?: string;
  assignedToEmail?: string;
  createdAt: string;
}

export interface SupportAssociatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  planTier: "free" | "pro" | "enterprise";
  isActive: boolean;
  lastActiveAt: string | null;
  createdAt: string;
  resumeCount?: number;
  portfolioCount?: number;
}

export interface AdminSupportTicket {
  _id: string;
  referenceId: string;
  user?: string | null;
  name: string;
  email: string;
  category: SupportCategory;
  source?: "contact_page" | "app_support";
  topic: string;
  subject: string;
  message: string;
  status: SupportStatus;
  rawStatus?: string;
  priority: SupportPriority;
  assignedTo?: { _id: string; name: string; email: string; role: UserRole } | null;
  assignedAt?: string | null;
  adminNotes?: string;
  internalNotes: SupportInternalNote[];
  replies: SupportTicketReply[];
  resolutionHistory: SupportResolutionEntry[];
  associatedUser: SupportAssociatedUser | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  resolvedBy?: { _id?: string; name: string; email: string; role?: string } | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminSupportStats {
  total: number;
  open: number;
  inProgress: number;
  waitingForUser: number;
  resolved: number;
  closed: number;
  unassignedActive: number;
  urgentOrHigh: number;
  categoryCounts: Record<SupportCategory, number>;
  priorityCounts: Record<SupportPriority, number>;
  unreadSupportNotifications: number;
}

export interface AdminSupportListResponse {
  tickets: AdminSupportTicket[];
  messages: AdminSupportTicket[];
  stats: AdminSupportStats;
  admins: Array<{ id: string; name: string; email: string; role: UserRole }>;
  emailIntegration: {
    configured: boolean;
    provider: string;
    note: string;
  };
  pagination: PaginationMeta;
}

export const adminApi = {
  async login(payload: LoginInput): Promise<AdminAuthSession> {
    const res = await apiClient.post<ApiEnvelope<AdminAuthSession>>("/admin/auth/login", payload);
    if (res.data.data.token) setAuthToken(res.data.data.token);
    return res.data.data;
  },

  async googleLogin(credential: string): Promise<AdminAuthSession> {
    const res = await apiClient.post<ApiEnvelope<AdminAuthSession>>("/admin/auth/google", { credential });
    if (res.data.data.token) setAuthToken(res.data.data.token);
    return res.data.data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post("/admin/auth/logout");
    } finally {
      setAuthToken(null);
    }
  },

  async logoutAll(): Promise<void> {
    try {
      await apiClient.post("/admin/auth/logout-all");
    } finally {
      setAuthToken(null);
    }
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

  async listReadmes(
    params: { search?: string; status?: string; template?: string; page?: number; limit?: number } = {},
  ): Promise<AdminReadmeListResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminReadmeListResponse>>("/admin/readmes", { params });
    return res.data.data;
  },

  async getReadmeDetails(readmeId: string): Promise<AdminReadmeDetailsResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminReadmeDetailsResponse>>(`/admin/readmes/${readmeId}`);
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

  async getAiUsage(
    params: {
      feature?: string;
      status?: string;
      errorCategory?: string;
      search?: string;
      fromDate?: string;
      toDate?: string;
      page?: number;
      limit?: number;
    } = {},
  ): Promise<AdminAiMonitoringResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminAiMonitoringResponse>>("/admin/ai-usage", { params });
    return res.data.data;
  },

  async updateAiConfig(payload: {
    activeModel?: string;
    enabledFeatures?: Partial<AiControlConfigDto["enabledFeatures"]>;
    globalDailyLimit?: number | null;
    globalMonthlyLimit?: number | null;
    defaultUserDailyLimit?: number | null;
    defaultUserMonthlyLimit?: number | null;
    perUserRateLimitPerMin?: number;
  }): Promise<AiControlConfigDto> {
    const res = await apiClient.patch<ApiEnvelope<{ config: AiControlConfigDto }>>("/admin/ai-usage/config", payload);
    return res.data.data.config;
  },

  async updateUserAiLimits(
    userId: string,
    payload: {
      dailyLimit?: number | null;
      monthlyLimit?: number | null;
      isAiBlocked?: boolean;
      note?: string;
    },
  ): Promise<AiUserOverrideRecord> {
    const res = await apiClient.patch<ApiEnvelope<{ user: AiUserOverrideRecord }>>(
      `/admin/ai-usage/users/${userId}/limits`,
      payload,
    );
    return res.data.data.user;
  },

  async pingAiProvider(): Promise<{
    ok: boolean;
    provider: string;
    model: string;
    latencyMs: number;
    sample?: string;
    error?: string;
  }> {
    const res = await apiClient.post<
      ApiEnvelope<{
        ok: boolean;
        provider: string;
        model: string;
        latencyMs: number;
        sample?: string;
        error?: string;
      }>
    >("/admin/ai-usage/ping");
    return res.data.data;
  },

  async getSubscriptions(params: {
    search?: string;
    planSlug?: string;
    subStatus?: string;
    txStatus?: string;
    subPage?: number;
    subLimit?: number;
    txPage?: number;
    txLimit?: number;
  } = {}) {
    const res = await apiClient.get<ApiEnvelope<AdminSubscriptionsResponse>>("/admin/subscriptions", {
      params,
    });
    return res.data.data;
  },

  async createSubscriptionPlan(payload: {
    slug: string;
    name: string;
    description?: string;
    tier: SubscriptionPlanTier;
    pricing: {
      currency: SubscriptionCurrency;
      monthlyPriceCents: number;
      yearlyPriceCents: number;
      billingIntervals: BillingIntervalOption[];
    };
    limits: {
      maxResumes: number | null;
      maxPortfolios: number | null;
      aiDailyLimit: number | null;
      aiMonthlyLimit: number | null;
      allowPremiumTemplates: boolean;
      allowedExports?: {
        pdf?: boolean;
        docx?: boolean;
        portfolioSource?: boolean;
        portfolioStatic?: boolean;
      };
    };
    features?: string[];
    badge?: string;
    isActive?: boolean;
    isDefault?: boolean;
    sortOrder?: number;
  }) {
    const res = await apiClient.post<ApiEnvelope<{ plan: SubscriptionPlanDto }>>("/admin/subscriptions/plans", payload);
    return res.data.data.plan;
  },

  async updateSubscriptionPlan(
    planId: string,
    payload: {
      name?: string;
      description?: string;
      tier?: SubscriptionPlanTier;
      pricing?: Partial<{
        currency: SubscriptionCurrency;
        monthlyPriceCents: number;
        yearlyPriceCents: number;
        billingIntervals: BillingIntervalOption[];
      }>;
      limits?: {
        maxResumes?: number | null;
        maxPortfolios?: number | null;
        aiDailyLimit?: number | null;
        aiMonthlyLimit?: number | null;
        allowPremiumTemplates?: boolean;
        allowedExports?: {
          pdf?: boolean;
          docx?: boolean;
          portfolioSource?: boolean;
          portfolioStatic?: boolean;
        };
      };
      features?: string[];
      badge?: string;
      isActive?: boolean;
      isDefault?: boolean;
      sortOrder?: number;
    },
  ) {
    const res = await apiClient.patch<ApiEnvelope<{ plan: SubscriptionPlanDto }>>(
      `/admin/subscriptions/plans/${planId}`,
      payload,
    );
    return res.data.data.plan;
  },

  async deleteSubscriptionPlan(planId: string) {
    const res = await apiClient.delete<ApiEnvelope<{ id: string; slug: string }>>(
      `/admin/subscriptions/plans/${planId}`,
    );
    return res.data.data;
  },

  async upsertUserSubscription(
    userId: string,
    payload: {
      planId?: string;
      planSlug?: string;
      status: SubscriberStatus;
      billingInterval: SubscriberInterval;
      startsAt?: string;
      expiresAt?: string | null;
      adminNote?: string;
    },
  ) {
    const res = await apiClient.patch<ApiEnvelope<{ subscription: Record<string, unknown> }>>(
      `/admin/subscriptions/subscribers/${userId}`,
      payload,
    );
    return res.data.data.subscription;
  },

  async getAnalytics(params: {
    preset?: AnalyticsDatePreset;
    fromDate?: string;
    toDate?: string;
    compare?: boolean;
    recordType?: AnalyticsRecordType;
    page?: number;
    limit?: number;
  } = {}) {
    const res = await apiClient.get<ApiEnvelope<AdminAnalyticsResponse>>("/admin/analytics", {
      params,
    });
    return res.data.data;
  },

  async exportAnalyticsReport(params: {
    preset?: AnalyticsDatePreset;
    fromDate?: string;
    toDate?: string;
    section?: AnalyticsExportSection;
    format?: "csv" | "json";
  }) {
    const res = await apiClient.get<Blob>("/admin/analytics/export", {
      params,
      responseType: "blob",
    });
    return res.data;
  },

  async listSupport(
    params: {
      search?: string;
      category?: string;
      status?: string;
      priority?: string;
      assignedTo?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    const res = await apiClient.get<ApiEnvelope<AdminSupportListResponse>>("/admin/support", { params });
    return res.data.data;
  },

  async getSupportTicket(id: string) {
    const res = await apiClient.get<ApiEnvelope<{ ticket: AdminSupportTicket }>>(`/admin/support/${id}`);
    return res.data.data.ticket;
  },

  async updateSupport(
    id: string,
    payload: {
      status?: SupportStatus;
      priority?: SupportPriority;
      assignedTo?: string | null;
      adminNotes?: string;
      resolutionSummary?: string;
    },
  ) {
    const res = await apiClient.patch<ApiEnvelope<{ ticket: AdminSupportTicket }>>(`/admin/support/${id}`, payload);
    return res.data.data.ticket;
  },

  async addSupportNote(id: string, body: string) {
    const res = await apiClient.post<ApiEnvelope<{ ticket: AdminSupportTicket }>>(`/admin/support/${id}/notes`, {
      body,
    });
    return res.data.data.ticket;
  },

  async replySupportTicket(id: string, payload: { message: string; nextStatus?: SupportStatus }) {
    const res = await apiClient.post<ApiEnvelope<{ ticket: AdminSupportTicket }>>(
      `/admin/support/${id}/reply`,
      payload,
    );
    return res.data.data.ticket;
  },

  async getSettings(): Promise<AdminSystemSettingsResponse> {
    const res = await apiClient.get<ApiEnvelope<{ settings: AdminSystemSettingsResponse }>>("/admin/settings");
    return res.data.data.settings;
  },

  async updateSettings(payload: {
    branding?: Partial<AdminSystemSettingsResponse["settings"]["branding"]>;
    maintenanceMode?: boolean;
    maintenanceMessage?: string;
    registrationEnabled?: boolean;
    allowGoogleSignUp?: boolean;
    featureFlags?: Partial<AdminSystemSettingsResponse["settings"]["featureFlags"]>;
    defaultResumeTemplateSlug?: string;
    defaultPortfolioTemplateSlug?: string;
    aiLimits?: Partial<Omit<AdminSystemSettingsResponse["aiLimits"], "supportedModels">>;
  }): Promise<AdminSystemSettingsResponse> {
    const res = await apiClient.patch<ApiEnvelope<{ settings: AdminSystemSettingsResponse }>>("/admin/settings", payload);
    return res.data.data.settings;
  },

  async uploadSettingsAsset(file: File, assetType: "logo" | "favicon") {
    const form = new FormData();
    form.append("image", file);
    form.append("assetType", assetType);
    const res = await apiClient.post<ApiEnvelope<{ url: string; storage: string; assetType: string }>>(
      "/admin/settings/upload-asset",
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data.data;
  },

  async listAuditLogs(
    params: {
      action?: string;
      status?: string;
      targetType?: string;
      fromDate?: string;
      toDate?: string;
      search?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    const res = await apiClient.get<
      ApiEnvelope<{
        logs: AdminAuditLogRecord[];
        actions: string[];
        targetTypes: string[];
        stats: {
          totalAll: number;
          successCount: number;
          failureCount: number;
          deniedCount: number;
        };
        pagination: PaginationMeta;
      }>
    >("/admin/audit-logs", { params });
    return res.data.data;
  },

  async exportAuditLogs(
    params: {
      action?: string;
      status?: string;
      targetType?: string;
      fromDate?: string;
      toDate?: string;
      search?: string;
      format?: "csv" | "json";
    } = {},
  ) {
    const res = await apiClient.get<Blob>("/admin/audit-logs/export", {
      params,
      responseType: "blob",
    });
    return res.data;
  },
};
