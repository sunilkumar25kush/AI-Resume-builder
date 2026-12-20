import mongoose from "mongoose";

export const AI_FEATURE_KEYS = Object.freeze([
  "resume_generation",
  "jd_tailoring",
  "content_improvement",
  "portfolio_generation",
  "ai_suggestions",
  "readme_generation",
  "health_ping",
]);

export const AI_REQUEST_STATUSES = Object.freeze(["success", "error", "blocked"]);

/**
 * Privacy-safe Gemini API call telemetry log.
 * Stores metadata, timing, token counts (when exposed by Gemini), and error categories —
 * NEVER stores prompts, resume contents, JD text, or candidate PII.
 */
const aiRequestLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, default: null },
    feature: { type: String, enum: AI_FEATURE_KEYS, required: true, index: true },
    model: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: AI_REQUEST_STATUSES, required: true, index: true },
    errorCategory: { type: String, default: "", trim: true, maxlength: 80, index: true },
    httpStatus: { type: Number, default: null },
    durationMs: { type: Number, default: 0, min: 0 },
    promptTokens: { type: Number, default: null, min: 0 },
    completionTokens: { type: Number, default: null, min: 0 },
    totalTokens: { type: Number, default: null, min: 0 },
    tokensExposed: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

aiRequestLogSchema.index({ createdAt: -1 });
aiRequestLogSchema.index({ user: 1, createdAt: -1 });
aiRequestLogSchema.index({ feature: 1, status: 1, createdAt: -1 });
aiRequestLogSchema.index({ status: 1, createdAt: -1 });

export const AiRequestLog = mongoose.model("AiRequestLog", aiRequestLogSchema);
