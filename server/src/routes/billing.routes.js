import { Router } from "express";

import { protect } from "../middlewares/auth.js";
import {
  fetchBillingStatus,
  fetchBillingTransactions,
  preflightOperation,
  recordClientExportEvent,
} from "../controllers/billing.controller.js";

const router = Router();

router.use(protect);

router.get("/status", fetchBillingStatus);
router.get("/transactions", fetchBillingTransactions);
router.get("/preflight/:operation", preflightOperation);
router.post("/events", recordClientExportEvent);

export default router;
