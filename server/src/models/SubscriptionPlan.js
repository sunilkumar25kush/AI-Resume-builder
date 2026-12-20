import mongoose from "mongoose";

const subscriptionPlanSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 80,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 400,
    },
    tier: {
      type: String,
      enum: ["free", "premium"],
      default: "free",
      index: true,
    },
    pricing: {
      currency: {
        type: String,
        enum: ["USD", "INR", "EUR", "GBP"],
        default: "USD",
      },
      monthlyPriceCents: { type: Number, default: 0, min: 0 },
      yearlyPriceCents: { type: Number, default: 0, min: 0 },
      billingIntervals: {
        type: [String],
        enum: ["monthly", "yearly"],
        default: ["monthly", "yearly"],
      },
    },
    limits: {
      maxResumes: { type: Number, default: null, min: 0 },
      maxPortfolios: { type: Number, default: null, min: 0 },
      aiDailyLimit: { type: Number, default: null, min: 0 },
      aiMonthlyLimit: { type: Number, default: null, min: 0 },
      allowPremiumTemplates: { type: Boolean, default: false },
      allowedExports: {
        pdf: { type: Boolean, default: true },
        docx: { type: Boolean, default: true },
        portfolioSource: { type: Boolean, default: true },
        portfolioStatic: { type: Boolean, default: true },
      },
    },
    features: {
      type: [String],
      default: [],
    },
    badge: {
      type: String,
      default: "",
      trim: true,
      maxlength: 40,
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
    isBuiltIn: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

subscriptionPlanSchema.index({ isActive: 1, sortOrder: 1 });

export const SubscriptionPlan = mongoose.model("SubscriptionPlan", subscriptionPlanSchema);
