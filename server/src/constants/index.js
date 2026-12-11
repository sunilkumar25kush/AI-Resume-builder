export const ROLES = Object.freeze({
  USER: "user",
  ADMIN: "admin",
});

/**
 * Temporarily disabled so visitors can explore all features without logging in.
 * Restore login enforcement by switching to `true` (or setting REQUIRE_AUTH=true).
 */
export const REQUIRE_AUTH = process.env.REQUIRE_AUTH === "true";
export const GUEST_EXPLORER_EMAIL = "guest@resumebuddy.app";

export const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
});

export const RATE_LIMITS = Object.freeze({
  GLOBAL: { windowMs: 15 * 60 * 1000, max: 300 },
  AUTH: { windowMs: 15 * 60 * 1000, max: 50 },
  AI: { windowMs: 60 * 1000, max: 20 },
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
