import { Router } from "express";

import {
  createAdminPost,
  deleteAdminPost,
  getAdminPosts,
  getPublishedPost,
  getPublishedPosts,
  getSitemapXml,
  updateAdminPost,
  uploadBlogCover,
} from "../controllers/blog.controller.js";
import { protectAdmin, requirePermission } from "../middlewares/auth.js";
import { uploadCmsImage } from "../middlewares/upload.js";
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
router.get("/admin/posts", protectAdmin, requirePermission("content:manage"), getAdminPosts);
router.post(
  "/admin/upload-cover",
  protectAdmin,
  requirePermission("content:manage"),
  uploadCmsImage.single("image"),
  uploadBlogCover,
);
router.post(
  "/admin/posts",
  protectAdmin,
  requirePermission("content:manage"),
  validate({ body: createBlogPostSchema }),
  createAdminPost,
);
router.put(
  "/admin/posts/:id",
  protectAdmin,
  requirePermission("content:manage"),
  validate({ body: updateBlogPostSchema }),
  updateAdminPost,
);
router.delete("/admin/posts/:id", protectAdmin, requirePermission("content:manage"), deleteAdminPost);

// Public Published Article Lookup by Slug (strictly excludes drafts)
router.get("/:slug", getPublishedPost);

export default router;
