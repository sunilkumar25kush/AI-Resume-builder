import { asyncHandler } from "../utils/asyncHandler.js";
import * as assistService from "../services/assist.service.js";

export const rewriteResumeSection = asyncHandler(async (req, res) => {
  const { section, action, content } = req.validatedBody;
  const { result, warnings, missingInfoPrompt } = await assistService.assistSectionWithAudit({
    section,
    action,
    content,
  });
  res.json({ success: true, data: { result, warnings, missingInfoPrompt } });
});

// Backward-compatible alias
export const assist = rewriteResumeSection;

