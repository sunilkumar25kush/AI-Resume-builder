import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as githubReadmeService from "../services/githubReadme.service.js";
import { validateReadmeImageUpload } from "../middlewares/upload.js";
import {
  isCloudinaryConfigured,
  uploadReadmeAssetToCloudinary,
  deleteReadmeAssetFromCloudinary,
} from "../services/cloudinary.service.js";
import { ReadmeAsset } from "../models/ReadmeAsset.js";
import { ApiError } from "../utils/ApiError.js";

/** Create a new README draft */
export const createReadme = asyncHandler(async (req, res) => {
  const readme = await githubReadmeService.createReadme(req.user.id, req.validatedBody || req.body);
  res.status(201).json({ success: true, data: { readme } });
});

/** List all README projects for authenticated candidate */
export const getUserReadmes = asyncHandler(async (req, res) => {
  const readmes = await githubReadmeService.listReadmes(req.user.id);
  res.json({ success: true, data: { readmes } });
});

/** Get single README by ID */
export const getReadmeById = asyncHandler(async (req, res) => {
  const readme = await githubReadmeService.getReadmeById(req.user.id, req.params.id);
  res.json({ success: true, data: { readme } });
});

/** Update README */
export const updateReadmeById = asyncHandler(async (req, res) => {
  const readme = await githubReadmeService.updateReadme(
    req.user.id,
    req.params.id,
    req.validatedBody || req.body,
  );
  res.json({ success: true, data: { readme } });
});

/** Delete README */
export const deleteReadmeById = asyncHandler(async (req, res) => {
  const result = await githubReadmeService.deleteReadme(req.user.id, req.params.id);
  res.json({ success: true, data: result });
});

/** AI Generation */
export const generateReadmeAi = asyncHandler(async (req, res) => {
  const readme = await githubReadmeService.generateReadmeWithAi(
    req.user.id,
    req.validatedBody || req.body,
  );
  res.status(201).json({ success: true, data: { readme } });
});

/** Import Markdown */
export const importReadme = asyncHandler(async (req, res) => {
  const readme = await githubReadmeService.importReadmeMarkdown(
    req.user.id,
    req.validatedBody || req.body,
  );
  res.status(201).json({ success: true, data: { readme } });
});

/** Duplicate README */
export const duplicateReadme = asyncHandler(async (req, res) => {
  const readme = await githubReadmeService.duplicateReadme(req.user.id, req.params.id);
  res.status(201).json({ success: true, data: { readme } });
});

/** AI Editing Assistant */
export const assistReadmeAi = asyncHandler(async (req, res) => {
  const result = await githubReadmeService.assistReadmeWithAi(
    req.user.id,
    req.params.id,
    req.body,
  );
  res.json({ success: true, data: result });
});

/** Fetch GitHub Profile (Public or OAuth) */
export const fetchGithubProfile = asyncHandler(async (req, res) => {
  const { username } = req.params;
  const accessToken = req.user?.githubAccessToken || req.headers["x-github-token"] || null;
  const data = await githubReadmeService.getGithubProfile(username, accessToken);
  res.json({ success: true, data });
});

/** Get GitHub OAuth authorization URL */
export const getGithubOAuthUrl = asyncHandler(async (req, res) => {
  const state = req.query.state || "gh_auth";
  const url = githubReadmeService.getGithubOAuthUrl(state);
  res.json({ success: true, data: { url } });
});

/** Exchange OAuth code */
export const exchangeGithubOAuth = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const token = await githubReadmeService.exchangeGithubOAuthCode(code);
  res.json({ success: true, data: { token } });
});

/** Check status of user's username/username profile repo */
export const checkProfileRepo = asyncHandler(async (req, res) => {
  const { username } = req.params;
  const token = req.body?.token || req.query?.token || req.user?.githubAccessToken || req.headers["x-github-token"];
  const status = await githubReadmeService.checkGithubProfileRepo(req.user.id, { username, token });
  res.json({ success: true, data: status });
});

/** Publish or update README directly to GitHub repository */
export const publishProfileReadme = asyncHandler(async (req, res) => {
  const token = req.body?.token || req.user?.githubAccessToken || req.headers["x-github-token"];
  const result = await githubReadmeService.publishGithubProfileReadme(req.user.id, {
    ...req.body,
    token,
  });
  res.json({ success: true, data: result });
});

/** Export README as a ZIP package with images/ */
export const exportReadmeZip = asyncHandler(async (req, res) => {
  await githubReadmeService.exportReadmeZip(res, req.user.id, req.params.id, req.body);
});

/** List user's uploaded README image assets */
export const listAssets = asyncHandler(async (req, res) => {
  const assets = await ReadmeAsset.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(60)
    .lean();
  res.json({ success: true, data: { assets } });
});

/** Delete a user-owned README image asset */
export const deleteAsset = asyncHandler(async (req, res) => {
  const asset = await ReadmeAsset.findOneAndDelete({
    _id: req.params.assetId,
    userId: req.user.id,
  });
  if (!asset) {
    throw ApiError.notFound("Asset not found");
  }
  if (asset.storage === "cloudinary" && asset.publicId) {
    await deleteReadmeAssetFromCloudinary(asset.publicId, asset.mimetype);
  } else if (asset.url && asset.url.startsWith("/uploads/readme-assets/")) {
    const localFile = path.resolve("uploads/readme-assets", path.basename(asset.url));
    fs.unlink(localFile, () => {});
  }
  res.json({ success: true, data: { deleted: true, id: req.params.assetId } });
});

/** Upload asset image or gif for README (validated, deduplicated, Cloudinary CDN backed) */
export const uploadAsset = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "No image file provided" });
  }

  const { buffer, detectedMime } = await validateReadmeImageUpload(req.file);
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  // Reuse existing CDN asset if this user already uploaded an identical file
  const existing = await ReadmeAsset.findOne({ userId: req.user.id, sha256 }).lean();
  if (existing) {
    fs.unlink(req.file.path, () => {});
    return res.status(200).json({
      success: true,
      data: {
        url: existing.url,
        filename: existing.filename,
        size: existing.size,
        mimetype: existing.mimetype,
        deduplicated: true,
        asset: existing,
      },
    });
  }

  let finalUrl = `/uploads/readme-assets/${req.file.filename}`;
  let publicId = "";
  let storage = "local";

  if (isCloudinaryConfigured()) {
    try {
      const uploaded = await uploadReadmeAssetToCloudinary(req.file.path, req.user.id, detectedMime);
      finalUrl = uploaded.url;
      publicId = uploaded.publicId;
      storage = "cloudinary";
      fs.unlink(req.file.path, () => {});
    } catch (err) {
      console.warn("[github-readme] Cloudinary upload failed, falling back to local storage:", err.message);
    }
  }

  const asset = await ReadmeAsset.create({
    userId: req.user.id,
    url: finalUrl,
    publicId,
    filename: req.file.filename,
    originalName: req.file.originalname || req.file.filename,
    mimetype: detectedMime,
    size: req.file.size,
    sha256,
    storage,
  });

  res.status(201).json({
    success: true,
    data: {
      url: asset.url,
      filename: asset.filename,
      size: asset.size,
      mimetype: asset.mimetype,
      deduplicated: false,
      asset,
    },
  });
});
