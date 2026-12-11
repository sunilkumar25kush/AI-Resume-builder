import { asyncHandler } from "../utils/asyncHandler.js";
import * as optimizerService from "../services/optimizer.service.js";
import { assertOperationAllowed, recordCompletedOperation } from "../services/billing.service.js";

export const runResumeOptimization = asyncHandler(async (req, res) => {
  const { resumeId, jdId, forceRefresh } = req.validatedBody;
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "ai_optimization", idempotencyKey });
  const optimization = await optimizerService.runOptimization(req.user.id, resumeId, jdId, {
    forceRefresh,
  });
  void recordCompletedOperation({
    userId: req.user._id,
    operation: "ai_optimization",
    resourceId: optimization._id,
    idempotencyKey,
    cached: Boolean(optimization.cached),
  }).catch(() => {});
  res.status(optimization.cached ? 200 : 201).json({ success: true, data: { optimization } });
});

export const getUserOptimizations = asyncHandler(async (req, res) => {
  const page = Number.parseInt(req.query.page ?? "1", 10) || 1;
  const limit = Number.parseInt(req.query.limit ?? "20", 10) || 20;
  const result = await optimizerService.listOptimizations(req.user.id, { page, limit });
  res.json({ success: true, data: result });
});

export const getOptimizationById = asyncHandler(async (req, res) => {
  const optimization = await optimizerService.getOptimization(req.user.id, req.params.id);
  res.json({ success: true, data: { optimization } });
});

export const deleteOptimizationById = asyncHandler(async (req, res) => {
  const result = await optimizerService.deleteOptimization(req.user.id, req.params.id);
  res.json({ success: true, data: result });
});

/** Regenerate a single optimization suggestion without re-running the full resume. */
export const regenerateOptimizationSuggestion = asyncHandler(async (req, res) => {
  const suggestion = await optimizerService.regenerateSingleSuggestion(
    req.user.id,
    req.params.id,
    req.validatedBody,
  );
  res.json({ success: true, data: { suggestion } });
});

// Backward-compatible aliases
export const runOptimization = runResumeOptimization;
export const listOptimizations = getUserOptimizations;
export const getOptimization = getOptimizationById;
export const deleteOptimization = deleteOptimizationById;

