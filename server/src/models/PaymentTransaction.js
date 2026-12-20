import mongoose from "mongoose";

export const PAYMENT_STATUSES = Object.freeze(["succeeded", "failed", "pending", "refunded"]);

/**
 * Payment gateway transaction ledger (Stripe / Razorpay / verified gateway events).
 * Remains empty when no payment provider is configured — zero synthetic/fake rows created.
 */
const paymentTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserSubscription",
      default: null,
    },
    planSlug: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ["stripe", "razorpay", "manual", "none"],
      default: "none",
    },
    externalPaymentId: {
      type: String,
      default: "",
      trim: true,
      maxlength: 160,
    },
    amountCents: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
      trim: true,
      maxlength: 10,
    },
    billingInterval: {
      type: String,
      default: "monthly",
      trim: true,
      maxlength: 20,
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      required: true,
      index: true,
    },
    failureCode: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },
    failureMessage: {
      type: String,
      default: "",
      trim: true,
      maxlength: 400,
    },
    occurredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true },
);

paymentTransactionSchema.index({ status: 1, occurredAt: -1 });
paymentTransactionSchema.index({ user: 1, occurredAt: -1 });

export const PaymentTransaction = mongoose.model("PaymentTransaction", paymentTransactionSchema);
