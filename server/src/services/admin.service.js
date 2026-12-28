import crypto from "node:crypto";

import { OAuth2Client } from "google-auth-library";
import mongoose from "mongoose";

import { env } from "../config/env.js";
import {
  ADMIN_GOOGLE_ALLOWED_EMAILS,
  ADMIN_LOCKOUT,
  ADMIN_ROLES,
  BILLING_CONFIGURED,
  GUEST_EXPLORER_EMAIL,
  HTTP_STATUS,
  RATE_LIMITS,
  REQUIRE_AUTH,
  ROLE_PERMISSIONS,
  ROLES,
} from "../constants/index.js";
import { AdminAuditLog } from "../models/AdminAuditLog.js";
import { BlogPost } from "../models/BlogPost.js";
import { ContactMessage } from "../models/ContactMessage.js";
import { GithubReadme } from "../models/GithubReadme.js";
import { JobDescription } from "../models/JobDescription.js";
import Notification from "../models/Notification.js";
import { Optimization } from "../models/Optimization.js";
import { Portfolio } from "../models/Portfolio.js";
import { Resume } from "../models/Resume.js";
import { ResumeVersion } from "../models/ResumeVersion.js";
import { UsageTransaction } from "../models/UsageTransaction.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken, verifyToken } from "../utils/token.js";
import { PORTFOLIO_TEMPLATES } from "../validations/portfolio.validation.js";
import { recordAuditLog } from "./auditLog.service.js";
import { FEATURE_PRICING_MATRIX } from "./billing.service.js";
import { geminiService } from "./ai/gemini.service.js";

const RESUME_TEMPLATE_SLUGS = [
  "classic-rose-serif",
  "navy-sidebar-timeline",
  "classic-ats-executive",
  "photo-header-split-timeline",
  "dense-analyst-serif",
  "right-sidebar-light",
  "banner-header",
  "compact-fresher-ats",
  "creative-blocks",
  "elegant-serif-gold",
];

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildDateRangeFilter(fromDate, toDate) {
  if (!fromDate && !toDate) return null;
  const range = {};
  if (fromDate) {
    const from = new Date(fromDate);
    if (!Number.isNaN(from.getTime())) range.$gte = from;
  }
  if (toDate) {
    const to = new Date(toDate);
    if (!Number.isNaN(to.getTime())) {
      to.setUTCHours(23, 59, 59, 999);
      range.$lte = to;
    }
  }
  return Object.keys(range).length > 0 ? range : null;
}

async function resolveMatchingOwnerIds(searchText) {
  const trimmed = String(searchText || "").trim();
  if (!trimmed) return [];
  const regex = new RegExp(escapeRegex(trimmed), "i");
  const or = [{ name: regex }, { email: regex }];
  if (mongoose.isValidObjectId(trimmed)) {
    or.push({ _id: new mongoose.Types.ObjectId(trimmed) });
  }
  const matched = await User.find({ $or: or }).select("_id").limit(100).lean();
  return matched.map((u) => u._id);
}

function sanitizeOwner(userDoc) {
  if (!userDoc) return null;
  return {
    id: String(userDoc._id),
    name: (userDoc.name || userDoc.email || "Unnamed User").trim(),
    email: userDoc.email || "",
    role: userDoc.role,
    isActive: userDoc.isActive !== false,
    planTier: userDoc.planTier || "free",
  };
}

function getPermissionsForRole(role) {
  return ROLE_PERMISSIONS[role] || [];
}

/**
 * Authenticates an authorized staff member into the Admin Panel,
 * enforces failed-attempt lockouts and active status, and logs all outcomes.
 */
export async function adminLogin({ email, password, req }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!ADMIN_GOOGLE_ALLOWED_EMAILS.includes(normalizedEmail)) {
    await recordAuditLog({
      req,
      actorEmail: normalizedEmail,
      actorRole: "unknown",
      action: "admin.login.denied",
      status: "denied",
      targetType: "auth",
      summary: `Blocked unauthorized email ${normalizedEmail} from Admin Console password login`,
    });
    throw ApiError.forbidden(
      "Admin Console login is restricted exclusively to sunilkumar25@navgurukul.org.",
    );
  }

  const user = await User.findOne({ email: normalizedEmail }).select(
    "+passwordHash +failedLoginAttempts +lockUntil",
  );

  if (!user) {
    await recordAuditLog({
      req,
      actorEmail: normalizedEmail,
      actorRole: "unknown",
      action: "admin.login.failed",
      targetType: "auth",
      summary: `Failed admin login attempt for unknown email ${normalizedEmail}`,
    });
    throw ApiError.unauthorized("Invalid administrator credentials");
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    const mins = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    await recordAuditLog({
      req,
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "admin.login.locked",
      targetType: "user",
      targetId: user._id,
      summary: `Blocked locked admin account login for ${user.email}`,
    });
    throw new ApiError(
      HTTP_STATUS.LOCKED,
      `Account temporarily locked after too many failed attempts. Retry in ${mins} minute${mins === 1 ? "" : "s"}.`,
    );
  }

  if (!user.passwordHash) {
    await recordAuditLog({
      req,
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "admin.login.failed",
      targetType: "user",
      targetId: user._id,
      summary: `Rejected OAuth-only account admin login without password for ${user.email}`,
    });
    throw ApiError.unauthorized("Invalid administrator credentials");
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    const nextAttempts = (user.failedLoginAttempts ?? 0) + 1;
    const shouldLock = nextAttempts >= ADMIN_LOCKOUT.MAX_FAILED_ATTEMPTS;
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          failedLoginAttempts: shouldLock ? 0 : nextAttempts,
          lockUntil: shouldLock ? new Date(Date.now() + ADMIN_LOCKOUT.LOCK_WINDOW_MS) : null,
        },
      },
    );

    await recordAuditLog({
      req,
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: shouldLock ? "admin.login.locked" : "admin.login.failed",
      targetType: "user",
      targetId: user._id,
      summary: shouldLock
        ? `Locked account ${user.email} after ${ADMIN_LOCKOUT.MAX_FAILED_ATTEMPTS} failed admin login attempts`
        : `Failed admin password attempt (${nextAttempts}/${ADMIN_LOCKOUT.MAX_FAILED_ATTEMPTS}) for ${user.email}`,
    });

    if (shouldLock) {
      throw new ApiError(
        HTTP_STATUS.LOCKED,
        "Account temporarily locked after 5 failed login attempts. Try again in 15 minutes.",
      );
    }
    throw ApiError.unauthorized("Invalid administrator credentials");
  }

  if (!user.isActive) {
    await recordAuditLog({
      req,
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "admin.login.denied",
      targetType: "user",
      targetId: user._id,
      summary: `Suspended account ${user.email} attempted admin sign-in`,
    });
    const detail = user.suspendedReason ? `: ${user.suspendedReason}` : "";
    throw ApiError.forbidden(`Account has been suspended${detail}`);
  }

  if (!ADMIN_ROLES.includes(user.role)) {
    await recordAuditLog({
      req,
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "admin.login.denied",
      targetType: "user",
      targetId: user._id,
      summary: `Standard user ${user.email} blocked from admin login`,
    });
    throw ApiError.forbidden("Your account does not have administrator privileges");
  }

  const now = new Date();
  const tokenVersion = user.tokenVersion ?? 0;
  await User.updateOne(
    { _id: user._id },
    { $set: { lastLoginAt: now, failedLoginAttempts: 0, lockUntil: null } },
  );
  user.lastLoginAt = now;

  const token = signToken({
    sub: user._id.toString(),
    role: user.role,
    tv: tokenVersion,
    admin: true,
  });

  await recordAuditLog({
    req,
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "admin.login.success",
    targetType: "user",
    targetId: user._id,
    summary: `Admin ${user.email} (${user.role}) signed in`,
  });

  return {
    user: user.toSafeJSON(),
    permissions: getPermissionsForRole(user.role),
    token,
  };
}

/**
 * Authenticates an authorized staff member via Google OAuth on /admin/login.
 * Strictly restricts Google Admin access to emails in ADMIN_GOOGLE_ALLOWED_EMAILS
 * (default: sunilkumar25@navgurukul.org) AND active DB staff accounts.
 */
export async function adminGoogleLogin({ credential, req }) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw ApiError.badRequest("Google Sign-In is not configured on the server");
  }

  const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (err) {
    await recordAuditLog({
      req,
      actorEmail: "unknown",
      actorRole: "unknown",
      action: "admin.login.google_failed",
      status: "failure",
      targetType: "auth",
      summary: `Invalid Google credential presented at /admin/login`,
    });
    throw ApiError.unauthorized(`Google verification failed: ${err?.message || "Invalid credential"}`);
  }

  if (!payload || !payload.email || payload.email_verified === false) {
    throw ApiError.unauthorized("Google account did not provide a verified email address");
  }

  const normalizedEmail = String(payload.email).trim().toLowerCase();

  // Strict single-Gmail allowlist enforcement
  if (!ADMIN_GOOGLE_ALLOWED_EMAILS.includes(normalizedEmail)) {
    await recordAuditLog({
      req,
      actorName: payload.name || normalizedEmail,
      actorEmail: normalizedEmail,
      actorRole: "unknown",
      action: "admin.login.google_denied",
      status: "denied",
      targetType: "auth",
      summary: `Blocked unauthorized Google account ${normalizedEmail} from Admin Console login`,
    });
    throw ApiError.forbidden(
      "Google login on the Admin Console is restricted exclusively to authorized administrator Gmail (sunilkumar25@navgurukul.org).",
    );
  }

  const user = await User.findOne({ email: normalizedEmail }).select("+lockUntil");
  if (!user) {
    await recordAuditLog({
      req,
      actorName: payload.name || normalizedEmail,
      actorEmail: normalizedEmail,
      actorRole: "unknown",
      action: "admin.login.google_denied",
      status: "denied",
      targetType: "user",
      summary: `Allowlisted email ${normalizedEmail} has no administrator account in database`,
    });
    throw ApiError.forbidden("No active administrator account found for this Gmail address");
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    const mins = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    await recordAuditLog({
      req,
      actor: user._id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: "admin.login.locked",
      status: "denied",
      targetType: "user",
      targetId: user._id,
      summary: `Blocked locked admin Google sign-in for ${user.email}`,
    });
    throw new ApiError(
      HTTP_STATUS.LOCKED,
      `Account temporarily locked. Retry in ${mins} minute${mins === 1 ? "" : "s"}.`,
    );
  }

  if (!user.isActive) {
    await recordAuditLog({
      req,
      actor: user._id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: "admin.login.denied",
      status: "denied",
      targetType: "user",
      targetId: user._id,
      summary: `Suspended account ${user.email} blocked from Admin Google sign-in`,
    });
    throw ApiError.forbidden("This administrator account has been suspended");
  }

  if (!ADMIN_ROLES.includes(user.role)) {
    await recordAuditLog({
      req,
      actor: user._id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: "admin.login.denied",
      status: "denied",
      targetType: "user",
      targetId: user._id,
      summary: `Non-admin user ${user.email} blocked from Admin Google sign-in`,
    });
    throw ApiError.forbidden("Your account does not have administrator privileges");
  }

  const now = new Date();
  const updates = { lastLoginAt: now, failedLoginAttempts: 0, lockUntil: null };
  if (!user.googleId && payload.sub) updates.googleId = payload.sub;
  if (!user.avatar && payload.picture) updates.avatar = payload.picture;

  await User.updateOne({ _id: user._id }, { $set: updates });
  user.lastLoginAt = now;
  if (updates.googleId) user.googleId = updates.googleId;
  if (updates.avatar) user.avatar = updates.avatar;

  const token = signToken({
    sub: user._id.toString(),
    role: user.role,
    tv: user.tokenVersion ?? 0,
    admin: true,
  });

  await recordAuditLog({
    req,
    actor: user._id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: "admin.login.google_success",
    status: "success",
    targetType: "user",
    targetId: user._id,
    summary: `Admin ${user.email} (${user.role}) signed in via Google OAuth`,
  });

  return {
    user: user.toSafeJSON(),
    permissions: getPermissionsForRole(user.role),
    token,
  };
}

/** Logs admin logout cleanly even if the session token is near expiry. */
export async function adminLogout({ req }) {
  try {
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    const token = req.cookies?.token || bearer;
    let actor = req.user || null;

    if (!actor && token) {
      try {
        const payload = verifyToken(token);
        actor = await User.findById(payload.sub);
      } catch {
        // Token already expired — still clear cookie and return 200
      }
    }

    if (actor) {
      await User.updateOne({ _id: actor._id }, { $set: { lastLogoutAt: new Date() } });
      await recordAuditLog({
        req,
        actor: actor._id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "admin.logout",
        targetType: "user",
        targetId: actor._id,
        summary: `Admin ${actor.email} signed out`,
      });
    }
  } catch (err) {
    console.error("[adminLogout] Non-fatal audit cleanup error:", err?.message || err);
  }
}

/** Revokes all active sessions for the signed-in admin by incrementing tokenVersion. */
export async function adminLogoutAll({ user, req }) {
  const updated = await User.findByIdAndUpdate(
    user._id,
    { $inc: { tokenVersion: 1 }, $set: { lastLogoutAt: new Date() } },
    { new: true },
  );

  await recordAuditLog({
    req,
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "admin.logout_all",
    targetType: "user",
    targetId: user._id,
    summary: `Admin ${user.email} revoked all active sessions`,
    metadata: { tokenVersion: updated?.tokenVersion ?? 1 },
  });
}

async function buildDailySeries(Model, match = {}, days = 14) {
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

  const rows = await Model.aggregate([
    { $match: { ...match, createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
        count: { $sum: 1 },
      },
    },
  ]);

  const countByDate = new Map(rows.map((r) => [r._id, r.count]));
  const points = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(startDate);
    d.setUTCDate(startDate.getUTCDate() + i);
    const isoDate = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    points.push({ date: isoDate, label, count: countByDate.get(isoDate) ?? 0 });
  }
  return points;
}

export async function getAdminOverview() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    adminStaffCount,
    totalResumes,
    totalPortfolios,
    publishedPortfolios,
    totalReadmes,
    totalOptimizations,
    aiUsageTransactions,
    publishedBlogPosts,
    openSupportCount,
    auditEventsToday,
    recentLogs,
    recentRegistrations,
    userGrowth,
    resumeGeneration,
    portfolioGeneration,
    aiUsageSeries,
  ] = await Promise.all([
    User.countDocuments({ email: { $ne: GUEST_EXPLORER_EMAIL } }),
    User.countDocuments({ email: { $ne: GUEST_EXPLORER_EMAIL }, isActive: true }),
    User.countDocuments({ email: { $ne: GUEST_EXPLORER_EMAIL }, isActive: false }),
    User.countDocuments({ role: { $in: ADMIN_ROLES } }),
    Resume.countDocuments({}),
    Portfolio.countDocuments({}),
    Portfolio.countDocuments({ status: "published" }),
    GithubReadme.countDocuments({}),
    Optimization.countDocuments({}),
    UsageTransaction.countDocuments({
      operation: { $in: ["ai_optimization", "ai_resume_generation", "portfolio_generation"] },
    }),
    BlogPost.countDocuments({ status: "published" }),
    ContactMessage.countDocuments({ status: { $in: ["new", "in_progress"] } }),
    AdminAuditLog.countDocuments({ createdAt: { $gte: startOfDay } }),
    AdminAuditLog.find({}).sort({ createdAt: -1 }).limit(8).select("-__v").lean(),
    User.find({ email: { $ne: GUEST_EXPLORER_EMAIL } })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("name email role isActive googleId createdAt")
      .lean(),
    buildDailySeries(User, { email: { $ne: GUEST_EXPLORER_EMAIL } }, 14),
    buildDailySeries(Resume, {}, 14),
    buildDailySeries(Portfolio, {}, 14),
    buildDailySeries(Optimization, {}, 14),
  ]);

  return {
    metrics: {
      totalUsers,
      activeUsers,
      suspendedUsers,
      adminStaffCount,
      totalResumes,
      totalPortfolios,
      publishedPortfolios,
      totalReadmes,
      totalOptimizations,
      aiGenerations: aiUsageTransactions + totalOptimizations,
      publishedBlogPosts,
      openSupportCount,
      auditEventsToday,
      billingConfigured: BILLING_CONFIGURED,
      monthlyRevenue: BILLING_CONFIGURED ? 0 : null,
    },
    charts: {
      userGrowth,
      resumeGeneration,
      portfolioGeneration,
      aiUsage: aiUsageSeries,
    },
    recentRegistrations: recentRegistrations.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive !== false,
      authProvider: u.googleId ? "google" : "email",
      createdAt: u.createdAt,
    })),
    recentAuditLogs: recentLogs,
    systemHealth: {
      databaseStatus: mongoose.connection.readyState === 1 ? "healthy" : "degraded",
      geminiConfigured: geminiService.isConfigured(),
      geminiModel: env.GEMINI_MODEL,
      uptimeSeconds: Math.round(process.uptime()),
      memoryRssMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
      nodeVersion: process.version,
      requireAuth: REQUIRE_AUTH,
      billingConfigured: BILLING_CONFIGURED,
    },
  };
}

export async function listAdminUsers({
  search = "",
  role = "all",
  status = "all",
  plan = "all",
  fromDate = "",
  toDate = "",
  page = 1,
  limit = 20,
} = {}) {
  const query = { email: { $ne: GUEST_EXPLORER_EMAIL } };

  if (role !== "all") {
    query.role = role;
  }
  if (status === "active") {
    query.isActive = true;
  } else if (status === "suspended") {
    query.isActive = false;
  }
  if (plan !== "all") {
    query.planTier = plan;
  }
  if (fromDate || toDate) {
    query.createdAt = {};
    if (fromDate) {
      const from = new Date(fromDate);
      if (!Number.isNaN(from.getTime())) query.createdAt.$gte = from;
    }
    if (toDate) {
      const to = new Date(toDate);
      if (!Number.isNaN(to.getTime())) {
        to.setUTCHours(23, 59, 59, 999);
        query.createdAt.$lte = to;
      }
    }
    if (Object.keys(query.createdAt).length === 0) delete query.createdAt;
  }

  if (search.trim()) {
    const trimmed = search.trim();
    const regex = new RegExp(escapeRegex(trimmed), "i");
    const orClauses = [{ name: regex }, { email: regex }];
    if (mongoose.isValidObjectId(trimmed)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(trimmed) });
    }
    query.$or = orClauses;
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [users, total] = await Promise.all([
    User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select(
        "name email avatar role isActive planTier googleId lastLoginAt lastLogoutAt lastActiveAt suspendedReason suspendedAt tokenVersion createdAt updatedAt",
      )
      .lean(),
    User.countDocuments(query),
  ]);

  const userIds = users.map((u) => u._id);
  const [resumeCounts, portfolioCounts, readmeCounts] = userIds.length
    ? await Promise.all([
        Resume.aggregate([{ $match: { user: { $in: userIds } } }, { $group: { _id: "$user", count: { $sum: 1 } } }]),
        Portfolio.aggregate([{ $match: { userId: { $in: userIds } } }, { $group: { _id: "$userId", count: { $sum: 1 } } }]),
        GithubReadme.aggregate([{ $match: { userId: { $in: userIds } } }, { $group: { _id: "$userId", count: { $sum: 1 } } }]),
      ])
    : [[], [], []];

  const mapCount = (rows) => new Map(rows.map((r) => [String(r._id), r.count]));
  const resMap = mapCount(resumeCounts);
  const portMap = mapCount(portfolioCounts);
  const readMap = mapCount(readmeCounts);

  const enriched = users.map((u) => ({
    id: String(u._id),
    name: (u.name || u.email || "Unnamed User").trim(),
    email: u.email || "",
    avatar: u.avatar || "",
    role: u.role,
    isActive: u.isActive !== false,
    planTier: u.planTier || "free",
    authProvider: u.googleId ? "google" : "email",
    lastLoginAt: u.lastLoginAt || null,
    lastLogoutAt: u.lastLogoutAt || null,
    lastActiveAt: u.lastActiveAt || u.lastLoginAt || u.updatedAt || null,
    suspendedReason: u.suspendedReason || "",
    suspendedAt: u.suspendedAt || null,
    tokenVersion: u.tokenVersion ?? 0,
    createdAt: u.createdAt,
    counts: {
      resumes: resMap.get(String(u._id)) ?? 0,
      portfolios: portMap.get(String(u._id)) ?? 0,
      readmes: readMap.get(String(u._id)) ?? 0,
    },
  }));

  return {
    users: enriched,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

/** Fetches comprehensive single-user profile, resources, AI usage, subscription, and activity timeline. */
export async function getAdminUserDetails(userId) {
  if (!mongoose.isValidObjectId(userId)) {
    throw ApiError.badRequest("Invalid user ID format");
  }

  const user = await User.findById(userId)
    .select("-passwordHash -passwordResetToken -passwordResetExpires +lockUntil +failedLoginAttempts")
    .lean();

  if (!user || user.email === GUEST_EXPLORER_EMAIL) {
    throw ApiError.notFound("User account not found");
  }

  const objectId = user._id;
  const idStr = String(user._id);

  const [resumes, portfolios, readmes, optimizations, usageAgg, recentTransactions, auditEvents] =
    await Promise.all([
      Resume.find({ user: objectId })
        .sort({ updatedAt: -1 })
        .limit(25)
        .select("fileName template status parsedData.name aiChanges updatedAt createdAt")
        .lean(),
      Portfolio.find({ userId: objectId })
        .sort({ updatedAt: -1 })
        .limit(25)
        .select("title slug status design.template publication.isPublic updatedAt createdAt")
        .lean(),
      GithubReadme.find({ userId: objectId })
        .sort({ updatedAt: -1 })
        .limit(25)
        .select("title template status sourceOption profile.githubUsername updatedAt createdAt")
        .lean(),
      Optimization.find({ user: objectId })
        .sort({ createdAt: -1 })
        .limit(20)
        .select("result.atsScore result.matchScore createdAt")
        .lean(),
      UsageTransaction.aggregate([
        { $match: { user: objectId } },
        {
          $group: {
            _id: "$operation",
            count: { $sum: 1 },
            creditsCharged: { $sum: "$creditsCharged" },
          },
        },
        { $sort: { count: -1 } },
      ]),
      UsageTransaction.find({ user: objectId })
        .sort({ createdAt: -1 })
        .limit(20)
        .select("operation status creditsCharged description createdAt")
        .lean(),
      AdminAuditLog.find({ $or: [{ targetId: idStr }, { actor: objectId }] })
        .sort({ createdAt: -1 })
        .limit(25)
        .select("action actorEmail actorRole summary metadata ip createdAt")
        .lean(),
    ]);

  const totalCreditsUsed = usageAgg.reduce((sum, r) => sum + (r.creditsCharged || 0), 0);
  const totalTransactions = usageAgg.reduce((sum, r) => sum + (r.count || 0), 0);
  const scoredOpts = optimizations.filter((o) => typeof o.result?.atsScore === "number");
  const averageAtsScore = scoredOpts.length
    ? Math.round(scoredOpts.reduce((sum, o) => sum + o.result.atsScore, 0) / scoredOpts.length)
    : null;

  return {
    personal: {
      id: idStr,
      name: (user.name || user.email || "Unnamed User").trim(),
      email: user.email || "",
      avatar: user.avatar || "",
      phone: user.phone || "",
      location: user.location || "",
      targetJobTitle: user.targetJobTitle || "",
      linkedin: user.linkedinUrl || user.linkedin || "",
      github: user.githubUrl || user.github || "",
      website: user.websiteUrl || user.website || "",
    },
    account: {
      id: idStr,
      role: user.role,
      isActive: user.isActive !== false,
      authProvider: user.googleId ? "google" : "email",
      tokenVersion: user.tokenVersion ?? 0,
      isLocked: Boolean(user.lockUntil && new Date(user.lockUntil) > new Date()),
      lockUntil: user.lockUntil || null,
      failedLoginAttempts: user.failedLoginAttempts ?? 0,
      suspendedReason: user.suspendedReason || "",
      suspendedAt: user.suspendedAt || null,
      lastLoginAt: user.lastLoginAt || null,
      lastLogoutAt: user.lastLogoutAt || null,
      lastActiveAt: user.lastActiveAt || user.lastLoginAt || user.updatedAt || null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    subscription: {
      planTier: user.planTier || "free",
      billingConfigured: BILLING_CONFIGURED,
      planLabel: BILLING_CONFIGURED
        ? `${(user.planTier || "free").toUpperCase()} Plan`
        : "Free Plan (Open Access)",
      totalCreditsUsed,
      totalTransactions,
    },
    resumes: resumes.map((r) => ({
      id: String(r._id),
      title: r.parsedData?.name?.trim() || r.fileName,
      fileName: r.fileName,
      template: r.template,
      status: r.status || "parsed",
      aiChangesCount: r.aiChanges?.length ?? 0,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    })),
    portfolios: portfolios.map((p) => ({
      id: String(p._id),
      title: p.title,
      slug: p.slug,
      status: p.status,
      isPublic: Boolean(p.publication?.isPublic),
      template: p.design?.template || "spotlight",
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    })),
    readmes: readmes.map((rm) => ({
      id: String(rm._id),
      title: rm.title || "GitHub Profile README",
      template: rm.template || "developer-tech-stack",
      status: rm.status || "draft",
      sourceOption: rm.sourceOption || "template",
      githubUsername: rm.profile?.githubUsername || "",
      createdAt: rm.createdAt,
      updatedAt: rm.updatedAt,
    })),
    aiStats: {
      totalOptimizations: optimizations.length,
      averageAtsScore,
      totalUsageTransactions: totalTransactions,
      readmesCount: readmes.length,
      operationBreakdown: usageAgg.map((row) => ({
        operation: row._id,
        count: row.count,
        creditsCharged: row.creditsCharged,
      })),
    },
    activityHistory: {
      transactions: recentTransactions.map((t) => ({
        id: String(t._id),
        operation: t.operation,
        status: t.status,
        creditsCharged: t.creditsCharged,
        description: t.description,
        createdAt: t.createdAt,
      })),
      auditEvents: auditEvents.map((a) => ({
        id: String(a._id),
        action: a.action,
        actorEmail: a.actorEmail,
        actorRole: a.actorRole,
        summary: a.summary,
        ip: a.ip || "",
        createdAt: a.createdAt,
      })),
    },
  };
}

/** Updates whitelisted user details (never role/passwordHash/tokens) and writes audit entry. */
export async function updateAdminUserDetails({ actor, targetUserId, data, req }) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw ApiError.badRequest("Invalid user ID format");
  }
  const target = await User.findById(targetUserId);
  if (!target || target.email === GUEST_EXPLORER_EMAIL) {
    throw ApiError.notFound("Target user not found");
  }
  if (target.role === ROLES.SUPER_ADMIN && actor.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden("Only a Super Admin can edit a Super Admin profile");
  }

  const changedFields = [];
  if (data.email && data.email.toLowerCase().trim() !== target.email) {
    const cleanEmail = data.email.toLowerCase().trim();
    const dup = await User.exists({ email: cleanEmail, _id: { $ne: target._id } });
    if (dup) throw ApiError.conflict(`Email '${cleanEmail}' is already in use`);
    target.email = cleanEmail;
    changedFields.push("email");
  }

  const editableMap = [
    ["name", "name"],
    ["phone", "phone"],
    ["location", "location"],
    ["targetJobTitle", "targetJobTitle"],
    ["linkedin", "linkedin"],
    ["github", "github"],
    ["website", "website"],
    ["planTier", "planTier"],
  ];

  for (const [key, field] of editableMap) {
    if (data[key] !== undefined && data[key] !== target[field]) {
      target[field] = data[key];
      changedFields.push(key);
    }
  }

  await target.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.user.updated",
    targetType: "user",
    targetId: target._id,
    summary: `Updated details for ${target.email} (${changedFields.join(", ") || "no changes"})`,
    metadata: { changedFields },
  });

  return target.toSafeJSON();
}

/**
 * Resets user access: clears failed login lockouts, optionally revokes active sessions,
 * and optionally triggers a standard password reset token without leaking raw tokens in HTTP responses.
 */
export async function resetUserAccess({
  actor,
  targetUserId,
  unlockAccount = true,
  revokeSessions = true,
  issuePasswordReset = false,
  req,
}) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw ApiError.badRequest("Invalid user ID format");
  }
  const target = await User.findById(targetUserId).select("+passwordHash");
  if (!target || target.email === GUEST_EXPLORER_EMAIL) {
    throw ApiError.notFound("Target user not found");
  }
  if (target.role === ROLES.SUPER_ADMIN && actor.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden("Only a Super Admin can reset access for a Super Admin");
  }

  const actionsTaken = [];
  if (unlockAccount) {
    target.failedLoginAttempts = 0;
    target.lockUntil = null;
    actionsTaken.push("unlocked");
  }
  if (revokeSessions) {
    target.tokenVersion = (target.tokenVersion ?? 0) + 1;
    actionsTaken.push("sessions_revoked");
  }

  let resetIssued = false;
  if (issuePasswordReset) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    target.passwordResetToken = crypto.createHash("sha256").update(rawToken).digest("hex");
    target.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    resetIssued = true;
    actionsTaken.push("password_reset_issued");
    if (env.NODE_ENV === "development") {
      console.log(`[admin-reset] password reset token for ${target.email}:`, rawToken);
    }
  }

  await target.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.user.access_reset",
    targetType: "user",
    targetId: target._id,
    summary: `Reset access for ${target.email}: ${actionsTaken.join(", ")}`,
    metadata: { actionsTaken, tokenVersion: target.tokenVersion, resetIssued },
  });

  return {
    tokenVersion: target.tokenVersion,
    resetIssued,
    actionsTaken,
  };
}

/** Super Admin only: deletes user account and owned resources cleanly, logging audit before removal. */
export async function deleteAdminUser({ actor, targetUserId, req }) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw ApiError.badRequest("Invalid user ID format");
  }
  if (String(actor._id) === String(targetUserId)) {
    throw ApiError.badRequest("You cannot delete your own account");
  }

  const target = await User.findById(targetUserId);
  if (!target || target.email === GUEST_EXPLORER_EMAIL) {
    throw ApiError.notFound("Target user not found");
  }

  if (target.role === ROLES.SUPER_ADMIN) {
    const activeSuperAdmins = await User.countDocuments({
      role: ROLES.SUPER_ADMIN,
      isActive: true,
      _id: { $ne: target._id },
    });
    if (activeSuperAdmins === 0) {
      throw ApiError.badRequest("Cannot delete the last active Super Admin");
    }
  }

  const deletedEmail = target.email;
  const deletedRole = target.role;
  const objectId = target._id;

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.user.deleted",
    targetType: "user",
    targetId: objectId,
    summary: `Permanently deleted user ${deletedEmail} (${deletedRole}) and owned documents`,
    metadata: { deletedEmail, deletedRole },
  });

  await Promise.all([
    ResumeVersion.deleteMany({ user: objectId }),
    Optimization.deleteMany({ user: objectId }),
    JobDescription.deleteMany({ user: objectId }),
    Resume.deleteMany({ user: objectId }),
    Portfolio.deleteMany({ userId: objectId }),
    GithubReadme.deleteMany({ userId: objectId }),
    UsageTransaction.deleteMany({ user: objectId }),
    Notification.deleteMany({ user: objectId }),
    User.deleteOne({ _id: objectId }),
  ]);

  return { deletedId: String(objectId), deletedEmail };
}

/** Super Admin only: updates target user role, bumps tokenVersion, and logs audit event. */
export async function updateUserRole({ actor, targetUserId, role, req }) {
  if (String(actor._id) === String(targetUserId)) {
    throw ApiError.badRequest("You cannot change your own role");
  }

  const target = await User.findById(targetUserId);
  if (!target || target.email === GUEST_EXPLORER_EMAIL) {
    throw ApiError.notFound("Target user not found");
  }

  if (target.role === ROLES.SUPER_ADMIN && role !== ROLES.SUPER_ADMIN) {
    const activeSuperAdmins = await User.countDocuments({
      role: ROLES.SUPER_ADMIN,
      isActive: true,
      _id: { $ne: target._id },
    });
    if (activeSuperAdmins === 0) {
      throw ApiError.badRequest("Cannot demote the last active Super Admin");
    }
  }

  const previousRole = target.role;
  target.role = role;
  target.tokenVersion = (target.tokenVersion ?? 0) + 1;
  await target.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.user.role_updated",
    targetType: "user",
    targetId: target._id,
    summary: `Changed role for ${target.email} from ${previousRole} to ${role}`,
    metadata: { previousRole, newRole: role },
  });

  return target.toSafeJSON();
}

/** Suspends or reactivates a user account and revokes active tokens upon suspension. */
export async function updateUserStatus({ actor, targetUserId, isActive, reason = "", req }) {
  if (String(actor._id) === String(targetUserId)) {
    throw ApiError.badRequest("You cannot suspend your own account");
  }

  const target = await User.findById(targetUserId);
  if (!target || target.email === GUEST_EXPLORER_EMAIL) {
    throw ApiError.notFound("Target user not found");
  }

  if (target.role === ROLES.SUPER_ADMIN && actor.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden("Only a Super Admin can modify another Super Admin account");
  }

  if (target.role === ROLES.SUPER_ADMIN && !isActive) {
    const activeSuperAdmins = await User.countDocuments({
      role: ROLES.SUPER_ADMIN,
      isActive: true,
      _id: { $ne: target._id },
    });
    if (activeSuperAdmins === 0) {
      throw ApiError.badRequest("Cannot suspend the last active Super Admin");
    }
  }

  target.isActive = Boolean(isActive);
  if (!target.isActive) {
    target.suspendedReason = String(reason || "Suspended by administrator").trim().slice(0, 300);
    target.suspendedAt = new Date();
    target.tokenVersion = (target.tokenVersion ?? 0) + 1;
  } else {
    target.suspendedReason = "";
    target.suspendedAt = null;
  }
  await target.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: target.isActive ? "admin.user.activated" : "admin.user.suspended",
    targetType: "user",
    targetId: target._id,
    summary: target.isActive
      ? `Reactivated account ${target.email}`
      : `Suspended account ${target.email}: ${target.suspendedReason}`,
    metadata: { isActive: target.isActive, reason: target.suspendedReason },
  });

  return target.toSafeJSON();
}

export async function revokeUserSessions({ actor, targetUserId, req }) {
  const target = await User.findById(targetUserId);
  if (!target || target.email === GUEST_EXPLORER_EMAIL) {
    throw ApiError.notFound("Target user not found");
  }
  if (target.role === ROLES.SUPER_ADMIN && actor.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden("Only a Super Admin can revoke sessions for a Super Admin");
  }

  target.tokenVersion = (target.tokenVersion ?? 0) + 1;
  await target.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.user.sessions_revoked",
    targetType: "user",
    targetId: target._id,
    summary: `Revoked active sessions for ${target.email}`,
    metadata: { tokenVersion: target.tokenVersion },
  });

  return { tokenVersion: target.tokenVersion };
}

export async function listAdminResumes({
  search = "",
  template = "all",
  status = "all",
  fromDate = "",
  toDate = "",
  page = 1,
  limit = 20,
} = {}) {
  const query = {};
  if (template !== "all") {
    query.template = template;
  }
  if (status === "removed") {
    query["moderation.isRemoved"] = true;
  } else if (status === "parsed" || status === "error") {
    query.status = status;
    query["moderation.isRemoved"] = { $ne: true };
  }

  const createdAtRange = buildDateRangeFilter(fromDate, toDate);
  if (createdAtRange) {
    query.createdAt = createdAtRange;
  }

  if (search.trim()) {
    const trimmed = search.trim();
    const regex = new RegExp(escapeRegex(trimmed), "i");
    const ownerIds = await resolveMatchingOwnerIds(trimmed);
    const orClauses = [{ fileName: regex }, { template: regex }, { "parsedData.name": regex }];
    if (ownerIds.length > 0) {
      orClauses.push({ user: { $in: ownerIds } });
    }
    if (mongoose.isValidObjectId(trimmed)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(trimmed) });
    }
    // Support searching by ISO date fragment YYYY-MM-DD directly in search bar
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const dayRange = buildDateRangeFilter(trimmed, trimmed);
      if (dayRange) orClauses.push({ createdAt: dayRange });
    }
    query.$or = orClauses;
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [
    items,
    total,
    totalResumes,
    failedResumes,
    removedResumes,
    totalVersions,
    totalAiOptimizations,
    pdfExportsAgg,
    aiTailoringAgg,
    failedOpsCount,
    recentFailures,
    distinctTemplates,
  ] = await Promise.all([
    Resume.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("user", "name email role isActive planTier")
      .select("fileName fileType fileSize template status parseError aiChanges moderation updatedAt createdAt user parsedData.name")
      .lean(),
    Resume.countDocuments(query),
    Resume.countDocuments({}),
    Resume.countDocuments({ status: "error" }),
    Resume.countDocuments({ "moderation.isRemoved": true }),
    ResumeVersion.countDocuments({}),
    Optimization.countDocuments({}),
    UsageTransaction.countDocuments({ operation: "pdf_export", status: { $in: ["completed", "cached"] } }),
    UsageTransaction.countDocuments({ operation: { $in: ["ai_optimization", "ai_resume_generation"] }, status: { $in: ["completed", "cached"] } }),
    UsageTransaction.countDocuments({
      operation: { $in: ["resume_creation", "resume_upload_parse", "ai_optimization", "ai_resume_generation", "pdf_export", "docx_export"] },
      status: { $in: ["failed", "blocked"] },
    }),
    UsageTransaction.find({
      operation: { $in: ["resume_creation", "resume_upload_parse", "ai_optimization", "ai_resume_generation", "pdf_export", "docx_export"] },
      status: { $in: ["failed", "blocked"] },
    })
      .sort({ createdAt: -1 })
      .limit(12)
      .populate("user", "name email")
      .lean(),
    Resume.distinct("template"),
  ]);

  const resumeIds = items.map((r) => r._id);
  const resumeIdStrings = resumeIds.map(String);

  const [versionAgg, optimizationAgg, usageAgg] = resumeIds.length
    ? await Promise.all([
        ResumeVersion.aggregate([{ $match: { resume: { $in: resumeIds } } }, { $group: { _id: "$resume", count: { $sum: 1 } } }]),
        Optimization.aggregate([{ $match: { resumeId: { $in: resumeIds } } }, { $group: { _id: "$resumeId", count: { $sum: 1 } } }]),
        UsageTransaction.aggregate([
          { $match: { resourceId: { $in: resumeIdStrings } } },
          {
            $group: {
              _id: { resourceId: "$resourceId", operation: "$operation", status: "$status" },
              count: { $sum: 1 },
            },
          },
        ]),
      ])
    : [[], [], []];

  const versionMap = new Map(versionAgg.map((v) => [String(v._id), v.count]));
  const optMap = new Map(optimizationAgg.map((o) => [String(o._id), o.count]));
  const usageMap = new Map();
  for (const row of usageAgg) {
    const rid = row._id.resourceId;
    const entry = usageMap.get(rid) || { pdfExports: 0, aiGenerations: 0, failedOps: 0 };
    if (row._id.status === "failed" || row._id.status === "blocked") {
      entry.failedOps += row.count;
    } else if (row._id.operation === "pdf_export" || row._id.operation === "docx_export") {
      entry.pdfExports += row.count;
    } else if (row._id.operation === "ai_optimization" || row._id.operation === "ai_resume_generation") {
      entry.aiGenerations += row.count;
    }
    usageMap.set(rid, entry);
  }

  const templateOptions = Array.from(new Set([...RESUME_TEMPLATE_SLUGS, ...distinctTemplates.filter(Boolean)])).sort();

  return {
    items: items.map((r) => {
      const id = String(r._id);
      const counts = usageMap.get(id) || { pdfExports: 0, aiGenerations: 0, failedOps: 0 };
      return {
        id,
        title: r.parsedData?.name || r.fileName,
        fileName: r.fileName,
        fileType: r.fileType,
        fileSize: r.fileSize ?? 0,
        template: r.template || "classic",
        status: r.status || "parsed",
        parseError: r.parseError || "",
        aiChangesCount: r.aiChanges?.length ?? 0,
        versionsCount: versionMap.get(id) ?? 0,
        optimizationsCount: optMap.get(id) ?? 0,
        pdfExportsCount: counts.pdfExports,
        aiGenerationsCount: counts.aiGenerations,
        failedOpsCount: counts.failedOps + (r.status === "error" ? 1 : 0),
        moderation: {
          isRemoved: Boolean(r.moderation?.isRemoved),
          reason: r.moderation?.reason || "",
          removedAt: r.moderation?.removedAt || null,
          restoredAt: r.moderation?.restoredAt || null,
        },
        owner: sanitizeOwner(r.user),
        updatedAt: r.updatedAt,
        createdAt: r.createdAt,
      };
    }),
    summary: {
      totalResumes,
      successfulResumes: Math.max(0, totalResumes - failedResumes),
      failedResumes,
      removedResumes,
      totalVersions,
      totalAiOptimizations: totalAiOptimizations + aiTailoringAgg,
      totalPdfExports: pdfExportsAgg,
      failedGenerationsCount: failedOpsCount + failedResumes,
      templateOptions,
    },
    recentFailures: recentFailures.map((f) => ({
      id: String(f._id),
      operation: f.operation,
      resourceId: f.resourceId || "",
      status: f.status,
      reason: f.description || "",
      owner: f.user ? { id: String(f.user._id), name: (f.user.name || f.user.email || "User").trim(), email: f.user.email || "" } : null,
      createdAt: f.createdAt,
    })),
    pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.max(1, Math.ceil(total / safeLimit)) },
  };
}

/** Fetches single resume metadata, full structured content for live admin preview, version history, and telemetry. */
export async function getAdminResumeDetails(resumeId) {
  if (!mongoose.isValidObjectId(resumeId)) {
    throw ApiError.badRequest("Invalid resume ID format");
  }

  const resume = await Resume.findById(resumeId)
    .populate("user", "name email role isActive planTier")
    .populate("moderation.removedBy", "name email")
    .populate("moderation.restoredBy", "name email")
    .select(
      "fileName fileType fileSize status parseError parseWarnings parseMeta template customization aiChanges moderation user createdAt updatedAt parsedData",
    )
    .lean();

  if (!resume) {
    throw ApiError.notFound("Resume record not found");
  }

  const idStr = String(resume._id);
  const [versions, optimizations, usageTransactions] = await Promise.all([
    ResumeVersion.find({ resume: resume._id })
      .sort({ version: -1 })
      .limit(25)
      .select("version source template note createdAt")
      .lean(),
    Optimization.find({ resumeId: resume._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select("jdTitle jdCompany result.atsScore result.matchPercent createdAt")
      .lean(),
    UsageTransaction.find({ resourceId: idStr })
      .sort({ createdAt: -1 })
      .limit(30)
      .select("operation status creditsCharged description metadata createdAt")
      .lean(),
  ]);

  const sectionOrder = Array.isArray(resume.parsedData?.sectionOrder) ? resume.parsedData.sectionOrder : [];
  const hiddenSections = Array.isArray(resume.parsedData?.hiddenSections) ? resume.parsedData.hiddenSections : [];

  return {
    metadata: {
      id: idStr,
      title: resume.parsedData?.name || resume.fileName,
      fileName: resume.fileName,
      fileType: resume.fileType,
      fileSize: resume.fileSize ?? 0,
      template: resume.template || "classic",
      status: resume.status || "parsed",
      parseError: resume.parseError || "",
      parseWarnings: resume.parseWarnings || [],
      hasCustomStyling: Boolean(resume.customization && Object.keys(resume.customization).length > 0),
      sectionCount: sectionOrder.length,
      hiddenSectionsCount: hiddenSections.length,
      aiChangesCount: resume.aiChanges?.length ?? 0,
      moderation: {
        isRemoved: Boolean(resume.moderation?.isRemoved),
        reason: resume.moderation?.reason || "",
        removedAt: resume.moderation?.removedAt || null,
        removedBy: resume.moderation?.removedBy
          ? { id: String(resume.moderation.removedBy._id), name: resume.moderation.removedBy.name, email: resume.moderation.removedBy.email }
          : null,
        restoredAt: resume.moderation?.restoredAt || null,
        restoredBy: resume.moderation?.restoredBy
          ? { id: String(resume.moderation.restoredBy._id), name: resume.moderation.restoredBy.name, email: resume.moderation.restoredBy.email }
          : null,
      },
      createdAt: resume.createdAt,
      updatedAt: resume.updatedAt,
    },
    owner: sanitizeOwner(resume.user),
    generationHistory: versions.map((v) => ({
      id: String(v._id),
      version: v.version,
      source: v.source,
      template: v.template,
      note: v.note || "",
      createdAt: v.createdAt,
    })),
    aiTailoringActivity: {
      recentChanges: (resume.aiChanges || []).slice(0, 15).map((c) => ({
        type: c.type || "update",
        section: c.section || "general",
        reason: c.reason || "",
      })),
      optimizations: optimizations.map((o) => ({
        id: String(o._id),
        jdTitle: o.jdTitle || "Untitled Role",
        jdCompany: o.jdCompany || "",
        atsScore: o.result?.atsScore ?? null,
        matchPercent: o.result?.matchPercent ?? null,
        createdAt: o.createdAt,
      })),
    },
    usageActivity: usageTransactions.map((t) => ({
      id: String(t._id),
      operation: t.operation,
      status: t.status,
      creditsCharged: t.creditsCharged ?? 0,
      description: t.description || "",
      createdAt: t.createdAt,
    })),
    previewDocument: {
      _id: idStr,
      fileName: resume.fileName,
      template: resume.template || "classic-rose-serif",
      customization: resume.customization || {},
      parsedData: resume.parsedData || {},
    },
  };
}

/** Moderates (soft-removes) an abusive/inappropriate resume cleanly and logs an audit entry. */
export async function removeAdminResume({ actor, resumeId, reason, req }) {
  if (!mongoose.isValidObjectId(resumeId)) {
    throw ApiError.badRequest("Invalid resume ID format");
  }
  const resume = await Resume.findById(resumeId).populate("user", "email");
  if (!resume) {
    throw ApiError.notFound("Resume record not found");
  }

  resume.moderation = {
    ...(resume.moderation?.toObject ? resume.moderation.toObject() : resume.moderation),
    isRemoved: true,
    reason,
    removedAt: new Date(),
    removedBy: actor._id,
  };
  await resume.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.resume.removed",
    targetType: "resume",
    targetId: resume._id,
    summary: `Removed resume ${resume.fileName} (${resume.user?.email || "unknown user"}): ${reason}`,
    metadata: { reason, fileName: resume.fileName },
  });

  return { id: String(resume._id), moderation: resume.moderation };
}

/** Restores a previously moderated resume cleanly and logs an audit entry. */
export async function restoreAdminResume({ actor, resumeId, req }) {
  if (!mongoose.isValidObjectId(resumeId)) {
    throw ApiError.badRequest("Invalid resume ID format");
  }
  const resume = await Resume.findById(resumeId).populate("user", "email");
  if (!resume) {
    throw ApiError.notFound("Resume record not found");
  }

  resume.moderation = {
    ...(resume.moderation?.toObject ? resume.moderation.toObject() : resume.moderation),
    isRemoved: false,
    restoredAt: new Date(),
    restoredBy: actor._id,
  };
  await resume.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.resume.restored",
    targetType: "resume",
    targetId: resume._id,
    summary: `Restored resume ${resume.fileName} (${resume.user?.email || "unknown user"})`,
    metadata: { fileName: resume.fileName },
  });

  return { id: String(resume._id), moderation: resume.moderation };
}

export async function listAdminPortfolios({
  search = "",
  status = "all",
  template = "all",
  fromDate = "",
  toDate = "",
  page = 1,
  limit = 20,
} = {}) {
  const query = {};
  if (status === "removed") {
    query["moderation.isRemoved"] = true;
  } else if (status !== "all") {
    query.status = status;
    query["moderation.isRemoved"] = { $ne: true };
  }
  if (template !== "all") {
    query["design.template"] = template;
  }

  const createdAtRange = buildDateRangeFilter(fromDate, toDate);
  if (createdAtRange) {
    query.createdAt = createdAtRange;
  }

  if (search.trim()) {
    const trimmed = search.trim();
    const regex = new RegExp(escapeRegex(trimmed), "i");
    const ownerIds = await resolveMatchingOwnerIds(trimmed);
    const orClauses = [{ title: regex }, { slug: regex }, { "design.template": regex }];
    if (ownerIds.length > 0) {
      orClauses.push({ userId: { $in: ownerIds } });
    }
    if (mongoose.isValidObjectId(trimmed)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(trimmed) });
    }
    query.$or = orClauses;
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [
    items,
    total,
    totalPortfolios,
    publishedCount,
    draftCount,
    archivedCount,
    removedCount,
    totalGenerations,
    totalExports,
    failedGenerationsCount,
    recentFailures,
    distinctTemplates,
  ] = await Promise.all([
    Portfolio.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("userId", "name email role isActive planTier")
      .select("title slug status design.template design.theme publication.isPublic moderation skills experience projects certifications updatedAt createdAt userId")
      .lean(),
    Portfolio.countDocuments(query),
    Portfolio.countDocuments({}),
    Portfolio.countDocuments({ status: "published", "moderation.isRemoved": { $ne: true } }),
    Portfolio.countDocuments({ status: "draft", "moderation.isRemoved": { $ne: true } }),
    Portfolio.countDocuments({ status: "archived", "moderation.isRemoved": { $ne: true } }),
    Portfolio.countDocuments({ "moderation.isRemoved": true }),
    UsageTransaction.countDocuments({ operation: "portfolio_generation", status: { $in: ["completed", "cached"] } }),
    UsageTransaction.countDocuments({ operation: "portfolio_export", status: { $in: ["completed", "cached"] } }),
    UsageTransaction.countDocuments({ operation: { $in: ["portfolio_generation", "portfolio_export"] }, status: { $in: ["failed", "blocked"] } }),
    UsageTransaction.find({ operation: { $in: ["portfolio_generation", "portfolio_export"] }, status: { $in: ["failed", "blocked"] } })
      .sort({ createdAt: -1 })
      .limit(12)
      .populate("user", "name email")
      .lean(),
    Portfolio.distinct("design.template"),
  ]);

  const portfolioIds = items.map((p) => String(p._id));
  const usageAgg = portfolioIds.length
    ? await UsageTransaction.aggregate([
        { $match: { resourceId: { $in: portfolioIds } } },
        {
          $group: {
            _id: { resourceId: "$resourceId", operation: "$operation", status: "$status" },
            count: { $sum: 1 },
          },
        },
      ])
    : [];

  const usageMap = new Map();
  for (const row of usageAgg) {
    const pid = row._id.resourceId;
    const entry = usageMap.get(pid) || { generations: 0, exports: 0, failedOps: 0 };
    if (row._id.status === "failed" || row._id.status === "blocked") {
      entry.failedOps += row.count;
    } else if (row._id.operation === "portfolio_generation") {
      entry.generations += row.count;
    } else if (row._id.operation === "portfolio_export") {
      entry.exports += row.count;
    }
    usageMap.set(pid, entry);
  }

  const templateOptions = Array.from(new Set([...PORTFOLIO_TEMPLATES, ...distinctTemplates.filter(Boolean)])).sort();

  return {
    items: items.map((p) => {
      const id = String(p._id);
      const counts = usageMap.get(id) || { generations: 0, exports: 0, failedOps: 0 };
      return {
        id,
        title: p.title,
        slug: p.slug,
        status: p.status,
        isPublic: Boolean(p.publication?.isPublic),
        template: p.design?.template || "spotlight",
        theme: p.design?.theme || "system",
        sectionsCount: {
          projects: p.projects?.length ?? 0,
          experience: p.experience?.length ?? 0,
          skills: p.skills?.length ?? 0,
          certifications: p.certifications?.length ?? 0,
        },
        generationsCount: counts.generations,
        exportsCount: counts.exports,
        failedOpsCount: counts.failedOps,
        moderation: {
          isRemoved: Boolean(p.moderation?.isRemoved),
          reason: p.moderation?.reason || "",
          removedAt: p.moderation?.removedAt || null,
          restoredAt: p.moderation?.restoredAt || null,
        },
        owner: sanitizeOwner(p.userId),
        updatedAt: p.updatedAt,
        createdAt: p.createdAt,
      };
    }),
    summary: {
      totalPortfolios,
      publishedCount,
      draftCount,
      archivedCount,
      removedCount,
      totalGenerations,
      totalExports,
      failedGenerationsCount,
      templateOptions,
    },
    recentFailures: recentFailures.map((f) => ({
      id: String(f._id),
      operation: f.operation,
      resourceId: f.resourceId || "",
      status: f.status,
      reason: f.description || "",
      owner: f.user ? { id: String(f.user._id), name: (f.user.name || f.user.email || "User").trim(), email: f.user.email || "" } : null,
      createdAt: f.createdAt,
    })),
    pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.max(1, Math.ceil(total / safeLimit)) },
  };
}

/** Fetches single portfolio metadata, full visual portfolio payload for admin preview, owner link, and telemetry. */
export async function getAdminPortfolioDetails(portfolioId) {
  if (!mongoose.isValidObjectId(portfolioId)) {
    throw ApiError.badRequest("Invalid portfolio ID format");
  }

  const portfolio = await Portfolio.findById(portfolioId)
    .populate("userId", "name email role isActive planTier")
    .populate("moderation.removedBy", "name email")
    .populate("moderation.restoredBy", "name email")
    .select(
      "title slug status resumeId profile socialLinks skills experience education projects certifications design publication moderation createdAt updatedAt userId",
    )
    .lean();

  if (!portfolio) {
    throw ApiError.notFound("Portfolio record not found");
  }

  const idStr = String(portfolio._id);
  const usageTransactions = await UsageTransaction.find({ resourceId: idStr })
    .sort({ createdAt: -1 })
    .limit(30)
    .select("operation status creditsCharged description createdAt")
    .lean();

  return {
    metadata: {
      id: idStr,
      title: portfolio.title,
      slug: portfolio.slug,
      status: portfolio.status,
      isPublic: Boolean(portfolio.publication?.isPublic),
      publishedAt: portfolio.publication?.publishedAt || null,
      customDomain: portfolio.publication?.customDomain || "",
      linkedResumeId: portfolio.resumeId ? String(portfolio.resumeId) : null,
      design: {
        template: portfolio.design?.template || "spotlight",
        theme: portfolio.design?.theme || "system",
        fontFamily: portfolio.design?.fontFamily || "Inter",
        primaryColor: portfolio.design?.primaryColor || "",
        layout: portfolio.design?.layout || "standard",
        heroStyle: portfolio.design?.heroStyle || "centered",
        sectionOrder: portfolio.design?.sectionOrder || [],
      },
      sectionStats: {
        skillsCount: portfolio.skills?.length ?? 0,
        experienceCount: portfolio.experience?.length ?? 0,
        educationCount: portfolio.education?.length ?? 0,
        projectsCount: portfolio.projects?.length ?? 0,
        certificationsCount: portfolio.certifications?.length ?? 0,
      },
      moderation: {
        isRemoved: Boolean(portfolio.moderation?.isRemoved),
        reason: portfolio.moderation?.reason || "",
        previousStatus: portfolio.moderation?.previousStatus || "",
        removedAt: portfolio.moderation?.removedAt || null,
        removedBy: portfolio.moderation?.removedBy
          ? { id: String(portfolio.moderation.removedBy._id), name: portfolio.moderation.removedBy.name, email: portfolio.moderation.removedBy.email }
          : null,
        restoredAt: portfolio.moderation?.restoredAt || null,
        restoredBy: portfolio.moderation?.restoredBy
          ? { id: String(portfolio.moderation.restoredBy._id), name: portfolio.moderation.restoredBy.name, email: portfolio.moderation.restoredBy.email }
          : null,
      },
      createdAt: portfolio.createdAt,
      updatedAt: portfolio.updatedAt,
    },
    owner: sanitizeOwner(portfolio.userId),
    usageActivity: usageTransactions.map((t) => ({
      id: String(t._id),
      operation: t.operation,
      status: t.status,
      creditsCharged: t.creditsCharged ?? 0,
      description: t.description || "",
      createdAt: t.createdAt,
    })),
    previewPortfolio: {
      _id: idStr,
      userId: portfolio.userId?._id ? String(portfolio.userId._id) : "",
      resumeId: portfolio.resumeId ? String(portfolio.resumeId) : undefined,
      title: portfolio.title,
      slug: portfolio.slug,
      status: portfolio.status,
      profile: portfolio.profile || {},
      socialLinks: portfolio.socialLinks || [],
      skills: portfolio.skills || [],
      experience: portfolio.experience || [],
      education: portfolio.education || [],
      projects: portfolio.projects || [],
      certifications: portfolio.certifications || [],
      design: portfolio.design || {},
      publication: portfolio.publication || {},
      createdAt: portfolio.createdAt,
      updatedAt: portfolio.updatedAt,
    },
  };
}

/** Paginated list of all GitHub Profile READMEs created by users. */
export async function listAdminReadmes({ search = "", status = "all", template = "all", page = 1, limit = 20 } = {}) {
  const query = {};
  if (status && status !== "all") {
    query.status = status;
  }
  if (template && template !== "all") {
    query.template = template;
  }
  if (search.trim()) {
    const trimmed = search.trim();
    const regex = new RegExp(escapeRegex(trimmed), "i");
    const ownerIds = await resolveMatchingOwnerIds(trimmed);
    const or = [{ title: regex }, { template: regex }, { "profile.githubUsername": regex }];
    if (ownerIds.length > 0) or.push({ userId: { $in: ownerIds } });
    if (mongoose.isValidObjectId(trimmed)) or.push({ _id: new mongoose.Types.ObjectId(trimmed) });
    query.$or = or;
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [items, total, totalAll, publishedCount, draftCount, distinctTemplates] = await Promise.all([
    GithubReadme.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("userId", "name email role isActive planTier")
      .select("title template status sourceOption profile.githubUsername userId createdAt updatedAt")
      .lean(),
    GithubReadme.countDocuments(query),
    GithubReadme.countDocuments({}),
    GithubReadme.countDocuments({ status: "published" }),
    GithubReadme.countDocuments({ status: "draft" }),
    GithubReadme.distinct("template"),
  ]);

  return {
    items: items.map((rm) => ({
      id: String(rm._id),
      title: rm.title || "GitHub Profile README",
      template: rm.template || "developer-tech-stack",
      status: rm.status || "draft",
      sourceOption: rm.sourceOption || "template",
      githubUsername: rm.profile?.githubUsername || "",
      owner: sanitizeOwner(rm.userId),
      createdAt: rm.createdAt,
      updatedAt: rm.updatedAt,
    })),
    summary: {
      totalAll,
      publishedCount,
      draftCount,
      templateOptions: distinctTemplates.filter(Boolean).sort(),
    },
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

/** Fetches full GitHub Profile README content, sections, profile, statsConfig, and owner for live admin preview. */
export async function getAdminReadmeDetails(readmeId) {
  if (!mongoose.isValidObjectId(readmeId)) {
    throw ApiError.badRequest("Invalid README ID format");
  }

  const readme = await GithubReadme.findById(readmeId)
    .populate("userId", "name email role isActive planTier")
    .lean();

  if (!readme) {
    throw ApiError.notFound("GitHub README record not found");
  }

  return {
    metadata: {
      id: String(readme._id),
      title: readme.title || "GitHub Profile README",
      template: readme.template || "developer-tech-stack",
      status: readme.status || "draft",
      sourceOption: readme.sourceOption || "template",
      githubUsername: readme.profile?.githubUsername || "",
      sectionCount: Array.isArray(readme.sections) ? readme.sections.length : 0,
      contentLength: (readme.content || "").length,
      createdAt: readme.createdAt,
      updatedAt: readme.updatedAt,
    },
    owner: sanitizeOwner(readme.userId),
    previewReadme: {
      ...readme,
      _id: String(readme._id),
      userId: readme.userId?._id ? String(readme.userId._id) : "",
    },
  };
}

/** Moderates (soft-removes & unpublishes) an abusive/inappropriate portfolio cleanly and logs an audit entry. */
export async function removeAdminPortfolio({ actor, portfolioId, reason, req }) {
  if (!mongoose.isValidObjectId(portfolioId)) {
    throw ApiError.badRequest("Invalid portfolio ID format");
  }
  const portfolio = await Portfolio.findById(portfolioId).populate("userId", "email");
  if (!portfolio) {
    throw ApiError.notFound("Portfolio record not found");
  }

  const priorStatus = portfolio.moderation?.isRemoved
    ? portfolio.moderation.previousStatus || "draft"
    : portfolio.status;

  portfolio.moderation = {
    ...(portfolio.moderation?.toObject ? portfolio.moderation.toObject() : portfolio.moderation),
    isRemoved: true,
    reason,
    previousStatus: priorStatus,
    removedAt: new Date(),
    removedBy: actor._id,
  };
  portfolio.status = "archived";
  if (portfolio.publication) {
    portfolio.publication.isPublic = false;
  }
  await portfolio.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.portfolio.removed",
    targetType: "portfolio",
    targetId: portfolio._id,
    summary: `Removed portfolio "${portfolio.title}" (/p/${portfolio.slug}) (${portfolio.userId?.email || "unknown user"}): ${reason}`,
    metadata: { reason, slug: portfolio.slug, previousStatus: priorStatus },
  });

  return { id: String(portfolio._id), status: portfolio.status, moderation: portfolio.moderation };
}

/** Restores a previously moderated portfolio cleanly and logs an audit entry. */
export async function restoreAdminPortfolio({ actor, portfolioId, req }) {
  if (!mongoose.isValidObjectId(portfolioId)) {
    throw ApiError.badRequest("Invalid portfolio ID format");
  }
  const portfolio = await Portfolio.findById(portfolioId).populate("userId", "email");
  if (!portfolio) {
    throw ApiError.notFound("Portfolio record not found");
  }

  const targetStatus =
    portfolio.moderation?.previousStatus && portfolio.moderation.previousStatus !== "archived"
      ? portfolio.moderation.previousStatus
      : "draft";

  portfolio.moderation = {
    ...(portfolio.moderation?.toObject ? portfolio.moderation.toObject() : portfolio.moderation),
    isRemoved: false,
    restoredAt: new Date(),
    restoredBy: actor._id,
  };
  portfolio.status = targetStatus;
  if (portfolio.publication) {
    portfolio.publication.isPublic = targetStatus === "published";
  }
  await portfolio.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.portfolio.restored",
    targetType: "portfolio",
    targetId: portfolio._id,
    summary: `Restored portfolio "${portfolio.title}" (/p/${portfolio.slug}) to ${targetStatus}`,
    metadata: { slug: portfolio.slug, restoredStatus: targetStatus },
  });

  return { id: String(portfolio._id), status: portfolio.status, moderation: portfolio.moderation };
}

export async function getAdminTemplatesSummary() {
  const [resumeAgg, portfolioAgg, readmeAgg] = await Promise.all([
    Resume.aggregate([{ $group: { _id: "$template", count: { $sum: 1 } } }]),
    Portfolio.aggregate([{ $group: { _id: "$design.template", count: { $sum: 1 } } }]),
    GithubReadme.aggregate([{ $group: { _id: "$template", count: { $sum: 1 } } }]),
  ]);

  const countMap = (rows) => new Map(rows.map((r) => [r._id, r.count]));
  const rMap = countMap(resumeAgg);
  const pMap = countMap(portfolioAgg);

  return {
    resumeTemplates: RESUME_TEMPLATE_SLUGS.map((id) => ({ id, kind: "resume", usageCount: rMap.get(id) ?? 0 })),
    portfolioTemplates: PORTFOLIO_TEMPLATES.map((id) => ({ id, kind: "portfolio", usageCount: pMap.get(id) ?? 0 })),
    githubReadmeUsage: readmeAgg.map((r) => ({ id: r._id || "custom", kind: "github_readme", usageCount: r.count })),
  };
}

export async function getAdminAiUsageSummary() {
  const [operationAgg, recentTransactions, recentOptimizations] = await Promise.all([
    UsageTransaction.aggregate([
      { $group: { _id: "$operation", count: { $sum: 1 }, creditsCharged: { $sum: "$creditsCharged" } } },
      { $sort: { count: -1 } },
    ]),
    UsageTransaction.find({})
      .sort({ createdAt: -1 })
      .limit(15)
      .populate("user", "name email")
      .select("operation status creditsCharged description createdAt user")
      .lean(),
    Optimization.countDocuments({}),
  ]);

  return {
    aiConfigured: geminiService.isConfigured(),
    activeModel: env.GEMINI_MODEL,
    optimizationCount: recentOptimizations,
    operationBreakdown: operationAgg.map((row) => ({
      operation: row._id,
      count: row.count,
      creditsCharged: row.creditsCharged,
    })),
    recentTransactions: recentTransactions.map((t) => ({
      id: String(t._id),
      operation: t.operation,
      status: t.status,
      creditsCharged: t.creditsCharged,
      description: t.description,
      userEmail: t.user?.email || "—",
      createdAt: t.createdAt,
    })),
  };
}

export async function getAdminSubscriptionsSummary() {
  const totalTransactions = await UsageTransaction.countDocuments({});
  return {
    billingConfigured: BILLING_CONFIGURED,
    planLabel: BILLING_CONFIGURED ? "Configured Plans" : "Free Open Access (Unmetered)",
    totalTransactions,
    features: FEATURE_PRICING_MATRIX,
  };
}

export async function getAdminAnalytics() {
  const [usersByRole, recentSignups, atsAvgAgg] = await Promise.all([
    User.aggregate([
      { $match: { email: { $ne: GUEST_EXPLORER_EMAIL } } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]),
    User.countDocuments({
      email: { $ne: GUEST_EXPLORER_EMAIL },
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    }),
    Optimization.aggregate([
      { $group: { _id: null, avgScore: { $avg: "$result.atsScore" }, count: { $sum: 1 } } },
    ]),
  ]);

  return {
    usersByRole: usersByRole.map((r) => ({ role: r._id, count: r.count })),
    newUsersLast7Days: recentSignups,
    averageAtsScore: atsAvgAgg[0]?.avgScore ? Math.round(atsAvgAgg[0].avgScore) : null,
    totalAtsScans: atsAvgAgg[0]?.count ?? 0,
  };
}

export async function listSupportMessages({ status = "all", page = 1, limit = 20 } = {}) {
  const query = status !== "all" ? { status } : {};
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [messages, total] = await Promise.all([
    ContactMessage.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("resolvedBy", "name email")
      .lean(),
    ContactMessage.countDocuments(query),
  ]);

  return {
    messages,
    pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.max(1, Math.ceil(total / safeLimit)) },
  };
}

export async function updateSupportMessage({ actor, id, status, adminNotes, req }) {
  const msg = await ContactMessage.findById(id);
  if (!msg) throw ApiError.notFound("Support ticket not found");

  const previousStatus = msg.status;
  msg.status = status;
  if (typeof adminNotes === "string") {
    msg.adminNotes = adminNotes;
  }
  if (status === "resolved" || status === "reviewed") {
    msg.resolvedBy = actor._id;
    msg.resolvedAt = new Date();
  }
  await msg.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.support.updated",
    targetType: "contact_message",
    targetId: msg._id,
    summary: `Updated ticket from ${msg.email} (${previousStatus} -> ${status})`,
    metadata: { previousStatus, newStatus: status },
  });

  return msg;
}

export function getAdminSettingsSnapshot() {
  return {
    nodeEnv: env.NODE_ENV,
    requireAuth: REQUIRE_AUTH,
    billingConfigured: BILLING_CONFIGURED,
    geminiConfigured: geminiService.isConfigured(),
    geminiModel: env.GEMINI_MODEL,
    rateLimits: RATE_LIMITS,
    lockoutPolicy: ADMIN_LOCKOUT,
    availableRoles: Object.values(ROLES),
    rolePermissions: ROLE_PERMISSIONS,
  };
}
