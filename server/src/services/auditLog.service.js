import mongoose from "mongoose";

import { AdminAuditLog } from "../models/AdminAuditLog.js";
import User from "../models/User.js";

const SENSITIVE_KEY_PATTERN =
  /(password|passhash|secret|token|apikey|api_key|authorization|cookie|privatekey|jwt|gemini_key|credential|smtp_pass)/i;

function extractClientIp(req) {
  if (!req) return "";
  const raw = req.ip || req.headers?.["x-forwarded-for"] || "";
  return String(raw).split(",")[0].trim().replace(/^::ffff:/i, "").slice(0, 80);
}

function inferAuditStatus(action = "", explicitStatus) {
  if (explicitStatus && ["success", "failure", "denied"].includes(explicitStatus)) {
    return explicitStatus;
  }
  const lower = String(action).toLowerCase();
  if (lower.includes("denied") || lower.includes("blocked") || lower.includes("locked")) {
    return "denied";
  }
  if (lower.includes("failed") || lower.includes("error")) {
    return "failure";
  }
  return "success";
}

function sanitizeAuditMetadata(value, depth = 0) {
  if (value === null || value === undefined) return null;
  if (depth > 4) return "[TRUNCATED]";
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeAuditMetadata(item, depth + 1));
  }
  if (typeof value === "object" && !(value instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitizeAuditMetadata(v, depth + 1);
      }
    }
    return out;
  }
  if (typeof value === "string" && value.length > 500) {
    return `${value.slice(0, 500)}…`;
  }
  return value;
}

/**
 * Writes an immutable, server-side audit trail entry for admin auth, RBAC, suspension,
 * support, content, and system configuration actions without crashing caller workflows.
 */
export async function recordAuditLog({
  req = null,
  actor = null,
  actorName = "",
  actorEmail = "",
  actorRole = "",
  action,
  status,
  targetType = "system",
  targetId = "",
  summary = "",
  metadata = null,
}) {
  try {
    if (mongoose.connection.readyState !== 1) return null;

    const actorId = actor || req?.user?._id || null;
    let resolvedName = (actorName || req?.user?.name || "").trim();
    if (!resolvedName && actorId && mongoose.isValidObjectId(actorId)) {
      const u = await User.findById(actorId).select("name").lean();
      resolvedName = (u?.name || "").trim();
    }

    return await AdminAuditLog.create({
      actor: actorId,
      actorName: resolvedName.slice(0, 120),
      actorEmail: (actorEmail || req?.user?.email || "").toLowerCase(),
      actorRole: actorRole || req?.user?.role || "unknown",
      action,
      status: inferAuditStatus(action, status),
      targetType,
      targetId: targetId ? String(targetId) : "",
      summary: String(summary || "").slice(0, 400),
      metadata: sanitizeAuditMetadata(metadata),
      ip: extractClientIp(req),
      userAgent: String(req?.headers?.["user-agent"] || "").slice(0, 300),
    });
  } catch (err) {
    console.error("[audit] Failed to persist AdminAuditLog:", err?.message || err);
    return null;
  }
}

function buildAuditQuery({ action, status, targetType, fromDate, toDate, search, actorEmail } = {}) {
  const query = {};
  if (action && action !== "all") {
    query.action = action;
  }
  if (status && status !== "all") {
    query.status = status;
  }
  if (targetType && targetType !== "all") {
    query.targetType = targetType;
  }
  if (fromDate || toDate) {
    const createdAt = {};
    if (fromDate) {
      const f = new Date(fromDate);
      if (!Number.isNaN(f.getTime())) createdAt.$gte = f;
    }
    if (toDate) {
      const t = new Date(toDate);
      if (!Number.isNaN(t.getTime())) {
        t.setUTCHours(23, 59, 59, 999);
        createdAt.$lte = t;
      }
    }
    if (Object.keys(createdAt).length > 0) query.createdAt = createdAt;
  }

  const term = (search || actorEmail || "").trim();
  if (term) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    const or = [
      { actorEmail: regex },
      { actorName: regex },
      { summary: regex },
      { action: regex },
      { targetId: regex },
      { targetType: regex },
    ];
    if (mongoose.isValidObjectId(term)) {
      or.push({ actor: new mongoose.Types.ObjectId(term) });
    }
    query.$or = or;
  }
  return query;
}

function formatAuditDoc(row) {
  const actorObj = row.actor && typeof row.actor === "object" && row.actor._id ? row.actor : null;
  return {
    _id: String(row._id),
    adminId: actorObj ? String(actorObj._id) : row.actor ? String(row.actor) : "",
    actor: actorObj ? String(actorObj._id) : row.actor ? String(row.actor) : null,
    actorName: row.actorName || actorObj?.name || row.actorEmail || "System / Unknown",
    actorEmail: row.actorEmail || actorObj?.email || "",
    actorRole: row.actorRole || actorObj?.role || "unknown",
    action: row.action,
    status: row.status || inferAuditStatus(row.action),
    targetType: row.targetType || "system",
    targetId: row.targetId || "",
    summary: row.summary || "",
    metadata: row.metadata ?? null,
    ip: row.ip || "",
    userAgent: row.userAgent || "",
    createdAt: row.createdAt,
  };
}

export async function listAuditLogs({
  action,
  status = "all",
  targetType = "all",
  fromDate = "",
  toDate = "",
  search = "",
  actorEmail = "",
  page = 1,
  limit = 25,
} = {}) {
  const query = buildAuditQuery({ action, status, targetType, fromDate, toDate, search, actorEmail });
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (safePage - 1) * safeLimit;

  const [rows, total, distinctActions, distinctTargetTypes, statusCountsAgg] = await Promise.all([
    AdminAuditLog.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("actor", "name email role")
      .select("-__v")
      .lean(),
    AdminAuditLog.countDocuments(query),
    AdminAuditLog.distinct("action"),
    AdminAuditLog.distinct("targetType"),
    AdminAuditLog.aggregate([{ $group: { _id: { $ifNull: ["$status", "success"] }, count: { $sum: 1 } } }]),
  ]);

  const statusCounts = { success: 0, failure: 0, denied: 0 };
  for (const s of statusCountsAgg) {
    if (s._id in statusCounts) statusCounts[s._id] = s.count;
  }

  return {
    logs: rows.map(formatAuditDoc),
    actions: distinctActions.filter(Boolean).sort(),
    targetTypes: distinctTargetTypes.filter(Boolean).sort(),
    stats: {
      totalAll: statusCounts.success + statusCounts.failure + statusCounts.denied,
      successCount: statusCounts.success,
      failureCount: statusCounts.failure,
      deniedCount: statusCounts.denied,
    },
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

function escapeCsvCell(value) {
  let str = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export async function exportAuditLogs({
  actor,
  req,
  action = "all",
  status = "all",
  targetType = "all",
  fromDate = "",
  toDate = "",
  search = "",
  format = "csv",
} = {}) {
  const query = buildAuditQuery({ action, status, targetType, fromDate, toDate, search });
  const rows = await AdminAuditLog.find(query)
    .sort({ createdAt: -1 })
    .limit(1000)
    .populate("actor", "name email role")
    .select("-__v")
    .lean();

  const items = rows.map(formatAuditDoc);

  await recordAuditLog({
    req,
    actor: actor?._id,
    actorName: actor?.name,
    actorEmail: actor?.email,
    actorRole: actor?.role,
    action: "admin.audit.exported",
    status: "success",
    targetType: "audit_log",
    targetId: format,
    summary: `Exported ${items.length} audit log records (${format.toUpperCase()})`,
    metadata: { action, status, targetType, format, count: items.length },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  if (format === "json") {
    return {
      filename: `resumebuddy-audit-logs-${stamp}.json`,
      contentType: "application/json; charset=utf-8",
      body: JSON.stringify(items, null, 2),
    };
  }

  const headers = [
    "Timestamp (UTC)",
    "Admin ID",
    "Admin Name",
    "Admin Email",
    "Role",
    "Action",
    "Status",
    "Target Type",
    "Target ID",
    "IP Address",
    "Summary",
    "Metadata",
  ];
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const r of items) {
    lines.push(
      [
        r.createdAt ? new Date(r.createdAt).toISOString() : "",
        r.adminId,
        r.actorName,
        r.actorEmail,
        r.actorRole,
        r.action,
        r.status,
        r.targetType,
        r.targetId,
        r.ip,
        r.summary,
        r.metadata ? JSON.stringify(r.metadata) : "",
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return {
    filename: `resumebuddy-audit-logs-${stamp}.csv`,
    contentType: "text/csv; charset=utf-8",
    body: `${lines.join("\r\n")}\r\n`,
  };
}
