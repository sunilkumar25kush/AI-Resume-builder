import mongoose from "mongoose";

export const SUBSCRIPTION_STATUSES = Object.freeze([
  "active",
  "trialing",
  "past_due",
  "canceled",
  "expired",
  "inactive",
]);

export const SUBSCRIPTION_INTERVALS = Object.freeze(["free", "monthly", "yearly", "manual"]);

const userSubscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubscriptionPlan",
      required: true,
      index: true,
    },
    planSlug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      default: "active",
      index: true,
    },
    billingInterval: {
      type: String,
      enum: SUBSCRIPTION_INTERVALS,
      default: "free",
    },
    startsAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },
    canceledAt: {
      type: Date,
      default: null,
    },
    assignmentSource: {
      type: String,
      enum: ["system_default", "admin_assigned", "gateway_webhook"],
      default: "admin_assigned",
    },
    adminNote: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

userSubscriptionSchema.index({ planSlug: 1, status: 1, expiresAt: 1 });

export const UserSubscription = mongoose.model("UserSubscription", userSubscriptionSchema);
