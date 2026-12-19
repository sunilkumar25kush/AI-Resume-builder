import mongoose from "mongoose";

import { AdminAuditLog } from "../models/AdminAuditLog.js";

function extractClientIp(req) {
  if (!req) return "";
  const raw = req.ip || req.headers?.["x-forwarded-for"] || "";
  return String(raw).split(",")[0].trim().replace(/^::ffff:/i, "").slice(0, 80);
}

/**
 * Writes an immutable audit trail entry for admin auth, RBAC, suspension,
 * support, and content actions without crashing caller workflows on telemetry failure.
 */
export async function recordAuditLog({
  req = null,
  actor = null,
  actorEmail = "",
  actorRole = "",
  action,
  targetType = "system",
  targetId = "",
  summary = "",
  metadata = null,
}) {
  try {
    if (mongoose.connection.readyState !== 1) return null;

    return await AdminAuditLog.create({
      actor: actor || req?.user?._id || null,
      actorEmail: (actorEmail || req?.user?.email || "").toLowerCase(),
      actorRole: actorRole || req?.user?.role || "unknown",
      action,
      targetType,
      targetId: targetId ? String(targetId) : "",
      summary: String(summary || "").slice(0, 400),
      metadata,
      ip: extractClientIp(req),
      userAgent: String(req?.headers?.["user-agent"] || "").slice(0, 300),
    });
  } catch (err) {
    console.error("[audit] Failed to persist AdminAuditLog:", err?.message || err);
    return null;
  }
}

export async function listAuditLogs({ action, actorEmail, page = 1, limit = 25 } = {}) {
  const query = {};
  if (action && action !== "all") {
    query.action = action;
  }
  if (actorEmail?.trim()) {
    const escaped = actorEmail.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { actorEmail: new RegExp(escaped, "i") },
      { summary: new RegExp(escaped, "i") },
      { action: new RegExp(escaped, "i") },
    ];
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (safePage - 1) * safeLimit;

  const [logs, total, distinctActions] = await Promise.all([
    AdminAuditLog.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select("-__v")
      .lean(),
    AdminAuditLog.countDocuments(query),
    AdminAuditLog.distinct("action"),
  ]);

  return {
    logs,
    actions: distinctActions.sort(),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}
