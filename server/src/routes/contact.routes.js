import crypto from "node:crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import { HTTP_STATUS } from "../constants/index.js";
import { optionalProtect } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createSupportSubmission } from "../services/adminSupport.service.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const CONTACT_TOPICS = [
  "General Question",
  "ATS & Resume Support",
  "Portfolio & Export",
  "Bug Report",
  "Feature Request",
  "User Feedback",
  "Data & Account Request",
];

const SUPPORT_CATEGORIES = [
  "feedback",
  "bug_report",
  "feature_request",
  "support_request",
];

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name (at least 2 characters)").max(80),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  category: z.enum(SUPPORT_CATEGORIES).optional(),
  topic: z.enum(CONTACT_TOPICS).optional().default("General Question"),
  subject: z.string().trim().min(4, "Subject must be at least 4 characters").max(140),
  message: z.string().trim().min(15, "Message must be at least 15 characters").max(3000),
  website: z.string().max(200).optional().default(""),
  submittedAfterMs: z.number().nonnegative().optional(),
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many contact requests from this IP. Please try again in a few minutes.",
  },
});

const router = Router();

router.post(
  "/",
  contactLimiter,
  optionalProtect,
  validate({ body: contactSchema }),
  asyncHandler(async (req, res) => {
    const { name, email, category, topic, subject, message, website, submittedAfterMs } = req.validatedBody;

    // Honeypot & minimal-interaction anti-spam guards
    if (website && website.trim().length > 0) {
      throw ApiError.badRequest("Automated submission rejected");
    }
    if (typeof submittedAfterMs === "number" && submittedAfterMs < 1500) {
      throw ApiError.badRequest("Please take a moment to review your message before submitting");
    }

    const ipHash = req.ip
      ? crypto.createHash("sha256").update(req.ip).digest("hex").slice(0, 16)
      : "";

    const { record } = await createSupportSubmission({
      user: req.user || null,
      name,
      email,
      category,
      topic,
      subject,
      message,
      priority: topic === "Bug Report" ? "high" : "medium",
      source: "contact_page",
      ipHash,
    });

    res.status(HTTP_STATUS.CREATED).json(
      ApiResponse.created(
        {
          id: String(record._id),
          referenceId: String(record._id).slice(-8).toUpperCase(),
          category: record.category,
          status: record.status,
          receivedAt: record.createdAt,
        },
        "Your submission has been received and routed to our support queue.",
      ),
    );
  }),
);

export default router;
