import { Router } from "express";

import adminRoutes from "./admin.routes.js";
import aiRoutes from "./ai.routes.js";
import atsRoutes from "./ats.routes.js";
import authRoutes from "./auth.routes.js";
import billingRoutes from "./billing.routes.js";
import blogRoutes from "./blog.routes.js";
import contactRoutes from "./contact.routes.js";
import contentRoutes from "./content.routes.js";
import healthRoutes from "./health.routes.js";
import jdRoutes from "./jd.routes.js";
import notificationRoutes from "./notification.routes.js";
import optimizationRoutes from "./optimization.routes.js";
import portfolioRoutes from "./portfolio.routes.js";
import githubReadmeRoutes from "./githubReadme.routes.js";
import resumeRoutes from "./resume.routes.js";
import settingsRoutes from "./settings.routes.js";
import supportRoutes from "./support.routes.js";
import templateRoutes from "./template.routes.js";
import userRoutes from "./user.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/admin", adminRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/billing", billingRoutes);
router.use("/notifications", notificationRoutes);
router.use("/resumes", resumeRoutes);
router.use("/templates", templateRoutes);
router.use("/portfolios", portfolioRoutes);
router.use("/github-readme", githubReadmeRoutes);
router.use("/readmes", githubReadmeRoutes); // Alias

// Canonical REST resources with backward-compatible aliases
router.use("/job-descriptions", jdRoutes);
router.use("/jds", jdRoutes); // Alias

router.use("/resume-optimizations", optimizationRoutes);
router.use("/optimizations", optimizationRoutes); // Alias

router.use("/ats-evaluations", atsRoutes);
router.use("/ats", atsRoutes); // Alias

router.use("/ai", aiRoutes);
router.use("/blog", blogRoutes);
router.use("/contact", contactRoutes);
router.use("/support", supportRoutes);
router.use("/settings", settingsRoutes);
router.use("/content", contentRoutes);

export default router;

