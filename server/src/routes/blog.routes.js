import { Router } from "express";

import { ROLES } from "../constants/index.js";
import {
  createAdminPost,
  deleteAdminPost,
  getAdminPosts,
  getPublishedPost,
  getPublishedPosts,
  getSitemapXml,
  updateAdminPost,
} from "../controllers/blog.controller.js";
import { protect, restrictTo } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  createBlogPostSchema,
  listBlogQuerySchema,
  updateBlogPostSchema,
} from "../validations/blog.validation.js";

const router = Router();

// Public Blog & Dynamic Sitemap Endpoints
router.get("/", validate({ query: listBlogQuerySchema }), getPublishedPosts);
router.get("/sitemap.xml", getSitemapXml);

// Protected Admin Blog Management Endpoints (must appear before /:slug)
router.get("/admin/posts", protect, restrictTo(ROLES.ADMIN), getAdminPosts);
router.post(
  "/admin/posts",
  protect,
  restrictTo(ROLES.ADMIN),
  validate({ body: createBlogPostSchema }),
  createAdminPost,
);
router.put(
  "/admin/posts/:id",
  protect,
  restrictTo(ROLES.ADMIN),
  validate({ body: updateBlogPostSchema }),
  updateAdminPost,
);
router.delete("/admin/posts/:id", protect, restrictTo(ROLES.ADMIN), deleteAdminPost);

// Public Published Article Lookup by Slug (strictly excludes drafts)
router.get("/:slug", getPublishedPost);

export default router;
