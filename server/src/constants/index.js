export const ROLES = Object.freeze({
  USER: "user",
  ADMIN: "admin",
  SUPER_ADMIN: "super_admin",
  SUPPORT_ADMIN: "support_admin",
  CONTENT_MANAGER: "content_manager",
});

/** Staff roles authorized to authenticate into the Admin Panel. */
export const ADMIN_ROLES = Object.freeze([
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN,
  ROLES.SUPPORT_ADMIN,
  ROLES.CONTENT_MANAGER,
]);

/** Only these verified emails are permitted to authenticate or access the Admin Control Plane. */
export const ADMIN_GOOGLE_ALLOWED_EMAILS = Object.freeze(
  (process.env.ADMIN_ALLOWED_EMAILS || process.env.ADMIN_GOOGLE_ALLOWED_EMAILS || "sunilkumar25@navgurukul.org")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);

export const ADMIN_ALLOWED_EMAILS = ADMIN_GOOGLE_ALLOWED_EMAILS;

export function isAllowedAdminEmail(email) {
  return Boolean(email && ADMIN_ALLOWED_EMAILS.includes(String(email).trim().toLowerCase()));
}

export const PLAN_TIERS = Object.freeze(["free", "pro", "enterprise"]);

/** Fine-grained backend-enforced permissions mapped by role. */
export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.USER]: [],
  [ROLES.SUPER_ADMIN]: [
    "dashboard:read",
    "users:read",
    "users:edit",
    "users:suspend",
    "users:role",
    "users:delete",
    "resumes:read",
    "resumes:moderate",
    "portfolios:read",
    "portfolios:moderate",
    "templates:read",
    "templates:manage",
    "ai_usage:read",
    "ai_usage:manage",
    "subscriptions:read",
    "subscriptions:manage",
    "analytics:read",
    "support:manage",
    "content:manage",
    "settings:read",
    "settings:manage",
    "audit:read",
  ],
  [ROLES.ADMIN]: [
    "dashboard:read",
    "users:read",
    "users:edit",
    "users:suspend",
    "resumes:read",
    "resumes:moderate",
    "portfolios:read",
    "portfolios:moderate",
    "templates:read",
    "templates:manage",
    "ai_usage:read",
    "ai_usage:manage",
    "subscriptions:read",
    "subscriptions:manage",
    "analytics:read",
    "support:manage",
    "content:manage",
    "audit:read",
  ],
  [ROLES.SUPPORT_ADMIN]: [
    "dashboard:read",
    "users:read",
    "resumes:read",
    "portfolios:read",
    "support:manage",
  ],
  [ROLES.CONTENT_MANAGER]: [
    "dashboard:read",
    "templates:read",
    "templates:manage",
    "content:manage",
  ],
});

/**
 * Require authentication by default (set REQUIRE_AUTH=false to disable temporarily).
 */
export const REQUIRE_AUTH = process.env.REQUIRE_AUTH !== "false";
export const GUEST_EXPLORER_EMAIL = "guest@resumebuddy.app";

export const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  LOCKED: 423,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
});

export const RATE_LIMITS = Object.freeze({
  GLOBAL: { windowMs: 15 * 60 * 1000, max: 300 },
  AUTH: { windowMs: 15 * 60 * 1000, max: 50 },
  PASSWORD_RESET: { windowMs: 15 * 60 * 1000, max: 5 },
  ADMIN_AUTH: { windowMs: 15 * 60 * 1000, max: 15 },
  AI: { windowMs: 60 * 1000, max: 20 },
});

export const ADMIN_LOCKOUT = Object.freeze({
  MAX_FAILED_ATTEMPTS: 5,
  LOCK_WINDOW_MS: 15 * 60 * 1000,
});

export const STORAGE_LIMITS = Object.freeze({
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10 MB
  ALLOWED_MIME: ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
});

/**
 * Billing & credit policy configuration.
 * Currently false because no payment gateway, paid plans, or credit limits
 * are configured in this project.
 */
export const BILLING_CONFIGURED = false;
