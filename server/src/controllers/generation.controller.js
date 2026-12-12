import { asyncHandler } from "../utils/asyncHandler.js";
import * as generationService from "../services/generation.service.js";
import { assertOperationAllowed, recordCompletedOperation } from "../services/billing.service.js";

export const generateTailoredResume = asyncHandler(async (req, res) => {
  const { jdId, targetTitle, experienceLevel } = req.validatedBody;
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "ai_resume_generation", idempotencyKey });
  const resume = await generationService.generateOptimizedResume(req.user.id, req.params.id, jdId, {
    targetTitle,
    experienceLevel,
  });
  void recordCompletedOperation({
    userId: req.user._id,
    operation: "ai_resume_generation",
    resourceId: resume._id,
    idempotencyKey,
  }).catch(() => {});
  res.status(201).json({ success: true, data: { resume } });
});

export const generateResumeFromJobDescription = asyncHandler(async (req, res) => {
  const { jdId, targetTitle, experienceLevel } = req.validatedBody;
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "ai_resume_generation", idempotencyKey });
  const resume = await generationService.generateFromJd(req.user.id, { jdId, targetTitle, experienceLevel });
  void recordCompletedOperation({
    userId: req.user._id,
    operation: "ai_resume_generation",
    resourceId: resume._id,
    idempotencyKey,
  }).catch(() => {});
  res.status(201).json({ success: true, data: { resume } });
});

// Backward-compatible aliases
export const generateResume = generateTailoredResume;
export const generateResumeFromJd = generateResumeFromJobDescription;

