import { asyncHandler } from "../utils/asyncHandler.js";
import * as generationService from "../services/generation.service.js";
import { assertOperationAllowed, recordCompletedOperation, recordFailedOperation } from "../services/billing.service.js";
import { assertResumeCreationAllowed } from "../services/subscription.service.js";

export const generateTailoredResume = asyncHandler(async (req, res) => {
  const { jdId, targetTitle, experienceLevel } = req.validatedBody;
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "ai_resume_generation", idempotencyKey });
  await assertResumeCreationAllowed(req.user._id);
  try {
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
  } catch (err) {
    void recordFailedOperation({
      userId: req.user._id,
      operation: "ai_resume_generation",
      resourceId: req.params.id,
      reason: err?.message || "Tailored resume generation failed",
    });
    throw err;
  }
});

export const generateResumeFromJobDescription = asyncHandler(async (req, res) => {
  const { jdId, targetTitle, experienceLevel } = req.validatedBody;
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "ai_resume_generation", idempotencyKey });
  await assertResumeCreationAllowed(req.user._id);
  try {
    const resume = await generationService.generateFromJd(req.user.id, { jdId, targetTitle, experienceLevel });
    void recordCompletedOperation({
      userId: req.user._id,
      operation: "ai_resume_generation",
      resourceId: resume._id,
      idempotencyKey,
    }).catch(() => {});
    res.status(201).json({ success: true, data: { resume } });
  } catch (err) {
    void recordFailedOperation({
      userId: req.user._id,
      operation: "ai_resume_generation",
      reason: err?.message || "JD resume generation failed",
    });
    throw err;
  }
});

// Backward-compatible aliases
export const generateResume = generateTailoredResume;
export const generateResumeFromJd = generateResumeFromJobDescription;

