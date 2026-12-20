import { asyncHandler } from "../utils/asyncHandler.js";
import {
  assertOperationAllowed,
  getBillingStatus,
  getFeaturePolicy,
  listTransactions,
  recordCompletedOperation,
} from "../services/billing.service.js";
import { assertExportAllowed } from "../services/subscription.service.js";
import { BILLING_OPERATIONS } from "../models/UsageTransaction.js";
import { ApiError } from "../utils/ApiError.js";

export const fetchBillingStatus = asyncHandler(async (req, res) => {
  const billing = await getBillingStatus(req.user._id);
  res.json({ success: true, data: { billing } });
});

export const fetchBillingTransactions = asyncHandler(async (req, res) => {
  const page = Number.parseInt(req.query.page ?? "1", 10) || 1;
  const limit = Number.parseInt(req.query.limit ?? "20", 10) || 20;
  const result = await listTransactions(req.user._id, { page, limit });
  res.json({ success: true, data: result });
});

export const preflightOperation = asyncHandler(async (req, res) => {
  const { operation } = req.params;
  if (!BILLING_OPERATIONS.includes(operation)) {
    throw ApiError.badRequest("Invalid operation name");
  }
  const status = await getBillingStatus(req.user._id);
  const feature = getFeaturePolicy(operation);
  const gate = await assertOperationAllowed({
    userId: req.user._id,
    operation,
    idempotencyKey: req.headers["x-idempotency-key"],
  });

  res.json({
    success: true,
    data: {
      allowed: gate.allowed,
      billingConfigured: status.billingConfigured,
      availableCredits: status.availableCredits,
      availableCreditsLabel: status.availableCreditsLabel,
      feature,
    },
  });
});

/** Records client-executed export completions (e.g. DOCX / client PDF fallback) idempotently. */
export const recordClientExportEvent = asyncHandler(async (req, res) => {
  const { operation, resourceId = "", idempotencyKey } = req.body ?? {};
  if (!["docx_export", "pdf_export"].includes(operation)) {
    throw ApiError.badRequest("Only export operations may be logged via this endpoint");
  }

  const gate = await assertOperationAllowed({
    userId: req.user._id,
    operation,
    idempotencyKey: idempotencyKey || req.headers["x-idempotency-key"],
  });
  await assertExportAllowed(req.user._id, operation === "docx_export" ? "docx" : "pdf");
  if (gate.alreadyProcessed) {
    return res.json({ success: true, data: { transaction: gate.existingTransaction, deduplicated: true } });
  }

  const transaction = await recordCompletedOperation({
    userId: req.user._id,
    operation,
    resourceId,
    idempotencyKey: idempotencyKey || req.headers["x-idempotency-key"],
  });
  res.status(201).json({ success: true, data: { transaction, deduplicated: false } });
});
