import mongoose from "mongoose";

const brandingSchema = new mongoose.Schema(
  {
    appName: { type: String, default: "ResumeBuddy", trim: true, maxlength: 80 },
    appTagline: {
      type: String,
      default: "AI Resume Builder, ATS Checker & Developer Portfolio Generator",
      trim: true,
      maxlength: 200,
    },
    logoUrl: { type: String, default: "", trim: true, maxlength: 2000 },
    faviconUrl: { type: String, default: "", trim: true, maxlength: 2000 },
  },
  { _id: false },
);

const featureFlagsSchema = new mongoose.Schema(
  {
    aiResumeBuilder: { type: Boolean, default: true },
    atsChecker: { type: Boolean, default: true },
    aiOptimization: { type: Boolean, default: true },
    portfolioBuilder: { type: Boolean, default: true },
    githubReadmeGenerator: { type: Boolean, default: true },
    publicBlog: { type: Boolean, default: true },
  },
  { _id: false },
);

const systemSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "global", unique: true, trim: true },
    branding: { type: brandingSchema, default: () => ({}) },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: {
      type: String,
      default: "Scheduled maintenance is currently in progress. Please check back shortly.",
      trim: true,
      maxlength: 400,
    },
    registrationEnabled: { type: Boolean, default: true },
    allowGoogleSignUp: { type: Boolean, default: true },
    featureFlags: { type: featureFlagsSchema, default: () => ({}) },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export const SystemSettings = mongoose.model("SystemSettings", systemSettingsSchema);
