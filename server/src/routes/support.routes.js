import crypto from "node:crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import { HTTP_STATUS } from "../constants/index.js";
import { protect } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createSupportSubmission, listUserOwnTickets } from "../services/adminSupport.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const createSupportSchema = z.object({
  category: z.enum(["feedback", "bug_report", "feature_request", "support_request"]),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional().default("medium"),
  subject: z.string().trim().min(4, "Subject must be at least 4 characters").max(140),
  message: z.string().trim().min(15, "Please describe the issue or feedback (at least 15 characters)").max(3000),
});

const supportSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many support submissions in a short window. Please wait a few minutes.",
  },
});

const router = Router();

router.use(protect);

router.get(
  "/mine",
  asyncHandler(async (req, res) => {
    const tickets = await listUserOwnTickets(req.user);
    res.json(ApiResponse.ok({ tickets }, "Your support submissions retrieved"));
  }),
);

router.post(
  "/",
  supportSubmitLimiter,
  validate({ body: createSupportSchema }),
  asyncHandler(async (req, res) => {
    const { category, priority, subject, message } = req.validatedBody;
    const ipHash = req.ip
      ? crypto.createHash("sha256").update(req.ip).digest("hex").slice(0, 16)
      : "";

    const { record } = await createSupportSubmission({
      user: req.user,
      name: req.user.name,
      email: req.user.email,
      category,
      subject,
      message,
      priority,
      source: "app_support",
      ipHash,
    });

    res.status(HTTP_STATUS.CREATED).json(
      ApiResponse.created(
        {
          ticket: {
            _id: record._id,
            referenceId: String(record._id).slice(-8).toUpperCase(),
            category: record.category,
            status: record.status,
            priority: record.priority,
            subject: record.subject,
            message: record.message,
            replies: [],
            createdAt: record.createdAt,
          },
        },
        "Support ticket created and staff notified.",
      ),
    );
  }),
);

export default router;
