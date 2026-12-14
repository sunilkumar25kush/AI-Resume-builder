import { JobDescription } from "../models/JobDescription.js";
import { Resume } from "../models/Resume.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { computeAtsReport } from "../services/ats.service.js";
import { runResumeAtsAutoFix, suggestAtsLineRewrites } from "../services/atsOptimize.service.js";
import { assertOperationAllowed, recordCompletedOperation } from "../services/billing.service.js";
import { parseJdText } from "../services/jdParser.js";

/**
 * Deterministic ATS check for any resume the user owns — instant, no AI call.
 * Optional JD (saved or pasted text) adds match metrics to the report.
 */
export const evaluateAtsScorecard = asyncHandler(async (req, res) => {
  const { resumeId, jdId, jdText, resumeData, careerLevel } = req.validatedBody;
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "ats_analysis", idempotencyKey });

  const resume = await Resume.findOne({ _id: resumeId, user: req.user.id }).select("-filePath -__v").lean();
  if (!resume) throw new ApiError(404, "Resume not found");

  let jd = null;
  let parsedJdSummary = null;

  if (jdId) {
    jd = await JobDescription.findOne({ _id: jdId, user: req.user.id }).lean();
    if (!jd) throw new ApiError(404, "Job description not found");
  } else if (jdText) {
    jd = parseJdText(jdText);
  }

  if (jd) {
    parsedJdSummary = {
      title: jd.title || "",
      company: jd.company || "",
      experienceRequired: jd.experienceRequired || "",
      skills: jd.skills ?? [],
      preferredSkills: jd.preferredSkills ?? [],
      atsKeywords: jd.atsKeywords ?? [],
    };
  }

  const effectiveParsedData = resumeData && typeof resumeData === "object" ? resumeData : resume.parsedData ?? {};

  const report = computeAtsReport({
    parsedData: effectiveParsedData,
    jd,
    parseStatus: resume.status,
    parseError: resume.parseError,
    careerLevel,
  });

  void recordCompletedOperation({
    userId: req.user._id,
    operation: "ats_analysis",
    resourceId: resume._id,
    idempotencyKey,
  }).catch(() => {});

  res.json({ success: true, data: { ...report, parsedJd: parsedJdSummary } });
});

/** Suggest 2–3 ATS-optimized rewrites for a single bullet/line. */
export const rewriteAtsLine = asyncHandler(async (req, res) => {
  const { resumeId, lineText, section, entryTitle, targetCheckId, targetRole } = req.validatedBody;
  const result = await suggestAtsLineRewrites({
    userId: req.user.id,
    resumeId,
    lineText,
    section,
    entryTitle,
    targetCheckId,
    targetRole,
  });
  res.json({ success: true, data: result });
});

/** Whole-resume AutoFix to resolve ATS checks and switch to an ATS-clean template. */
export const autoFixResumeAts = asyncHandler(async (req, res) => {
  const { resumeId, careerLevel, targetTemplate } = req.validatedBody;
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "ai_resume_generation", idempotencyKey });

  const result = await runResumeAtsAutoFix({
    userId: req.user.id,
    resumeId,
    careerLevel,
    targetTemplate,
  });

  void recordCompletedOperation({
    userId: req.user._id,
    operation: "ai_resume_generation",
    resourceId: resumeId,
    idempotencyKey,
  }).catch(() => {});

  res.json({ success: true, data: result });
});

// Backward-compatible alias
export const checkAts = evaluateAtsScorecard;
