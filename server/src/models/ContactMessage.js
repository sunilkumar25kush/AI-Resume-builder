import mongoose from "mongoose";

export const SUPPORT_CATEGORIES = Object.freeze([
  "feedback",
  "bug_report",
  "feature_request",
  "support_request",
]);

export const SUPPORT_STATUSES = Object.freeze([
  "open",
  "in_progress",
  "waiting_for_user",
  "resolved",
  "closed",
]);

export const SUPPORT_PRIORITIES = Object.freeze(["low", "medium", "high", "urgent"]);

const internalNoteSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    authorName: { type: String, default: "", trim: true, maxlength: 120 },
    authorEmail: { type: String, default: "", trim: true, lowercase: true, maxlength: 160 },
    authorRole: { type: String, default: "", trim: true, maxlength: 40 },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const ticketReplySchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    authorName: { type: String, default: "", trim: true, maxlength: 120 },
    authorEmail: { type: String, default: "", trim: true, lowercase: true, maxlength: 160 },
    authorRole: { type: String, default: "", trim: true, maxlength: 40 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    deliveryStatus: {
      type: String,
      enum: ["in_app_only", "email_not_configured", "email_sent"],
      default: "email_not_configured",
    },
    deliveryDetail: { type: String, default: "", trim: true, maxlength: 300 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const resolutionHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true, maxlength: 80 },
    summary: { type: String, required: true, trim: true, maxlength: 400 },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    actorEmail: { type: String, default: "", trim: true, lowercase: true, maxlength: 160 },
    actorRole: { type: String, default: "", trim: true, maxlength: 40 },
    previousStatus: { type: String, default: "", trim: true, maxlength: 40 },
    newStatus: { type: String, default: "", trim: true, maxlength: 40 },
    previousPriority: { type: String, default: "", trim: true, maxlength: 40 },
    newPriority: { type: String, default: "", trim: true, maxlength: 40 },
    assignedToEmail: { type: String, default: "", trim: true, lowercase: true, maxlength: 160 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const contactMessageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160, index: true },
    category: {
      type: String,
      enum: SUPPORT_CATEGORIES,
      default: "support_request",
      index: true,
    },
    source: {
      type: String,
      enum: ["contact_page", "app_support"],
      default: "contact_page",
    },
    topic: {
      type: String,
      required: true,
      enum: [
        "General Question",
        "ATS & Resume Support",
        "Portfolio & Export",
        "Bug Report",
        "Feature Request",
        "User Feedback",
        "Data & Account Request",
      ],
      default: "General Question",
    },
    subject: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    ipHash: { type: String, default: "" },
    status: {
      type: String,
      // Canonical + legacy status values kept in enum so existing documents remain valid
      enum: [
        "open",
        "in_progress",
        "waiting_for_user",
        "resolved",
        "closed",
        "new",
        "reviewed",
        "archived",
      ],
      default: "open",
      index: true,
    },
    priority: {
      type: String,
      enum: SUPPORT_PRIORITIES,
      default: "medium",
      index: true,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    assignedAt: { type: Date, default: null },
    adminNotes: { type: String, default: "", trim: true, maxlength: 2000 },
    internalNotes: { type: [internalNoteSchema], default: [] },
    replies: { type: [ticketReplySchema], default: [] },
    resolutionHistory: { type: [resolutionHistorySchema], default: [] },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    resolvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

contactMessageSchema.index({ status: 1, priority: 1, createdAt: -1 });
contactMessageSchema.index({ category: 1, status: 1, createdAt: -1 });
contactMessageSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });

export const ContactMessage = mongoose.model("ContactMessage", contactMessageSchema);
