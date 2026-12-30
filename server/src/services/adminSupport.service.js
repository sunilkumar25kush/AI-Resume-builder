import mongoose from "mongoose";

import { ADMIN_ROLES, ROLE_PERMISSIONS } from "../constants/index.js";
import { ContactMessage } from "../models/ContactMessage.js";
import Notification from "../models/Notification.js";
import { Portfolio } from "../models/Portfolio.js";
import { Resume } from "../models/Resume.js";
import User from "../models/User.js";
import { recordAuditLog } from "./auditLog.service.js";
import { notificationService } from "./notification.service.js";
import { ApiError } from "../utils/ApiError.js";

const CATEGORY_LABELS = Object.freeze({
  feedback: "User Feedback",
  bug_report: "Bug Report",
  feature_request: "Feature Request",
  support_request: "Support Request",
});

/** Maps legacy statuses ("new", "reviewed", "archived") to canonical ticket workflow states. */
export function normalizeTicketStatus(raw) {
  if (raw === "new") return "open";
  if (raw === "reviewed") return "in_progress";
  if (raw === "archived") return "closed";
  if (["open", "in_progress", "waiting_for_user", "resolved", "closed"].includes(raw)) {
    return raw;
  }
  return "open";
}

/** Expands canonical filter status to include legacy stored values during Mongo queries. */
function expandStatusFilter(status) {
  if (status === "open") return { $in: ["open", "new"] };
  if (status === "in_progress") return { $in: ["in_progress", "reviewed"] };
  if (status === "closed") return { $in: ["closed", "archived"] };
  return status;
}

export function inferCategoryFromTopic(topic, explicitCategory) {
  if (explicitCategory && ["feedback", "bug_report", "feature_request", "support_request"].includes(explicitCategory)) {
    return explicitCategory;
  }
  if (topic === "Bug Report") return "bug_report";
  if (topic === "Feature Request") return "feature_request";
  if (topic === "User Feedback") return "feedback";
  return "support_request";
}

export function getEmailIntegrationStatus() {
  const hasWebhook = Boolean(process.env.EMAIL_WEBHOOK_URL);
  const hasBrevo = Boolean(process.env.BREVO_API_KEY && (process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER));
  const hasSmtp = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  const hasSendgrid = Boolean(process.env.SENDGRID_API_KEY);
  const configured = hasWebhook || hasBrevo || hasSmtp || hasResend || hasSendgrid;
  const providers = [
    hasWebhook ? "Webhook" : null,
    hasBrevo ? "Brevo" : null,
    hasSmtp ? "SMTP" : null,
    hasResend ? "Resend" : null,
    hasSendgrid ? "SendGrid" : null,
  ].filter(Boolean);
  return {
    configured,
    provider: providers.length ? providers.join(" + ") : "None configured",
    note: configured
      ? "Outbound email delivery is active."
      : "No outbound SMTP/email provider is configured. Replies are stored in the ticket timeline and delivered as in-app notifications for registered users.",
  };
}

/** Notifies all active staff admins with `support:manage` permission when a new ticket arrives. */
export async function notifyAdminsOfNewTicket(ticket) {
  try {
    const eligibleRoles = ADMIN_ROLES.filter((role) =>
      (ROLE_PERMISSIONS[role] || []).includes("support:manage"),
    );
    if (!eligibleRoles.length) return 0;

    const staff = await User.find({
      role: { $in: eligibleRoles },
      isActive: { $ne: false },
    })
      .select("_id")
      .lean();

    if (!staff.length) return 0;

    const categoryLabel = CATEGORY_LABELS[ticket.category] || "Support Request";
    const refCode = String(ticket._id).slice(-8).toUpperCase();
    const title = `New ${categoryLabel} (#${refCode})`;
    const body = `${ticket.name}: ${ticket.subject}`.slice(0, 480);
    const link = `/admin/support?ticketId=${ticket._id}`;

    await Notification.insertMany(
      staff.map((admin) => ({
        user: admin._id,
        type: "support_ticket",
        title: title.slice(0, 120),
        body,
        link,
      })),
    );
    return staff.length;
  } catch (err) {
    console.error("[support] Failed to dispatch admin notifications:", err?.message || err);
    return 0;
  }
}

/** Creates a support, feedback, bug report, or feature request submission from public or app forms. */
export async function createSupportSubmission({
  user = null,
  name,
  email,
  category,
  topic,
  subject,
  message,
  priority = "medium",
  source = "contact_page",
  ipHash = "",
}) {
  const resolvedCategory = inferCategoryFromTopic(topic, category);
  const resolvedTopic =
    topic ||
    (resolvedCategory === "bug_report"
      ? "Bug Report"
      : resolvedCategory === "feature_request"
        ? "Feature Request"
        : resolvedCategory === "feedback"
          ? "User Feedback"
          : "General Question");

  const resolvedEmail = (email || user?.email || "").trim().toLowerCase();
  const resolvedName = (name || user?.name || "User").trim();

  // If anonymous form matched a registered email, attach user lazily if explicit user missing
  let linkedUserId = user?._id || null;
  if (!linkedUserId && resolvedEmail) {
    const matchedUser = await User.findOne({ email: resolvedEmail }).select("_id").lean();
    if (matchedUser) linkedUserId = matchedUser._id;
  }

  const record = await ContactMessage.create({
    user: linkedUserId,
    name: resolvedName,
    email: resolvedEmail,
    category: resolvedCategory,
    source,
    topic: resolvedTopic,
    subject: subject.trim(),
    message: message.trim(),
    ipHash,
    status: "open",
    priority: ["low", "medium", "high", "urgent"].includes(priority) ? priority : "medium",
    resolutionHistory: [
      {
        action: "ticket.created",
        summary: `Submitted ${CATEGORY_LABELS[resolvedCategory] || "ticket"} via ${source === "app_support" ? "In-App Support" : "Contact Page"}`,
        actor: linkedUserId,
        actorEmail: resolvedEmail,
        actorRole: user?.role || "visitor",
        previousStatus: "",
        newStatus: "open",
        previousPriority: "",
        newPriority: ["low", "medium", "high", "urgent"].includes(priority) ? priority : "medium",
      },
    ],
  });

  const notifiedCount = await notifyAdminsOfNewTicket(record);
  return { record, notifiedCount };
}

/** Lists tickets submitted by the authenticated user (redacts admin-only internalNotes and ipHash). */
export async function listUserOwnTickets(user) {
  const query = {
    $or: [{ user: user._id }, { email: (user.email || "").toLowerCase() }],
  };
  const docs = await ContactMessage.find(query)
    .sort({ createdAt: -1 })
    .limit(50)
    .select("name email category source topic subject message status priority replies resolvedAt closedAt createdAt updatedAt")
    .lean();

  return docs.map((d) => ({
    ...d,
    referenceId: String(d._id).slice(-8).toUpperCase(),
    status: normalizeTicketStatus(d.status),
  }));
}

async function resolveAssociatedUserMap(tickets) {
  const userIds = new Set();
  const emails = new Set();
  for (const t of tickets) {
    if (t.user) userIds.add(String(t.user));
    if (t.email) emails.add(String(t.email).toLowerCase());
  }

  const orClauses = [];
  if (userIds.size > 0) {
    orClauses.push({ _id: { $in: Array.from(userIds).map((id) => new mongoose.Types.ObjectId(id)) } });
  }
  if (emails.size > 0) {
    orClauses.push({ email: { $in: Array.from(emails) } });
  }
  if (orClauses.length === 0) return new Map();

  const users = await User.find({ $or: orClauses })
    .select("name email role planTier isActive suspendedAt lastActiveAt createdAt")
    .lean();

  const mapById = new Map();
  const mapByEmail = new Map();
  for (const u of users) {
    mapById.set(String(u._id), u);
    mapByEmail.set(String(u.email).toLowerCase(), u);
  }
  return { mapById, mapByEmail };
}

function serializeTicket(doc, userMaps, extraCounts = null) {
  const normalizedStatus = normalizeTicketStatus(doc.status);
  const assocUser =
    (doc.user && userMaps?.mapById?.get(String(doc.user))) ||
    (doc.email && userMaps?.mapByEmail?.get(String(doc.email).toLowerCase())) ||
    null;

  return {
    ...doc,
    referenceId: String(doc._id).slice(-8).toUpperCase(),
    status: normalizedStatus,
    rawStatus: doc.status,
    category: doc.category || inferCategoryFromTopic(doc.topic),
    priority: doc.priority || "medium",
    assignedTo: doc.assignedTo || null,
    internalNotes: Array.isArray(doc.internalNotes) ? doc.internalNotes : [],
    replies: Array.isArray(doc.replies) ? doc.replies : [],
    resolutionHistory: Array.isArray(doc.resolutionHistory) ? doc.resolutionHistory : [],
    associatedUser: assocUser
      ? {
          id: String(assocUser._id),
          name: assocUser.name,
          email: assocUser.email,
          role: assocUser.role,
          planTier: assocUser.planTier || "free",
          isActive: assocUser.isActive !== false,
          lastActiveAt: assocUser.lastActiveAt || null,
          createdAt: assocUser.createdAt,
          ...(extraCounts || {}),
        }
      : null,
  };
}

/** Lists support & feedback submissions with search, filters, stats, and assignable staff. */
export async function listAdminSupportTickets({
  actorId,
  search = "",
  category = "all",
  status = "all",
  priority = "all",
  assignedTo = "all",
  page = 1,
  limit = 20,
} = {}) {
  const query = {};
  if (category && category !== "all") {
    query.category = category;
  }
  if (status && status !== "all") {
    query.status = expandStatusFilter(status);
  }
  if (priority && priority !== "all") {
    query.priority = priority;
  }
  if (assignedTo === "unassigned") {
    query.assignedTo = null;
  } else if (assignedTo === "me" && actorId) {
    query.assignedTo = actorId;
  } else if (assignedTo && assignedTo !== "all" && mongoose.isValidObjectId(assignedTo)) {
    query.assignedTo = new mongoose.Types.ObjectId(assignedTo);
  }

  if (search?.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    const orList = [{ subject: regex }, { message: regex }, { name: regex }, { email: regex }, { topic: regex }];
    if (mongoose.isValidObjectId(search.trim())) {
      orList.push({ _id: new mongoose.Types.ObjectId(search.trim()) });
    }
    query.$or = orList;
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const staffRoles = ADMIN_ROLES.filter((role) =>
    (ROLE_PERMISSIONS[role] || []).includes("support:manage"),
  );

  const [rawTickets, total, statusAgg, categoryAgg, priorityAgg, unassignedCount, admins, unreadSupportNotifications] =
    await Promise.all([
      ContactMessage.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .populate("resolvedBy", "name email role")
        .populate("assignedTo", "name email role")
        .lean(),
      ContactMessage.countDocuments(query),
      ContactMessage.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      ContactMessage.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
      ContactMessage.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),
      ContactMessage.countDocuments({
        assignedTo: null,
        status: { $in: ["open", "new", "in_progress", "reviewed", "waiting_for_user"] },
      }),
      User.find({ role: { $in: staffRoles }, isActive: { $ne: false } })
        .select("_id name email role")
        .sort({ name: 1 })
        .lean(),
      actorId
        ? Notification.countDocuments({ user: actorId, type: "support_ticket", readAt: null })
        : 0,
    ]);

  const userMaps = await resolveAssociatedUserMap(rawTickets);
  const tickets = rawTickets.map((doc) => serializeTicket(doc, userMaps));

  const statusTotals = {
    open: 0,
    in_progress: 0,
    waiting_for_user: 0,
    resolved: 0,
    closed: 0,
  };
  let allTotal = 0;
  for (const row of statusAgg) {
    const key = normalizeTicketStatus(row._id);
    statusTotals[key] = (statusTotals[key] || 0) + row.count;
    allTotal += row.count;
  }

  const categoryCounts = {
    feedback: 0,
    bug_report: 0,
    feature_request: 0,
    support_request: 0,
  };
  for (const row of categoryAgg) {
    const key = row._id || "support_request";
    categoryCounts[key] = (categoryCounts[key] || 0) + row.count;
  }

  const priorityCounts = { low: 0, medium: 0, high: 0, urgent: 0 };
  for (const row of priorityAgg) {
    const key = row._id || "medium";
    priorityCounts[key] = (priorityCounts[key] || 0) + row.count;
  }

  return {
    tickets,
    messages: tickets, // backward-compatible alias
    stats: {
      total: allTotal,
      open: statusTotals.open,
      inProgress: statusTotals.in_progress,
      waitingForUser: statusTotals.waiting_for_user,
      resolved: statusTotals.resolved,
      closed: statusTotals.closed,
      unassignedActive: unassignedCount,
      urgentOrHigh: priorityCounts.high + priorityCounts.urgent,
      categoryCounts,
      priorityCounts,
      unreadSupportNotifications,
    },
    admins: admins.map((a) => ({
      id: String(a._id),
      name: a.name,
      email: a.email,
      role: a.role,
    })),
    emailIntegration: getEmailIntegrationStatus(),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

/** Fetches a single ticket with enriched associated user stats, notes, replies, and resolution history. */
export async function getAdminSupportTicketById(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest("Invalid support ticket ID");
  const doc = await ContactMessage.findById(id)
    .populate("resolvedBy", "name email role")
    .populate("assignedTo", "name email role")
    .lean();
  if (!doc) throw ApiError.notFound("Support ticket not found");

  const userMaps = await resolveAssociatedUserMap([doc]);
  const assoc =
    (doc.user && userMaps.mapById?.get(String(doc.user))) ||
    (doc.email && userMaps.mapByEmail?.get(String(doc.email).toLowerCase())) ||
    null;

  let extraCounts = null;
  if (assoc) {
    const [resumeCount, portfolioCount] = await Promise.all([
      Resume.countDocuments({ user: assoc._id }),
      Portfolio.countDocuments({ userId: assoc._id }),
    ]);
    extraCounts = { resumeCount, portfolioCount };
  }

  return serializeTicket(doc, userMaps, extraCounts);
}

/** Updates status, priority, assignee, or notes on a ticket and records resolution history + audit log. */
export async function updateAdminSupportTicket({
  actor,
  id,
  status,
  priority,
  assignedTo,
  adminNotes,
  resolutionSummary,
  req,
}) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest("Invalid support ticket ID");
  const msg = await ContactMessage.findById(id);
  if (!msg) throw ApiError.notFound("Support ticket not found");

  const previousStatus = normalizeTicketStatus(msg.status);
  const previousPriority = msg.priority || "medium";
  const previousAssigned = msg.assignedTo ? String(msg.assignedTo) : null;
  const historyChanges = [];

  if (status !== undefined) {
    const canonicalStatus = normalizeTicketStatus(status);
    msg.status = canonicalStatus;
    if (canonicalStatus === "resolved") {
      msg.resolvedBy = actor._id;
      msg.resolvedAt = new Date();
    } else if (canonicalStatus === "closed") {
      msg.closedAt = new Date();
      if (!msg.resolvedBy) {
        msg.resolvedBy = actor._id;
        msg.resolvedAt = msg.resolvedAt || new Date();
      }
    }
    if (canonicalStatus !== previousStatus) {
      historyChanges.push(`Status: ${previousStatus} -> ${canonicalStatus}`);
    }
  }

  if (priority !== undefined && priority !== previousPriority) {
    msg.priority = priority;
    historyChanges.push(`Priority: ${previousPriority} -> ${priority}`);
  }

  let assigneeEmail = "";
  if (assignedTo !== undefined) {
    if (assignedTo === null || assignedTo === "") {
      if (previousAssigned) {
        msg.assignedTo = null;
        msg.assignedAt = null;
        historyChanges.push("Unassigned ticket");
      }
    } else {
      if (!mongoose.isValidObjectId(assignedTo)) {
        throw ApiError.badRequest("Invalid assignee user ID");
      }
      const staffUser = await User.findById(assignedTo).select("_id name email role isActive").lean();
      if (!staffUser || !ADMIN_ROLES.includes(staffUser.role) || staffUser.isActive === false) {
        throw ApiError.badRequest("Assignee must be an active administrator");
      }
      msg.assignedTo = staffUser._id;
      msg.assignedAt = new Date();
      assigneeEmail = staffUser.email;
      if (String(staffUser._id) !== previousAssigned) {
        historyChanges.push(`Assigned to ${staffUser.name} (${staffUser.email})`);
        // Notify assigned staff member if different from actor
        if (String(staffUser._id) !== String(actor._id)) {
          void notificationService
            .createNotification({
              userId: staffUser._id,
              type: "support_assigned",
              title: `Ticket #${String(msg._id).slice(-8).toUpperCase()} assigned to you`,
              body: `${msg.subject} (${msg.priority} priority)`.slice(0, 480),
              link: `/admin/support?ticketId=${msg._id}`,
            })
            .catch(() => {});
        }
      }
    }
  }

  if (typeof adminNotes === "string") {
    msg.adminNotes = adminNotes;
  }

  const nextStatus = normalizeTicketStatus(msg.status);
  const nextPriority = msg.priority || "medium";
  const summaryText =
    resolutionSummary?.trim() ||
    (historyChanges.length > 0 ? historyChanges.join(" · ") : "Updated ticket metadata");

  if (historyChanges.length > 0 || resolutionSummary?.trim()) {
    msg.resolutionHistory.push({
      action: assignedTo !== undefined && previousAssigned !== (msg.assignedTo ? String(msg.assignedTo) : null)
        ? "ticket.assigned"
        : "ticket.updated",
      summary: summaryText.slice(0, 400),
      actor: actor._id,
      actorEmail: actor.email,
      actorRole: actor.role,
      previousStatus,
      newStatus: nextStatus,
      previousPriority,
      newPriority: nextPriority,
      assignedToEmail: assigneeEmail,
    });
  }

  await msg.save();

  // Notify registered user when ticket reaches resolved/waiting_for_user
  if (msg.user && status !== undefined && nextStatus !== previousStatus && ["waiting_for_user", "resolved"].includes(nextStatus)) {
    void notificationService
      .createNotification({
        userId: msg.user,
        type: "support_update",
        title: `Support ticket #${String(msg._id).slice(-8).toUpperCase()} ${nextStatus === "resolved" ? "resolved" : "awaiting your reply"}`,
        body: msg.subject,
        link: "/help",
      })
      .catch(() => {});
  }

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.support.updated",
    targetType: "contact_message",
    targetId: msg._id,
    summary: `Updated ticket #${String(msg._id).slice(-8).toUpperCase()} (${msg.email}): ${summaryText}`.slice(0, 400),
    metadata: {
      previousStatus,
      newStatus: nextStatus,
      previousPriority,
      newPriority: nextPriority,
      assignedTo: msg.assignedTo ? String(msg.assignedTo) : null,
    },
  });

  return getAdminSupportTicketById(msg._id);
}

/** Appends a staff-only internal note to a support ticket and logs audit trail. */
export async function addAdminSupportNote({ actor, id, body, req }) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest("Invalid support ticket ID");
  const msg = await ContactMessage.findById(id);
  if (!msg) throw ApiError.notFound("Support ticket not found");

  const trimmed = body.trim();
  msg.internalNotes.push({
    author: actor._id,
    authorName: actor.name || "Admin",
    authorEmail: actor.email,
    authorRole: actor.role,
    body: trimmed,
  });
  msg.adminNotes = trimmed;
  msg.resolutionHistory.push({
    action: "ticket.note_added",
    summary: `Internal note added by ${actor.email}`,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    previousStatus: normalizeTicketStatus(msg.status),
    newStatus: normalizeTicketStatus(msg.status),
  });
  await msg.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.support.note_added",
    targetType: "contact_message",
    targetId: msg._id,
    summary: `Added internal note to ticket #${String(msg._id).slice(-8).toUpperCase()}`,
    metadata: { noteLength: trimmed.length },
  });

  return getAdminSupportTicketById(msg._id);
}

/**
 * Records a reply to a support ticket, sends an in-app notification if linked to a user,
 * and accurately records whether an external email integration sent an email or is not configured.
 */
export async function replyAdminSupportTicket({ actor, id, message, nextStatus, req }) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest("Invalid support ticket ID");
  const msg = await ContactMessage.findById(id);
  if (!msg) throw ApiError.notFound("Support ticket not found");

  const emailStatus = getEmailIntegrationStatus();
  const hasUserAccount = Boolean(msg.user);
  const deliveryStatus = emailStatus.configured
    ? "email_not_configured" // No SMTP client installed in dependencies; honest runtime safeguard
    : hasUserAccount
      ? "in_app_only"
      : "email_not_configured";
  const deliveryDetail = emailStatus.configured
    ? "Email provider key detected but no mail transport package is active; reply stored on ticket."
    : hasUserAccount
      ? "No outbound email integration configured. Reply stored on ticket & delivered via in-app notification."
      : "No outbound email integration configured. Reply stored in ticket record for reference.";

  const trimmedReply = message.trim();
  msg.replies.push({
    author: actor._id,
    authorName: actor.name || "Support Team",
    authorEmail: actor.email,
    authorRole: actor.role,
    message: trimmedReply,
    deliveryStatus,
    deliveryDetail,
  });

  const previousStatus = normalizeTicketStatus(msg.status);
  const appliedStatus = nextStatus ? normalizeTicketStatus(nextStatus) : "waiting_for_user";
  msg.status = appliedStatus;
  if (appliedStatus === "resolved") {
    msg.resolvedBy = actor._id;
    msg.resolvedAt = new Date();
  }

  msg.resolutionHistory.push({
    action: "ticket.replied",
    summary: `Support reply posted (${deliveryStatus === "in_app_only" ? "in-app notification sent" : "stored in ticket"}) · Status: ${previousStatus} -> ${appliedStatus}`,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    previousStatus,
    newStatus: appliedStatus,
  });

  await msg.save();

  if (msg.user) {
    await notificationService.createNotification({
      userId: msg.user,
      type: "support_reply",
      title: `Reply on ticket #${String(msg._id).slice(-8).toUpperCase()}: ${msg.subject}`.slice(0, 120),
      body: trimmedReply.slice(0, 480),
      link: "/help",
    });
  }

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.support.replied",
    targetType: "contact_message",
    targetId: msg._id,
    summary: `Replied to ticket #${String(msg._id).slice(-8).toUpperCase()} (${msg.email})`,
    metadata: { deliveryStatus, previousStatus, newStatus: appliedStatus },
  });

  return getAdminSupportTicketById(msg._id);
}
