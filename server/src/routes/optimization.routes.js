import { Router } from "express";

import { protect } from "../middlewares/auth.js";
import { aiLimiter } from "../middlewares/rateLimiter.js";
import { validate } from "../middlewares/validate.js";
import {
  deleteOptimizationById,
  getOptimizationById,
  getUserOptimizations,
  regenerateOptimizationSuggestion,
  runResumeOptimization,
} from "../controllers/optimization.controller.js";
import { regenerateSuggestionSchema, runOptimizationSchema } from "../validations/optimization.js";

const router = Router();

router.use(protect);

router.post("/", aiLimiter, validate({ body: runOptimizationSchema }), runResumeOptimization);
router.post(
  "/:id/regenerate-suggestion",
  aiLimiter,
  validate({ body: regenerateSuggestionSchema }),
  regenerateOptimizationSuggestion,
);
router.get("/", getUserOptimizations);
router.get("/:id", getOptimizationById);
router.delete("/:id", deleteOptimizationById);

export default router;

