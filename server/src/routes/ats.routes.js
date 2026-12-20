import { Router } from "express";

import { protect } from "../middlewares/auth.js";
import { aiLimiter } from "../middlewares/rateLimiter.js";
import { validate } from "../middlewares/validate.js";
import { autoFixResumeAts, evaluateAtsScorecard, rewriteAtsLine } from "../controllers/ats.controller.js";
import { atsAutoFixSchema, atsCheckSchema, atsRewriteLineSchema } from "../validations/ats.js";

const router = Router();

router.use(protect);

router.post("/", validate({ body: atsCheckSchema }), evaluateAtsScorecard);
router.post("/check", validate({ body: atsCheckSchema }), evaluateAtsScorecard); // Alias
router.post("/rewrite-line", aiLimiter, validate({ body: atsRewriteLineSchema }), rewriteAtsLine);
router.post("/autofix", aiLimiter, validate({ body: atsAutoFixSchema }), autoFixResumeAts);

export default router;
