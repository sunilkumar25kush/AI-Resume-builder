import { asyncHandler } from "../utils/asyncHandler.js";
import * as resumeService from "../services/resume.service.js";
import { assertOperationAllowed, recordCompletedOperation, recordFailedOperation } from "../services/billing.service.js";
import {
  assertExportAllowed,
  assertResumeCreationAllowed,
  assertTemplateAccessAllowed,
} from "../services/subscription.service.js";

export const createResumeFromFile = asyncHandler(async (req, res) => {
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "resume_upload_parse", idempotencyKey });
  await assertResumeCreationAllowed(req.user._id);
  try {
    const resume = await resumeService.createResume({ userId: req.user.id, file: req.file });
    void recordCompletedOperation({
      userId: req.user._id,
      operation: "resume_upload_parse",
      resourceId: resume._id,
      idempotencyKey,
    }).catch(() => {});
    res.status(201).json({ success: true, data: { resume } });
  } catch (err) {
    void recordFailedOperation({
      userId: req.user._id,
      operation: "resume_upload_parse",
      reason: err?.message || "Resume upload parsing failed",
      metadata: { fileName: req.file?.originalname || "" },
    });
    throw err;
  }
});

export const getUserResumes = asyncHandler(async (req, res) => {
  const page = Number.parseInt(req.query.page ?? "1", 10) || 1;
  const limit = Number.parseInt(req.query.limit ?? "20", 10) || 20;
  const result = await resumeService.listResumes(req.user.id, { page, limit });
  res.json({ success: true, data: result });
});

/** Create a fresh blank resume (scratch builder) — name/email prefilled. */
export const createBlankResume = asyncHandler(async (req, res) => {
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "resume_creation", idempotencyKey });
  await assertResumeCreationAllowed(req.user._id);
  if (req.validatedBody.template) {
    await assertTemplateAccessAllowed(req.user._id, "resume", req.validatedBody.template);
  }
  const resume = await resumeService.createBlankResume(req.user.id, req.validatedBody.template, req.user);
  void recordCompletedOperation({
    userId: req.user._id,
    operation: "resume_creation",
    resourceId: resume._id,
    idempotencyKey,
  }).catch(() => {});
  res.status(201).json({ success: true, data: { resume } });
});

export const getResumeById = asyncHandler(async (req, res) => {
  const resume = await resumeService.getResume(req.user.id, req.params.id);
  res.json({ success: true, data: { resume } });
});

export const updateResumeById = asyncHandler(async (req, res) => {
  const update = {};
  if (req.validatedBody.parsedData) update.parsedData = req.validatedBody.parsedData;
  if (req.validatedBody.template) {
    await assertTemplateAccessAllowed(req.user._id, "resume", req.validatedBody.template);
    update.template = req.validatedBody.template;
  }
  if (req.validatedBody.customization) update.customization = req.validatedBody.customization;
  if (req.validatedBody.versionSource) update.versionSource = req.validatedBody.versionSource;
  if (req.validatedBody.versionNote !== undefined) update.versionNote = req.validatedBody.versionNote;
  const fileNameOrTitle = req.validatedBody.fileName ?? req.validatedBody.title;
  if (fileNameOrTitle !== undefined) update.fileName = fileNameOrTitle;
  const resume = await resumeService.updateResume(req.user.id, req.params.id, update);
  res.json({ success: true, data: { resume } });
});

export const deleteResumeById = asyncHandler(async (req, res) => {
  const result = await resumeService.deleteResume(req.user.id, req.params.id);
  res.json({ success: true, data: result });
});

/** Puppeteer PDF export endpoint. */
export const exportResumePdf = asyncHandler(async (req, res) => {
  const idempotencyKey = req.headers["x-idempotency-key"];
  await assertOperationAllowed({ userId: req.user._id, operation: "pdf_export", idempotencyKey });
  await assertExportAllowed(req.user._id, "pdf");
  const { density, atsMode } = req.query;
  const isAtsMode = atsMode === "true" || atsMode === "1";
  if (!isAtsMode) {
    const resumeDoc = await resumeService.getResume(req.user.id, req.params.id);
    await assertTemplateAccessAllowed(req.user._id, "resume", resumeDoc.template);
  }
  let theme = {};
  if (req.query.theme) {
    try {
      theme = typeof req.query.theme === "string" ? JSON.parse(req.query.theme) : req.query.theme;
    } catch {
      theme = {};
    }
  }

  try {
    const { buffer, fileName } = await resumeService.exportPdf(req.user.id, req.params.id, {
      density,
      theme,
      atsMode: atsMode === "true" || atsMode === "1",
    });

    void recordCompletedOperation({
      userId: req.user._id,
      operation: "pdf_export",
      resourceId: req.params.id,
      idempotencyKey,
    }).catch(() => {});

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(fileName)}"`);
    res.setHeader("Content-Length", buffer.length);
    res.send(buffer);
  } catch (err) {
    void recordFailedOperation({
      userId: req.user._id,
      operation: "pdf_export",
      resourceId: req.params.id,
      reason: err?.message || "PDF export failed",
    });
    throw err;
  }
});

/**
 * Print data endpoint for the Puppeteer renderer and direct print view.
 * Accepts either a short-lived token (?token=...) or standard session auth.
 */
export const getResumePrintPreview = asyncHandler(async (req, res) => {
  const resume = await resumeService.getPrintData(req);
  res.json({ success: true, data: { resume } });
});

// Backward-compatible aliases for existing controllers, routes, and tests
export const uploadResume = createResumeFromFile;
export const listResumes = getUserResumes;
export const getResume = getResumeById;
export const updateResume = updateResumeById;
export const deleteResume = deleteResumeById;
export const getResumePrintData = getResumePrintPreview;

