import { Router } from "express";

import { HTTP_STATUS } from "../constants/index.js";
import * as systemSettingsService from "../services/systemSettings.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.get(
  "/public",
  asyncHandler(async (_req, res) => {
    const settings = await systemSettingsService.getPublicSystemSettings();
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.status(HTTP_STATUS.OK).json(ApiResponse.ok(settings, "Public platform settings retrieved"));
  }),
);

export default router;
