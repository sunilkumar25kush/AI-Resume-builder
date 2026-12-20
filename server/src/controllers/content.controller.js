import { HTTP_STATUS } from "../constants/index.js";
import * as cmsService from "../services/cms.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/** Public read-only endpoint: serves strictly published CMS content & active announcements. */
export const fetchPublicContent = asyncHandler(async (_req, res) => {
  const content = await cmsService.getPublicCmsContent();
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok(content, "Published website content retrieved"));
});

/** Admin endpoint: returns both draft and published CMS snapshots for editing and preview. */
export const fetchAdminContent = asyncHandler(async (_req, res) => {
  const data = await cmsService.getAdminCmsContent();
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok(data, "CMS draft and published content retrieved"));
});

/** Admin endpoint: saves edits to CMS draft without touching the live site. */
export const saveAdminContentDraft = asyncHandler(async (req, res) => {
  const { section, payload } = req.validatedBody;
  const data = await cmsService.updateAdminCmsDraft({
    actor: req.user,
    section,
    payload,
    req,
  });
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok(data, "Draft changes saved"));
});

/** Admin endpoint: publishes draft content to live website. */
export const publishAdminContent = asyncHandler(async (req, res) => {
  const data = await cmsService.publishAdminCmsDraft({
    actor: req.user,
    req,
  });
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok(data, "Website content published live"));
});

/** Admin endpoint: discards unpublished draft edits back to live snapshot. */
export const discardAdminContentDraft = asyncHandler(async (req, res) => {
  const data = await cmsService.discardAdminCmsDraft({
    actor: req.user,
    req,
  });
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok(data, "Draft changes discarded"));
});

/** Admin endpoint: uploads CMS image (Cloudinary if configured, else local /uploads/cms). */
export const uploadAdminContentImage = asyncHandler(async (req, res) => {
  const folder = typeof req.body?.folder === "string" ? req.body.folder : "cms";
  const result = await cmsService.processCmsImageUpload({
    file: req.file,
    folder,
  });
  res.status(HTTP_STATUS.CREATED).json(ApiResponse.created(result, "Image uploaded"));
});
