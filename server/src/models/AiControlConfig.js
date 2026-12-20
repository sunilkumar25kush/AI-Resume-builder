import mongoose from "mongoose";

export const SUPPORTED_GEMINI_MODELS = Object.freeze([
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
]);

const enabledFeaturesSchema = new mongoose.Schema(
  {
    resume_generation: { type: Boolean, default: true },
    jd_tailoring: { type: Boolean, default: true },
    content_improvement: { type: Boolean, default: true },
    portfolio_generation: { type: Boolean, default: true },
    ai_suggestions: { type: Boolean, default: true },
    readme_generation: { type: Boolean, default: true },
  },
  { _id: false },
);

const aiControlConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: "global", unique: true, trim: true },
    activeModel: { type: String, default: "gemini-2.5-flash", trim: true, maxlength: 100 },
    enabledFeatures: { type: enabledFeaturesSchema, default: () => ({}) },
    globalDailyLimit: { type: Number, default: null, min: 0 },
    globalMonthlyLimit: { type: Number, default: null, min: 0 },
    defaultUserDailyLimit: { type: Number, default: null, min: 0 },
    defaultUserMonthlyLimit: { type: Number, default: null, min: 0 },
    perUserRateLimitPerMin: { type: Number, default: 20, min: 1, max: 500 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export const AiControlConfig = mongoose.model("AiControlConfig", aiControlConfigSchema);
