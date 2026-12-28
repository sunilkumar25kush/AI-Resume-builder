import mongoose from "mongoose";
import { ADMIN_ROLES, GUEST_EXPLORER_EMAIL, REQUIRE_AUTH, ROLE_PERMISSIONS, ROLES, isAllowedAdminEmail } from "../constants/index.js";
import { runWithAiUserContext } from "../services/ai/aiTelemetry.service.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { verifyToken } from "../utils/token.js";

let guestUserPromise = null;

/** Finds or creates the shared guest explorer account used when login is temporarily disabled. */
export async function resolveGuestUser() {
  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise().catch(() => {});
  }

  let guest = await User.findOne({ email: GUEST_EXPLORER_EMAIL });
  if (guest) {
    if (!guest.isActive) {
      guest.isActive = true;
      await guest.save();
    }
    return guest;
  }

  if (!guestUserPromise) {
    guestUserPromise = User.findOneAndUpdate(
      { email: GUEST_EXPLORER_EMAIL },
      {
        $setOnInsert: {
          name: "Guest Explorer",
          email: GUEST_EXPLORER_EMAIL,
          role: ROLES.USER,
          isActive: true,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).finally(() => {
      guestUserPromise = null;
    });
  }

  return guestUserPromise;
}

/** Extracts JWT from httpOnly cookie or Authorization header, loads the user. */
export async function protect(req, res, next) {
  try {
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    const token = req.cookies?.token || bearer;

    if (!token) {
      if (!REQUIRE_AUTH) {
        req.user = await resolveGuestUser();
        return runWithAiUserContext(req.user._id, () => next());
      }
      throw ApiError.unauthorized("Not authenticated");
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (err) {
      if (!REQUIRE_AUTH) {
        req.user = await resolveGuestUser();
        return runWithAiUserContext(req.user._id, () => next());
      }
      throw err;
    }

    if (mongoose.connection.readyState === 2) {
      await mongoose.connection.asPromise().catch(() => {});
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      if (!REQUIRE_AUTH) {
        req.user = await resolveGuestUser();
        return runWithAiUserContext(req.user._id, () => next());
      }
      throw ApiError.unauthorized(user && !user.isActive ? "This account has been suspended" : "Account unavailable");
    }

    const dbTokenVersion = user.tokenVersion ?? 0;
    if ((payload.tv ?? 0) !== dbTokenVersion) {
      throw ApiError.unauthorized("Session has expired or been revoked. Please log in again.");
    }

    // Throttled activity heartbeat (updates at most once every 5 minutes)
    const now = Date.now();
    if (!user.lastActiveAt || now - new Date(user.lastActiveAt).getTime() > 5 * 60 * 1000) {
      user.lastActiveAt = new Date(now);
      void User.updateOne({ _id: user._id }, { $set: { lastActiveAt: user.lastActiveAt } }).catch(() => {});
    }

    req.user = user;
    runWithAiUserContext(user._id, () => next());
  } catch (err) {
    next(err);
  }
}

/** Extracts JWT if present. If no token, proceeds as guest without throwing 401. */
export async function optionalProtect(req, res, next) {
  try {
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    const token = req.cookies?.token || bearer;
    if (!token) return next();

    const payload = verifyToken(token);

    if (mongoose.connection.readyState === 2) {
      await mongoose.connection.asPromise().catch(() => {});
    }

    const user = await User.findById(payload.sub);
    if (user && user.isActive) {
      req.user = user;
    }
    next();
  } catch {
    next();
  }
}

/** Role-based access control — must run after protect or protectAdmin. */
export function restrictTo(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(ApiError.forbidden("Insufficient permissions"));
    }
    next();
  };
}

/**
 * Strict Admin authentication middleware:
 * - Never falls back to Guest Explorer even if REQUIRE_AUTH=false.
 * - Verifies JWT signature, live account active status, tokenVersion revocation,
 *   role parity with DB, and staff admin role membership.
 */
export async function protectAdmin(req, res, next) {
  try {
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    const token = req.cookies?.token || bearer;

    if (!token) {
      throw ApiError.unauthorized("Administrator authentication required");
    }

    const payload = verifyToken(token);

    if (mongoose.connection.readyState === 2) {
      await mongoose.connection.asPromise().catch(() => {});
    }

    const user = await User.findById(payload.sub);
    if (!user || user.email === GUEST_EXPLORER_EMAIL) {
      throw ApiError.unauthorized("Administrator session invalid");
    }

    if (!user.isActive) {
      const reason = user.suspendedReason ? `: ${user.suspendedReason}` : "";
      throw ApiError.forbidden(`Account suspended${reason}`);
    }

    const dbTokenVersion = user.tokenVersion ?? 0;
    if ((payload.tv ?? 0) !== dbTokenVersion) {
      throw ApiError.unauthorized("Admin session revoked or expired. Please log in again.");
    }

    if (payload.role && payload.role !== user.role) {
      throw ApiError.unauthorized("Role permissions updated. Please log in again.");
    }

    if (!ADMIN_ROLES.includes(user.role)) {
      throw ApiError.forbidden("Administrator privileges required");
    }

    if (!isAllowedAdminEmail(user.email)) {
      throw ApiError.forbidden(
        "Administrator access is restricted exclusively to the authorized administrator account (sunilkumar25@navgurukul.org).",
      );
    }

    req.user = user;
    req.adminPermissions = ROLE_PERMISSIONS[user.role] || [];
    next();
  } catch (err) {
    next(err);
  }
}

/** Fine-grained permission guard — must run after protectAdmin. */
export function requirePermission(permission) {
  return (req, res, next) => {
    const role = req.user?.role;
    const perms = (role && ROLE_PERMISSIONS[role]) || [];
    if (!perms.includes(permission)) {
      return next(ApiError.forbidden(`Insufficient permissions: requires ${permission}`));
    }
    next();
  };
}
