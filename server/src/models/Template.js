import mongoose from "mongoose";

export const TEMPLATE_TYPES = Object.freeze(["resume", "portfolio"]);
export const TEMPLATE_TIERS = Object.freeze(["free", "premium"]);

const designTokensSchema = new mongoose.Schema(
  {
    accentColor: { type: String, default: "", trim: true, maxlength: 50 },
    primaryColor: { type: String, default: "", trim: true, maxlength: 50 },
    fontFamily: { type: String, default: "", trim: true, maxlength: 100 },
    fontSize: { type: String, default: "", trim: true, maxlength: 20 },
    theme: { type: String, enum: ["", "light", "dark", "system"], default: "" },
    density: { type: String, default: "", trim: true, maxlength: 40 },
    headerLayout: { type: String, default: "", trim: true, maxlength: 40 },
    sectionSpacing: { type: String, default: "", trim: true, maxlength: 40 },
    showPhoto: { type: Boolean, default: undefined },
    layout: { type: String, default: "", trim: true, maxlength: 50 },
    heroStyle: { type: String, default: "", trim: true, maxlength: 50 },
    backgroundEffect: { type: String, default: "", trim: true, maxlength: 60 },
  },
  { _id: false },
);

const templateSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 100,
    },
    type: {
      type: String,
      enum: TEMPLATE_TYPES,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 600,
    },
    category: {
      type: String,
      default: "Modern",
      trim: true,
      maxlength: 80,
      index: true,
    },
    baseRendererId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    previewImage: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
    },
    tier: {
      type: String,
      enum: TEMPLATE_TIERS,
      default: "free",
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
      index: true,
    },
    isBuiltIn: {
      type: Boolean,
      default: false,
    },
    badge: {
      type: String,
      default: "",
      trim: true,
      maxlength: 40,
    },
    idealFor: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    features: {
      type: [String],
      default: [],
    },
    designTokens: {
      type: designTokensSchema,
      default: () => ({}),
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

templateSchema.index({ type: 1, isActive: 1, sortOrder: 1 });
templateSchema.index({ type: 1, isDefault: 1 });

export const Template = mongoose.model("Template", templateSchema);
