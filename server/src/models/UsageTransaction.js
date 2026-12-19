import mongoose from "mongoose";

export const BILLING_OPERATIONS = [
  "resume_creation",
  "resume_upload_parse",
  "ats_analysis",
  "ai_optimization",
  "ai_resume_generation",
  "pdf_export",
  "docx_export",
  "portfolio_generation",
  "portfolio_export",
];

const usageTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    operation: { type: String, enum: BILLING_OPERATIONS, required: true, index: true },
    resourceId: { type: String, default: "" },
    idempotencyKey: { type: String, trim: true, maxlength: 160 },
    creditsRequired: { type: Number, default: 0, min: 0 },
    creditsCharged: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["completed", "cached", "blocked", "failed"], default: "completed" },
    description: { type: String, default: "", maxlength: 300 },
    metadata: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

// Guarantees retries with the same idempotency key never double-deduct or duplicate transactions
usageTransactionSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } },
);
usageTransactionSchema.index({ user: 1, createdAt: -1 });
usageTransactionSchema.index({ operation: 1, status: 1, createdAt: -1 });
usageTransactionSchema.index({ resourceId: 1, createdAt: -1 });

export const UsageTransaction = mongoose.model("UsageTransaction", usageTransactionSchema);
