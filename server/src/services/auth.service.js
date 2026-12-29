import crypto from "node:crypto";

import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";

import { env } from "../config/env.js";
import { ADMIN_LOCKOUT, HTTP_STATUS, ROLES } from "../constants/index.js";
import User from "../models/User.js";
import { resolveFrontendUrl, sendPasswordResetEmail } from "./email.service.js";
import { notificationService } from "./notification.service.js";
import { getEffectiveSystemSettings } from "./systemSettings.service.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken } from "../utils/token.js";

const googleClient = env.GOOGLE_CLIENT_ID
  ? new OAuth2Client(env.GOOGLE_CLIENT_ID)
  : null;

const DUP_KEY_CODE = 11000;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const RESET_TOKEN_EXPIRY_MINUTES = 15;

/** Deterministic hash for reset tokens so they can be queried (bcrypt is salted → not queryable). */
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

async function issueAuthPayload(user) {
  const tokenVersion = user.tokenVersion ?? 0;
  const now = new Date();
  await User.updateOne(
    { _id: user._id },
    { $set: { lastLoginAt: now, failedLoginAttempts: 0, lockUntil: null } },
  );
  user.lastLoginAt = now;
  const token = signToken({ sub: user._id.toString(), role: user.role, tv: tokenVersion });
  return { user: user.toSafeJSON(), token };
}

async function register({ name, email, password }) {
  const settings = await getEffectiveSystemSettings();
  if (!settings.registrationEnabled) {
    throw ApiError.forbidden("New user registrations are currently disabled by an administrator.");
  }

  const normalizedEmail = String(email || "").trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
  if (existing) {
    if (!existing.passwordHash) {
      // User registered via Google OAuth previously — set their password now so they can log in with password too
      existing.passwordHash = await hashPassword(password);
      if (!existing.name && name) existing.name = name;
      await existing.save();
      return issueAuthPayload(existing);
    }
    throw ApiError.conflict("An account with this email already exists. Please log in instead.");
  }

  let user;
  try {
    user = await User.create({ name, email: normalizedEmail, passwordHash: await hashPassword(password) });
  } catch (err) {
    if (err.code === DUP_KEY_CODE) {
      throw ApiError.conflict("An account with this email already exists. Please log in instead.");
    }
    throw err;
  }

  // Welcome notification — only sent for genuinely new accounts.
  await notificationService.createNotification({
    userId: user._id,
    type: "info",
    title: "Welcome to AI Resume Builder! 👋",
    body: "Upload your first resume or paste a job description to get AI-powered suggestions.",
    link: "/",
  });

  return issueAuthPayload(user);
}

async function login({ email, password }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash +failedLoginAttempts +lockUntil");
  if (!user) throw ApiError.unauthorized("Invalid email or password");
  if (!user.isActive) {
    const detail = user.suspendedReason ? `: ${user.suspendedReason}` : "";
    throw ApiError.forbidden(`This account has been suspended${detail}`);
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    const mins = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    throw new ApiError(
      HTTP_STATUS.LOCKED,
      `Too many failed login attempts. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`,
    );
  }

  if (!user.passwordHash) {
    throw ApiError.badRequest("This account was created using Google Sign-In. Please sign in with Google or reset your password.");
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
    throw ApiError.unauthorized("Invalid email or password");
  }

  return issueAuthPayload(user);
}

async function getMe(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.unauthorized("Account no longer exists");
  return user.toSafeJSON();
}

async function forgotPassword({ email }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  // Never reveal whether an email exists or account status — same generic response either way.
  if (!user || !user.isActive) {
    return { sent: false };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordResetToken: hashedToken,
        passwordResetExpires: expiresAt,
      },
    },
  );

  const resetUrl = `${resolveFrontendUrl()}/reset-password?token=${encodeURIComponent(rawToken)}`;

  try {
    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
      expiresInMinutes: RESET_TOKEN_EXPIRY_MINUTES,
    });
  } catch (err) {
    // Clear stored reset token so a failed delivery cannot leave a pending token behind.
    await User.updateOne(
      { _id: user._id, passwordResetToken: hashedToken },
      { $unset: { passwordResetToken: 1, passwordResetExpires: 1 } },
    ).catch(() => {});

    const status = err?.code === "EMAIL_NOT_CONFIGURED" ? HTTP_STATUS.SERVICE_UNAVAILABLE : HTTP_STATUS.BAD_GATEWAY;
    throw new ApiError(status, "Unable to send password reset email right now. Please try again later.");
  }

  return { sent: true };
}

async function validateResetToken({ token }) {
  const normalizedToken = String(token || "").trim();
  if (!normalizedToken) return { valid: false };

  const user = await User.findOne({
    passwordResetToken: hashToken(normalizedToken),
    passwordResetExpires: { $gt: new Date() },
  }).select("_id isActive");

  return { valid: Boolean(user && user.isActive) };
}

async function resetPassword({ token, password }) {
  const hashedToken = hashToken(String(token || "").trim());
  const existing = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!existing || !existing.isActive) {
    throw ApiError.badRequest("This password reset link is invalid or has expired. Please request a new one.");
  }

  const newPasswordHash = await hashPassword(password);
  const updated = await User.findOneAndUpdate(
    {
      _id: existing._id,
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    },
    {
      $set: {
        passwordHash: newPasswordHash,
        failedLoginAttempts: 0,
        lockUntil: null,
        tokenVersion: (existing.tokenVersion ?? 0) + 1,
      },
      $unset: {
        passwordResetToken: 1,
        passwordResetExpires: 1,
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw ApiError.badRequest("This password reset link is invalid or has already been used.");
  }
}

async function googleAuth({ credential }) {
  if (!googleClient) throw ApiError.badRequest("Google login is not configured on this server");

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (err) {
    console.error("[auth] Google ID token verification failed:", err?.message);
    throw ApiError.unauthorized(`Google verification failed: ${err?.message || "Invalid credential"}`);
  }

  if (!payload || !payload.email) {
    throw ApiError.unauthorized("Google token did not contain a valid email address");
  }

  const { sub: googleId, email, name, picture } = payload;
  const normalizedEmail = email.trim().toLowerCase();

  let user = await User.findOne({ $or: [{ googleId }, { email: normalizedEmail }] });
  if (!user) {
    const settings = await getEffectiveSystemSettings();
    if (!settings.registrationEnabled || !settings.allowGoogleSignUp) {
      throw ApiError.forbidden("New account sign-ups via Google are currently disabled by an administrator.");
    }
    try {
      user = await User.create({
        name: name ?? normalizedEmail.split("@")[0],
        email: normalizedEmail,
        googleId,
        avatar: picture ?? "",
        role: ROLES.USER,
      });
    } catch (err) {
      if (err.code === DUP_KEY_CODE) {
        user = await User.findOne({ email: normalizedEmail });
      } else {
        throw err;
      }
    }
  } else {
    // If account was created with email/password, link googleId and avatar if not present
    let changed = false;
    if (!user.googleId) {
      user.googleId = googleId;
      changed = true;
    }
    if (!user.avatar && picture) {
      user.avatar = picture;
      changed = true;
    }
    if (changed) {
      await user.save().catch(() => {});
    }
  }

  if (!user.isActive) throw ApiError.forbidden("This account has been deactivated");
  return issueAuthPayload(user);
}

async function hashPassword(password) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
}

export const authService = {
  register,
  login,
  getMe,
  forgotPassword,
  validateResetToken,
  resetPassword,
  googleAuth,
};
