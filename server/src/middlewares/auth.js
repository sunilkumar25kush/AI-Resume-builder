import mongoose from "mongoose";
import { GUEST_EXPLORER_EMAIL, REQUIRE_AUTH, ROLES } from "../constants/index.js";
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
        return next();
      }
      throw ApiError.unauthorized("Not authenticated");
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (err) {
      if (!REQUIRE_AUTH) {
        req.user = await resolveGuestUser();
        return next();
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
        return next();
      }
      throw ApiError.unauthorized("Account unavailable");
    }

    req.user = user;
    next();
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

/** Role-based access control — must run after protect. */
export function restrictTo(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(ApiError.forbidden("Insufficient permissions"));
    }
    next();
  };
}
