import { HTTP_STATUS } from "../constants/index.js";
import * as auditLogService from "../services/auditLog.service.js";
import * as blogService from "../services/blog.service.js";
import * as cmsService from "../services/cms.service.js";
import * as sitemapService from "../services/sitemap.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getPublishedPosts = asyncHandler(async (req, res) => {
  const result = await blogService.listPublishedPosts(req.validatedQuery || req.query);
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok(result, "Published blog articles retrieved"));
});

export const getPublishedPost = asyncHandler(async (req, res) => {
  const post = await blogService.getPublishedPostBySlug(req.params.slug);
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok(post, "Article retrieved"));
});

export const uploadBlogCover = asyncHandler(async (req, res) => {
  const result = await cmsService.processCmsImageUpload({
    file: req.file,
    folder: "blog-covers",
  });
  res.status(HTTP_STATUS.CREATED).json(ApiResponse.created(result, "Cover image uploaded"));
});

export const getAdminPosts = asyncHandler(async (_req, res) => {
  const posts = await blogService.listAdminPosts();
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok({ posts }, "All articles retrieved"));
});

export const createAdminPost = asyncHandler(async (req, res) => {
  const created = await blogService.createAdminPost(req.user?._id, req.validatedBody);
  await auditLogService.recordAuditLog({
    req,
    action: "admin.blog.created",
    targetType: "blog_post",
    targetId: created?._id || created?.slug || "",
    summary: `Created blog post '${created?.title}' (${created?.status})`,
  });
  res.status(HTTP_STATUS.CREATED).json(ApiResponse.created(created, "Article created"));
});

export const updateAdminPost = asyncHandler(async (req, res) => {
  const updated = await blogService.updateAdminPost(req.params.id, req.validatedBody);
  await auditLogService.recordAuditLog({
    req,
    action: "admin.blog.updated",
    targetType: "blog_post",
    targetId: updated?._id || req.params.id,
    summary: `Updated blog post '${updated?.title}' (${updated?.status})`,
  });
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok(updated, "Article updated"));
});

export const deleteAdminPost = asyncHandler(async (req, res) => {
  const result = await blogService.deleteAdminPost(req.params.id);
  await auditLogService.recordAuditLog({
    req,
    action: "admin.blog.deleted",
    targetType: "blog_post",
    targetId: req.params.id,
    summary: `Deleted blog post ${req.params.id}`,
  });
  res.status(HTTP_STATUS.OK).json(ApiResponse.ok(result, "Article deleted"));
});

export const getSitemapXml = asyncHandler(async (req, res) => {
  const partParam = req.params.part ? Number(req.params.part) : null;
  const result = await sitemapService.generateDynamicSitemap({
    origin: sitemapService.CANONICAL_PRODUCTION_ORIGIN,
    part: Number.isInteger(partParam) && partParam > 0 ? partParam : null,
  });

  if (result.empty && partParam) {
    return res.status(HTTP_STATUS.NOT_FOUND).type("text/plain").send("Sitemap part not found");
  }

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=3600");
  res.status(HTTP_STATUS.OK).send(result.xml);
});

export const getRobotsTxt = asyncHandler(async (_req, res) => {
  const txt = sitemapService.buildRobotsTxt(sitemapService.CANONICAL_PRODUCTION_ORIGIN);
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  res.status(HTTP_STATUS.OK).send(txt);
});
