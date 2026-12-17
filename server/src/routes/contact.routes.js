import crypto from "node:crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import { HTTP_STATUS } from "../constants/index.js";
import { ContactMessage } from "../models/ContactMessage.js";
import { validate } from "../middlewares/validate.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const CONTACT_TOPICS = [
  "General Question",
  "ATS & Resume Support",
  "Portfolio & Export",
  "Bug Report",
  "Data & Account Request",
];

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name (at least 2 characters)").max(80),
  email: z.string().trim().email("Please enter a valid email address").max(160),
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
  validate({ body: contactSchema }),
  asyncHandler(async (req, res) => {
    const { name, email, topic, subject, message, website, submittedAfterMs } = req.validatedBody;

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

    const record = await ContactMessage.create({
      name,
      email,
      topic,
      subject,
      message,
      ipHash,
    });

    res.status(HTTP_STATUS.CREATED).json(
      ApiResponse.created(
        {
          referenceId: String(record._id).slice(-8).toUpperCase(),
          receivedAt: record.createdAt,
        },
        "Your message has been received. Our support team will follow up by email.",
      ),
    );
  }),
);

export default router;
