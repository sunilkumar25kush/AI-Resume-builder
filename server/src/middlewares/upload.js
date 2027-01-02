import fs from "node:fs";
import { fileTypeFromBuffer } from "file-type";

import multer from "multer";

import { ApiError } from "../utils/ApiError.js";

const AVATAR_DIR = "uploads/avatars";
const RESUME_DIR = "uploads/resumes";
const JD_DIR = "uploads/jds";
const README_ASSET_DIR = "uploads/readme-assets";
const TEMPLATE_PREVIEW_DIR = "uploads/templates";
const CMS_ASSET_DIR = "uploads/cms";

for (const dir of [AVATAR_DIR, RESUME_DIR, JD_DIR, README_ASSET_DIR, TEMPLATE_PREVIEW_DIR, CMS_ASSET_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export const AVATAR_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
export const README_ASSET_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);
export const RESUME_MIME = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
export const JD_MIME = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
]);

function extensionFor(mimeType) {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") return "jpg";
  if (mimeType === "image/gif") return "gif";
  if (mimeType === "image/svg+xml") return "svg";
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType === "text/plain") return "txt";
  return "docx";
}

/** Create a multer instance for a specific upload kind. */
function createUpload({ dir, maxBytes, allowedMime, message }) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}.${extensionFor(file.mimetype)}`),
  });

  // First gate: reject bad Content-Type headers before the file hits disk.
  const fileFilter = (_req, file, cb) => {
    if (!allowedMime.has(file.mimetype)) {
      return cb(ApiError.badRequest(message));
    }
    cb(null, true);
  };

  return multer({ storage, fileFilter, limits: { fileSize: maxBytes } });
}

export const uploadAvatar = createUpload({
  dir: AVATAR_DIR,
  maxBytes: 2 * 1024 * 1024,
  allowedMime: AVATAR_MIME,
  message: "Only JPEG, PNG or WebP images are allowed",
});

export const uploadTemplatePreview = createUpload({
  dir: TEMPLATE_PREVIEW_DIR,
  maxBytes: 5 * 1024 * 1024,
  allowedMime: AVATAR_MIME,
  message: "Only JPEG, PNG or WebP preview images are allowed",
});

export const uploadCmsImage = createUpload({
  dir: CMS_ASSET_DIR,
  maxBytes: 5 * 1024 * 1024,
  allowedMime: AVATAR_MIME,
  message: "Only JPEG, PNG or WebP images up to 5MB are allowed",
});

export const uploadResume = createUpload({
  dir: RESUME_DIR,
  maxBytes: 10 * 1024 * 1024,
  allowedMime: RESUME_MIME,
  message: "Only PDF or DOCX files are allowed",
});

export const uploadJd = createUpload({
  dir: JD_DIR,
  maxBytes: 10 * 1024 * 1024,
  allowedMime: JD_MIME,
  message: "Only PDF, DOCX or TXT files are allowed",
});

export const uploadReadmeAsset = createUpload({
  dir: README_ASSET_DIR,
  maxBytes: 5 * 1024 * 1024,
  allowedMime: README_ASSET_MIME,
  message: "Only JPEG, PNG, WebP, GIF, or SVG images up to 5MB are allowed",
});

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MIN_BINARY_DOC_BYTES = 64;

/** Verify container-level signatures so renamed/corrupted files fail fast. */
function isValidDocumentStructure(buffer, expectedMime, detectedMime) {
  if (!buffer || buffer.length < MIN_BINARY_DOC_BYTES) return false;
  if (detectedMime === "application/pdf") {
    return buffer.subarray(0, 1024).includes(Buffer.from("%PDF-"));
  }
  if (expectedMime === DOCX_MIME && (detectedMime === DOCX_MIME || detectedMime === "application/zip")) {
    const hasZipMagic = buffer[0] === 0x50 && buffer[1] === 0x4b;
    const hasWordXml = buffer.includes(Buffer.from("word/document.xml"));
    return hasZipMagic && hasWordXml;
  }
  return true;
}

/**
 * Second gate: validate actual file content via magic bytes & container signature.
 * Call AFTER multer has saved the file (req.file is populated).
 *
 * Reads the file header/container bytes and confirms the real MIME type is in
 * the allowed set. Deletes the file and throws 400 if empty, corrupted, or spoofed.
 * Plain-text files have no magic bytes — allowed only when text/plain is permitted.
 *
 * @param {Express.Multer.File} file   req.file from the multer middleware
 * @param {Set<string>}         allowedMime  same set used by the fileFilter
 * @param {string}              message      user-facing rejection message
 */
export async function validateMagicBytes(file, allowedMime, message) {
  if (!file) return;

  let fileBuffer;
  try {
    fileBuffer = await fs.promises.readFile(file.path);
  } catch {
    fs.unlink(file.path, () => {});
    throw ApiError.badRequest("Could not verify file integrity — please try again");
  }

  if (fileBuffer.length === 0) {
    fs.unlink(file.path, () => {});
    throw ApiError.badRequest("Uploaded file is empty — please select a valid file with readable content");
  }

  if (fileBuffer.length < MIN_BINARY_DOC_BYTES && !allowedMime.has("text/plain")) {
    fs.unlink(file.path, () => {});
    throw ApiError.badRequest("Uploaded file is corrupted or incomplete — please upload a valid PDF or DOCX document");
  }

  let detected;
  try {
    detected = await fileTypeFromBuffer(fileBuffer);
  } catch {
    fs.unlink(file.path, () => {});
    throw ApiError.badRequest("Could not verify file integrity — please try again");
  }

  // Plain-text files have no binary magic bytes — allow only if text/plain is in allowedMime.
  if (detected === undefined) {
    if (allowedMime.has("text/plain") && !fileBuffer.subarray(0, 512).includes(0)) return;
    fs.unlink(file.path, () => {});
    throw ApiError.badRequest(message);
  }

  const isDocxZipFallback = file.mimetype === DOCX_MIME && allowedMime.has(DOCX_MIME) && detected.mime === "application/zip";
  if (!allowedMime.has(detected.mime) && !isDocxZipFallback) {
    fs.unlink(file.path, () => {});
    throw ApiError.badRequest(message);
  }

  if ((allowedMime.has("application/pdf") || allowedMime.has(DOCX_MIME)) && !isValidDocumentStructure(fileBuffer, file.mimetype, detected.mime)) {
    fs.unlink(file.path, () => {});
    throw ApiError.badRequest("Uploaded document appears corrupted or malformed — please verify the file and try again");
  }
}

/** In-memory upload for the portfolio extraction pipeline (zero disk footprint) */
const memoryStorage = multer.memoryStorage();
export const uploadPortfolioResume = multer({
  storage: memoryStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!RESUME_MIME.has(file.mimetype)) {
      return cb(ApiError.badRequest("Only PDF or DOCX files are allowed"));
    }
    cb(null, true);
  },
});

/** Validates binary magic bytes & container integrity directly from an in-memory buffer */
export async function validateMemoryMagicBytes(file, allowedMime = RESUME_MIME, message = "Only PDF or DOCX files are allowed") {
  if (!file || !file.buffer) {
    throw ApiError.badRequest("No file uploaded");
  }
  if (file.buffer.length === 0) {
    throw ApiError.badRequest("Uploaded file is empty — please select a valid file");
  }
  if (file.buffer.length < MIN_BINARY_DOC_BYTES) {
    throw ApiError.badRequest("Uploaded file is corrupted or incomplete");
  }

  let detected;
  try {
    detected = await fileTypeFromBuffer(file.buffer);
  } catch {
    throw ApiError.badRequest("Could not verify file integrity — please try again");
  }

  const isDocxZipFallback = file.mimetype === DOCX_MIME && allowedMime.has(DOCX_MIME) && detected?.mime === "application/zip";
  if (!detected || (!allowedMime.has(detected.mime) && !isDocxZipFallback)) {
    throw ApiError.badRequest(message);
  }

  if (!isValidDocumentStructure(file.buffer, file.mimetype, detected.mime)) {
    throw ApiError.badRequest("Uploaded document appears corrupted or malformed — please verify the file and try again");
  }

  return detected;
}

/**
 * Validate uploaded GitHub README image assets (JPEG, PNG, WebP, GIF, and sanitized SVG).
 * Returns { buffer, detectedMime } or deletes file and throws 400 on unsafe/spoofed content.
 */
export async function validateReadmeImageUpload(file) {
  if (!file) throw ApiError.badRequest("No image file provided");
  const cleanup = () => fs.promises.unlink(file.path).catch(() => {});
  let buffer;
  try {
    buffer = await fs.promises.readFile(file.path);
  } catch {
    await cleanup();
    throw ApiError.badRequest("Could not read uploaded image — please try again");
  }

  if (!buffer || buffer.length < 16) {
    await cleanup();
    throw ApiError.badRequest("Uploaded image is empty or corrupted");
  }

  if (file.mimetype === "image/svg+xml") {
    const text = buffer.toString("utf8");
    const hasSvgRoot = /<svg[\s>]/i.test(text);
    const hasUnsafeMarkup =
      /<\s*script\b/i.test(text) ||
      /<\s*foreignObject\b/i.test(text) ||
      /\bon[a-z]+\s*=/i.test(text) ||
      /javascript\s*:/i.test(text);

    if (!hasSvgRoot || hasUnsafeMarkup) {
      await cleanup();
      throw ApiError.badRequest("SVG contains unsupported scripts or malformed markup");
    }
    return { buffer, detectedMime: "image/svg+xml" };
  }

  let detected;
  try {
    detected = await fileTypeFromBuffer(buffer);
  } catch {
    await cleanup();
    throw ApiError.badRequest("Could not verify image format — please upload PNG, JPG, WebP, GIF, or safe SVG");
  }

  if (!detected || !README_ASSET_MIME.has(detected.mime)) {
    await cleanup();
    throw ApiError.badRequest("Only JPEG, PNG, WebP, GIF, or SVG images are allowed");
  }

  return { buffer, detectedMime: detected.mime };
}
