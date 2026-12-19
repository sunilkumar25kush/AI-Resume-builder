import mongoose from "mongoose";

const adminAuditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    actorEmail: { type: String, default: "", trim: true, lowercase: true, maxlength: 160, index: true },
    actorRole: { type: String, default: "unknown", trim: true, maxlength: 40 },
    action: { type: String, required: true, trim: true, maxlength: 100, index: true },
    targetType: { type: String, default: "system", trim: true, maxlength: 60 },
    targetId: { type: String, default: "", trim: true, maxlength: 120 },
    summary: { type: String, default: "", trim: true, maxlength: 400 },
    metadata: { type: mongoose.Schema.Types.Mixed, default: null },
    ip: { type: String, default: "", maxlength: 80 },
    userAgent: { type: String, default: "", maxlength: 300 },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

adminAuditLogSchema.index({ createdAt: -1 });
adminAuditLogSchema.index({ action: 1, createdAt: -1 });
adminAuditLogSchema.index({ targetId: 1, createdAt: -1 });

export const AdminAuditLog = mongoose.model("AdminAuditLog", adminAuditLogSchema);
