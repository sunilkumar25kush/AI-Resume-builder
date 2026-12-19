import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Resume } from "../models/Resume.js";
import User from "../models/User.js";
import { REQUIRE_AUTH } from "../constants/index.js";
import { resolveGuestUser } from "../middlewares/auth.js";
import { ApiError } from "../utils/ApiError.js";
import { validateMagicBytes, RESUME_MIME } from "../middlewares/upload.js";
import { parseResumeDocument } from "./resumeParser.js";
import { createSnapshot, ensureInitialSnapshot } from "./versions.service.js";
import { renderResumePdf, verifyPrintToken } from "./pdfExport.service.js";
import { verifyToken } from "../utils/token.js";
import { getDefaultTemplateSlug, resolveTemplateConfig } from "./template.service.js";

const UPLOADS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..", "uploads");

/** Parse an uploaded file, storing the result in a Resume document. */
export async function createResume({ userId, file }) {
  if (!file) throw ApiError.badRequest("No file uploaded");

  // Second gate: validate actual file magic bytes (client may spoof Content-Type).
  await validateMagicBytes(file, RESUME_MIME, "Only PDF or DOCX files are allowed");

  let parsedResult;
  let parseError = "";

  try {
    const fileBuffer = await fs.promises.readFile(file.path);
    parsedResult = await parseResumeDocument(fileBuffer, file.mimetype);
  } catch (error) {
    parseError =
      error.code === "UNREADABLE"
        ? error.message
        : "Could not parse this file — it may be corrupted, password-protected, or scanned without selectable text";
  }

  if (!parsedResult?.parsedData) {
    fs.unlink(file.path, () => { });
    throw ApiError.badRequest(parseError);
  }

  const defaultTplSlug = await getDefaultTemplateSlug("resume");
  const resolvedTpl = await resolveTemplateConfig("resume", defaultTplSlug);

  const created = await Resume.create({
    user: userId,
    fileName: file.originalname,
    fileType: file.mimetype,
    fileSize: file.size,
    filePath: path.relative(UPLOADS_ROOT, file.path),
    parseWarnings: parsedResult.parseWarnings ?? [],
    parseMeta: parsedResult.parseMeta ?? null,
    parsedData: parsedResult.parsedData,
    template: resolvedTpl.slug,
  });

  const safeResume = created.toObject();
  delete safeResume.filePath;
  delete safeResume.__v;
  await createSnapshot(userId, created._id, safeResume, {
    source: "initial",
    note: "Initial imported resume",
  }).catch(() => { });
  return safeResume;
}

export async function listResumes(userId, { page = 1, limit = 20 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const activeFilter = { user: userId, "moderation.isRemoved": { $ne: true } };
  const [resumes, total] = await Promise.all([
    Resume.find(activeFilter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select("-filePath -__v")
      .lean(),
    Resume.countDocuments(activeFilter),
  ]);

  return {
    resumes,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

/**
 * Scratch-build entry point: a fresh resume with empty content, prefilled
 * with the user's own name/email so they only fill in what's missing.
 */
export async function createBlankResume(userId, template, user) {
  const fullUser = user?.targetJobTitle !== undefined ? user : await User.findById(userId).lean();
  const shouldPopulate = fullUser?.autoPopulateResume !== false;
  const resolvedTpl = await resolveTemplateConfig("resume", template || (await getDefaultTemplateSlug("resume")));

  const parsedData = {
    name: shouldPopulate ? (fullUser?.name ?? "") : "",
    title: shouldPopulate ? (fullUser?.targetJobTitle ?? "") : "",
    summary: "",
    contact: {
      email: shouldPopulate ? (fullUser?.email ?? "") : "",
      phone: shouldPopulate ? (fullUser?.phone ?? "") : "",
      location: shouldPopulate ? (fullUser?.location ?? "") : "",
      linkedin: shouldPopulate ? (fullUser?.linkedin ?? "") : "",
      github: shouldPopulate ? (fullUser?.github ?? "") : "",
      website: shouldPopulate ? (fullUser?.website ?? "") : "",
      linkedinUrl: shouldPopulate ? (fullUser?.linkedinUrl ?? "") : "",
      githubUrl: shouldPopulate ? (fullUser?.githubUrl ?? "") : "",
      websiteUrl: shouldPopulate ? (fullUser?.websiteUrl ?? "") : "",
      contactOrder: shouldPopulate ? (fullUser?.contactOrder ?? []) : [],
      customLinks: shouldPopulate ? (fullUser?.customLinks ?? []) : [],
    },
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    languages: [],
    awards: [],
    customSections: [],
    hiddenSections: [],
    sectionOrder: [
      "summary",
      "experience",
      "education",
      "projects",
      "skills",
      "certifications",
      "languages",
      "awards",
      "customSections",
    ],
  };
  const createdBlank = await Resume.create({
    user: userId,
    fileName: "untitled-resume.pdf",
    fileType: "application/pdf",
    fileSize: 0,
    filePath: "",
    parsedData,
    template: resolvedTpl.slug,
    ...(Object.keys(resolvedTpl.designTokens || {}).length > 0
      ? {
          customization: {
            ...(resolvedTpl.designTokens.accentColor ? { accentColor: resolvedTpl.designTokens.accentColor } : {}),
            ...(resolvedTpl.designTokens.fontFamily ? { fontFamily: resolvedTpl.designTokens.fontFamily } : {}),
            ...(resolvedTpl.designTokens.fontSize ? { fontSize: resolvedTpl.designTokens.fontSize, baseFontSize: resolvedTpl.designTokens.fontSize } : {}),
          },
        }
      : {}),
  });
  await createSnapshot(userId, createdBlank._id, createdBlank, {
    source: "initial",
    note: "Initial blank resume",
  }).catch(() => { });
  return createdBlank;
}

export async function getResume(userId, resumeId) {
  const resume = await Resume.findOne({ _id: resumeId, user: userId, "moderation.isRemoved": { $ne: true } })
    .select("-filePath -__v")
    .lean();
  if (!resume) throw new ApiError(404, "Resume not found");
  resume.resolvedTemplate = await resolveTemplateConfig("resume", resume.template);
  return resume;
}

export async function updateResume(userId, resumeId, update) {
  const beforeUpdate = await Resume.findOne({ _id: resumeId, user: userId, "moderation.isRemoved": { $ne: true } }).lean();
  if (!beforeUpdate) throw new ApiError(404, "Resume not found");
  await ensureInitialSnapshot(userId, resumeId, beforeUpdate);

  // $set with dotted paths so partial parsedData patches never wipe
  // the sibling sections (nested object assignment would replace them).
  const set = {};
  if (update.parsedData) {
    for (const [key, value] of Object.entries(update.parsedData)) set[`parsedData.${key}`] = value;
  }
  if (update.template) set.template = update.template;
  if (update.fileName) set.fileName = update.fileName;
  if (update.customization) set.customization = update.customization;
  const resume = await Resume.findOneAndUpdate({ _id: resumeId, user: userId }, { $set: set }, { returnDocument: "after", runValidators: true })
    .select("-filePath -__v")
    .lean();
  if (!resume) throw new ApiError(404, "Resume not found");
  // Snapshot the saved state (post-update) — no-op saves are deduped.
  await createSnapshot(userId, resumeId, resume, {
    source: update.versionSource || "manual",
    note: update.versionNote || "",
  });
  return resume;
}

export async function deleteResume(userId, resumeId) {
  const resume = await Resume.findOneAndDelete({ _id: resumeId, user: userId });
  if (!resume) throw new ApiError(404, "Resume not found");
  if (resume.filePath) {
    fs.unlink(path.join(UPLOADS_ROOT, resume.filePath), () => { });
  }
  return { id: resumeId };
}

export async function exportPdf(userId, resumeId, { density, theme, atsMode = false }) {
  return renderResumePdf(userId, resumeId, { density, theme, atsMode });
}

export async function getPrintData(req) {
  const resumeId = req.params.id;
  const token = req.query.token;
  let userId;

  if (token) {
    userId = verifyPrintToken(token, resumeId);
  } else {
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    const sessionToken = req.cookies?.token || bearer;
    if (!sessionToken) {
      if (!REQUIRE_AUTH) {
        const guest = await resolveGuestUser();
        userId = guest._id;
      } else {
        throw ApiError.unauthorized("Authentication required");
      }
    } else {
      try {
        const payload = verifyToken(sessionToken);
        const user = await User.findById(payload.sub);
        if (!user || !user.isActive) throw ApiError.unauthorized("Account unavailable");
        userId = user._id;
      } catch (err) {
        if (!REQUIRE_AUTH) {
          const guest = await resolveGuestUser();
          userId = guest._id;
        } else {
          throw err;
        }
      }
    }
  }

  const resume = await Resume.findOne({ _id: resumeId, "moderation.isRemoved": { $ne: true } })
    .select("-filePath -__v")
    .lean();
  if (!resume) throw ApiError.notFound("Resume not found");
  if (String(resume.user) !== String(userId)) {
    throw ApiError.forbidden("Access denied");
  }

  resume.resolvedTemplate = await resolveTemplateConfig("resume", resume.template);
  return resume;
}

