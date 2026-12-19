import { Router } from "express";

import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getDefaultTemplateSlug, listPublicTemplates } from "../services/template.service.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const type = req.query.type === "resume" || req.query.type === "portfolio" ? req.query.type : undefined;
    const [templates, defaultResume, defaultPortfolio] = await Promise.all([
      listPublicTemplates({ type }),
      type && type !== "resume" ? null : getDefaultTemplateSlug("resume"),
      type && type !== "portfolio" ? null : getDefaultTemplateSlug("portfolio"),
    ]);
    res.json(
      ApiResponse.ok(
        {
          templates,
          defaults: {
            ...(defaultResume ? { resume: defaultResume } : {}),
            ...(defaultPortfolio ? { portfolio: defaultPortfolio } : {}),
          },
        },
        "Active templates retrieved",
      ),
    );
  }),
);

export default router;
