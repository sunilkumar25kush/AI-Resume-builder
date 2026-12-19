import fs from "node:fs";
import path from "node:path";

import mongoose from "mongoose";

import { AVATAR_MIME, validateMagicBytes } from "../middlewares/upload.js";
import { Portfolio } from "../models/Portfolio.js";
import { Resume } from "../models/Resume.js";
import { Template } from "../models/Template.js";
import { ApiError } from "../utils/ApiError.js";
import { recordAuditLog } from "./auditLog.service.js";

export const RESUME_BASE_RENDERERS = Object.freeze([
  "classic-rose-serif",
  "navy-sidebar-timeline",
  "classic-ats-executive",
  "photo-header-split-timeline",
  "dense-analyst-serif",
  "right-sidebar-light",
  "banner-header",
  "compact-fresher-ats",
  "creative-blocks",
  "elegant-serif-gold",
]);

export const PORTFOLIO_BASE_RENDERERS = Object.freeze([
  "spotlight",
  "poster",
  "devport",
  "creative",
  "developer",
  "minimal",
  "editorial",
  "doodle",
]);

export const RESUME_LEGACY_MAP = Object.freeze({
  classic: "classic-rose-serif",
  "classic-serif-rose": "classic-rose-serif",
  modern: "photo-header-split-timeline",
  minimal: "classic-ats-executive",
  compact: "compact-fresher-ats",
  executive: "classic-ats-executive",
  creative: "creative-blocks",
  startup: "right-sidebar-light",
  google: "banner-header",
  microsoft: "banner-header",
  harvard: "dense-analyst-serif",
  elegant: "elegant-serif-gold",
  "modern-pro": "photo-header-split-timeline",
  "tech-engineer": "dense-analyst-serif",
  "navy-executive": "classic-ats-executive",
  timeline: "navy-sidebar-timeline",
});

export const PORTFOLIO_LEGACY_MAP = Object.freeze({
  modern: "creative",
  executive: "minimal",
});

export const BUILT_IN_RESUME_TEMPLATES = [
  {
    slug: "classic-rose-serif",
    type: "resume",
    name: "Classic Rose Serif",
    description: "Centered serif with crimson accent (#C2185B), justified summary, and full-width wrapped skills line.",
    category: "Classic",
    baseRendererId: "classic-rose-serif",
    tier: "free",
    isActive: true,
    isDefault: true,
    sortOrder: 1,
    isBuiltIn: true,
    badge: "T1",
    designTokens: { accentColor: "#C2185B", fontSize: "14px", fontFamily: "Georgia" },
  },
  {
    slug: "navy-sidebar-timeline",
    type: "resume",
    name: "Navy Sidebar Timeline",
    description: "Two-column layout (33/67) with dark navy sidebar (#2B3450), 140px photo, white badges, and work timeline.",
    category: "Modern",
    baseRendererId: "navy-sidebar-timeline",
    tier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 2,
    isBuiltIn: true,
    badge: "T2",
    designTokens: { accentColor: "#2B3450", fontSize: "14px", fontFamily: "Inter", showPhoto: true },
  },
  {
    slug: "classic-ats-executive",
    type: "resume",
    name: "Classic ATS Executive",
    description: "Monochrome serif with small-caps name, 3-column skills bullet grid, 1.5px divider, and maximum ATS safety.",
    category: "ATS Safe",
    baseRendererId: "classic-ats-executive",
    tier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 3,
    isBuiltIn: true,
    badge: "T3 · ATS",
    designTokens: { accentColor: "#000000", fontSize: "14px", fontFamily: "Georgia", showPhoto: false },
  },
  {
    slug: "photo-header-split-timeline",
    type: "resume",
    name: "Photo Header, Split Timeline",
    description: "140x140 photo header, Montserrat name, and 2-column split experience (Left date/company, Right role/bullets).",
    category: "Executive",
    baseRendererId: "photo-header-split-timeline",
    tier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 4,
    isBuiltIn: true,
    badge: "T4",
    designTokens: { accentColor: "#222222", fontSize: "14px", fontFamily: "Montserrat", showPhoto: true },
  },
  {
    slug: "dense-analyst-serif",
    type: "resume",
    name: "Dense Analyst Serif",
    description: "Centered small-caps name, contact icons, summary bullets, 4-col coursework, and dense one-page vertical rhythm.",
    category: "Technical",
    baseRendererId: "dense-analyst-serif",
    tier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 5,
    isBuiltIn: true,
    badge: "T5",
    designTokens: { accentColor: "#000000", fontSize: "13.5px", fontFamily: "Georgia" },
  },
  {
    slug: "right-sidebar-light",
    type: "resume",
    name: "Right Sidebar Light",
    description: "Two-column (68/32) with light gray right sidebar (#F3F4F6), indigo accent (#4F46E5), and skill pills.",
    category: "Modern",
    baseRendererId: "right-sidebar-light",
    tier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 6,
    isBuiltIn: true,
    badge: "T6",
    designTokens: { accentColor: "#4F46E5", fontSize: "14px", fontFamily: "Inter" },
  },
  {
    slug: "banner-header",
    type: "resume",
    name: "Banner Header",
    description: "Full-width colored banner (#0F4C81), left-accent headings, and bordered project cards.",
    category: "Executive",
    baseRendererId: "banner-header",
    tier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 7,
    isBuiltIn: true,
    badge: "T7",
    designTokens: { accentColor: "#0F4C81", fontSize: "14px", fontFamily: "Inter" },
  },
  {
    slug: "compact-fresher-ats",
    type: "resume",
    name: "Compact Fresher ATS",
    description: "Arial, black & white, ultra-compact; education and projects placed before experience.",
    category: "ATS Safe",
    baseRendererId: "compact-fresher-ats",
    tier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 8,
    isBuiltIn: true,
    badge: "T8 · ATS",
    designTokens: { accentColor: "#000000", fontSize: "13px", fontFamily: "Arial", showPhoto: false },
  },
  {
    slug: "creative-blocks",
    type: "resume",
    name: "Creative Blocks",
    description: "Purple pill headings (#7C3AED), colored surname, rounded skill tags, and top-bordered project cards.",
    category: "Creative",
    baseRendererId: "creative-blocks",
    tier: "premium",
    isActive: true,
    isDefault: false,
    sortOrder: 9,
    isBuiltIn: true,
    badge: "T9",
    designTokens: { accentColor: "#7C3AED", fontSize: "14px", fontFamily: "Inter" },
  },
  {
    slug: "elegant-serif-gold",
    type: "resume",
    name: "Elegant Serif Gold",
    description: "Centered Playfair Display name, gold divider (#B08D57), headings with side lines, Lora body.",
    category: "Executive",
    baseRendererId: "elegant-serif-gold",
    tier: "premium",
    isActive: true,
    isDefault: false,
    sortOrder: 10,
    isBuiltIn: true,
    badge: "T10",
    designTokens: { accentColor: "#B08D57", fontSize: "14px", fontFamily: "Lora" },
  },
];

export const BUILT_IN_PORTFOLIO_TEMPLATES = [
  {
    slug: "spotlight",
    type: "portfolio",
    name: "Spotlight",
    description: "Obsidian & crimson aesthetic with avatar halo, dynamic typewriter, connected expertise tree, and featured project spotlight.",
    category: "creative",
    baseRendererId: "spotlight",
    tier: "free",
    isActive: true,
    isDefault: true,
    sortOrder: 1,
    isBuiltIn: true,
    badge: "Spotlight ★",
    idealFor: "Frontend Engineers, Full-Stack Devs, Founders, Creative Tech Leads",
    features: ["Obsidian & Crimson", "Hanging Portrait Halo", "Dual CTA Buttons", "Connected Expertise Tree"],
    designTokens: { theme: "dark", primaryColor: "#e3141f", fontFamily: "Inter" },
  },
  {
    slug: "poster",
    type: "portfolio",
    name: "Poster Brutalist",
    description: "High-contrast brutalist monochrome typography, giant watermark, infinite marquee ticker, and staggered cards.",
    category: "creative",
    baseRendererId: "poster",
    tier: "premium",
    isActive: true,
    isDefault: false,
    sortOrder: 2,
    isBuiltIn: true,
    badge: "Brutalist ★",
    idealFor: "Architects, Visual Artists, Creative Engineers, UI Designers",
    features: ["Brutalist Monochrome", "Dynamic Viewport Sizing", "Infinite Marquee", "Staggered Cards"],
    designTokens: { theme: "light", primaryColor: "#e11d2a", fontFamily: "Inter" },
  },
  {
    slug: "devport",
    type: "portfolio",
    name: "DevPort Cosmic",
    description: "Cosmic dark aesthetics, orbital avatar, glowing typography, smooth scroll, and tech badges.",
    category: "technical",
    baseRendererId: "devport",
    tier: "premium",
    isActive: true,
    isDefault: false,
    sortOrder: 3,
    isBuiltIn: true,
    badge: "Featured ★",
    idealFor: "Full-Stack Developers, Tech Enthusiasts, Creative Engineers",
    features: ["Cosmic Dark Theme", "Orbital Avatar Ring", "Tech Badge Grid", "Floating Experience Card"],
    designTokens: { theme: "dark", primaryColor: "#06b6d4", fontFamily: "Inter" },
  },
  {
    slug: "creative",
    type: "portfolio",
    name: "Modern 3D",
    description: "Midnight indigo theme, 3D avatar spotlight, electric purple gradient, and floating experience card.",
    category: "creative",
    baseRendererId: "creative",
    tier: "premium",
    isActive: true,
    isDefault: false,
    sortOrder: 4,
    isBuiltIn: true,
    badge: "Popular ★",
    idealFor: "Data Analysts, Product Designers, Modern Engineers, Creatives",
    features: ["Midnight Indigo", "3D Avatar Spotlight", "Electric Purple Gradient", "Glassmorphic Cards"],
    designTokens: { theme: "dark", primaryColor: "#8b5cf6", fontFamily: "Inter" },
  },
  {
    slug: "developer",
    type: "portfolio",
    name: "Developer CLI",
    description: "Terminal aesthetics, interactive project cards, and tech stack badges.",
    category: "technical",
    baseRendererId: "developer",
    tier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 5,
    isBuiltIn: true,
    badge: "Engineering",
    idealFor: "Software Engineers, Cloud Architects, Full Stack Developers",
    features: ["CLI Terminal Header", "Code Syntax Blocks", "Monospace Accents", "Blinking Cursor"],
    designTokens: { theme: "dark", primaryColor: "#10b981", fontFamily: "JetBrains Mono" },
  },
  {
    slug: "minimal",
    type: "portfolio",
    name: "Minimal Executive",
    description: "Clean typography, quiet elegance, and refined whitespace.",
    category: "minimal",
    baseRendererId: "minimal",
    tier: "free",
    isActive: true,
    isDefault: false,
    sortOrder: 6,
    isBuiltIn: true,
    badge: "Minimal",
    idealFor: "Executives, Designers, Product Managers, Writers",
    features: ["Minimalist Executive", "Refined Whitespace", "Single-Column Reading", "Zero Distraction"],
    designTokens: { theme: "light", primaryColor: "#2563eb", fontFamily: "Inter" },
  },
  {
    slug: "editorial",
    type: "portfolio",
    name: "Crimson Editorial",
    description: "High-fashion presentation deck with signature crimson & linen aesthetic, cursive script accents, cutout portrait arches, and slide showcases.",
    category: "creative",
    baseRendererId: "editorial",
    tier: "premium",
    isActive: true,
    isDefault: false,
    sortOrder: 7,
    isBuiltIn: true,
    badge: "Editorial ★",
    idealFor: "Creative Directors, Designers, Tech Leads, Strategists",
    features: ["Magazine Deck Spreads", "Cursive Accents", "Cutout Geometric Arch", "Polaroid Showcase"],
    designTokens: { theme: "light", primaryColor: "#8B151B", fontFamily: "Playfair Display" },
  },
  {
    slug: "doodle",
    type: "portfolio",
    name: "Doodle Scrapbook",
    description: "Handmade notebook atelier with ballpoint ink doodles, warm parchment & matte slate contrast, phone mockups, and organic annotations.",
    category: "creative",
    baseRendererId: "doodle",
    tier: "premium",
    isActive: true,
    isDefault: false,
    sortOrder: 8,
    isBuiltIn: true,
    badge: "Doodle ★",
    idealFor: "UI/UX Designers, Product Designers, Illustrators, Creative Developers",
    features: ["Ballpoint Ink Doodles", "Slate & Parchment Deck", "Interactive Device Mockups", "QR Scanner"],
    designTokens: { theme: "dark", primaryColor: "#5A65B8", fontFamily: "Playfair Display" },
  },
];

let seedPromise = null;

/** Idempotently seeds built-in resume & portfolio templates into MongoDB while preserving admin customizations. */
export async function ensureTemplatesSeeded() {
  if (mongoose.connection.readyState !== 1) return;
  if (!seedPromise) {
    seedPromise = (async () => {
      const existingCount = await Template.estimatedDocumentCount();
      if (existingCount === 0) {
        const allBuiltIns = [...BUILT_IN_RESUME_TEMPLATES, ...BUILT_IN_PORTFOLIO_TEMPLATES];
        await Template.bulkWrite(
          allBuiltIns.map((tpl) => ({
            updateOne: {
              filter: { slug: tpl.slug },
              update: { $setOnInsert: tpl },
              upsert: true,
            },
          })),
          { ordered: false },
        );
      } else {
        // Ensure every built-in slug is registered if upgrading from partial state
        const existingSlugs = new Set((await Template.find({}).select("slug").lean()).map((t) => t.slug));
        const missing = [...BUILT_IN_RESUME_TEMPLATES, ...BUILT_IN_PORTFOLIO_TEMPLATES].filter(
          (tpl) => !existingSlugs.has(tpl.slug),
        );
        if (missing.length > 0) {
          await Template.bulkWrite(
            missing.map((tpl) => ({
              updateOne: {
                filter: { slug: tpl.slug },
                update: { $setOnInsert: tpl },
                upsert: true,
              },
            })),
            { ordered: false },
          );
        }
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

function formatTemplateDoc(doc, usageCount = 0) {
  return {
    id: String(doc._id),
    slug: doc.slug,
    type: doc.type,
    name: doc.name,
    description: doc.description || "",
    category: doc.category || "Modern",
    baseRendererId: doc.baseRendererId,
    previewImage: doc.previewImage || "",
    tier: doc.tier || "free",
    isActive: doc.isActive !== false,
    isDefault: Boolean(doc.isDefault),
    sortOrder: doc.sortOrder ?? 0,
    isBuiltIn: Boolean(doc.isBuiltIn),
    badge: doc.badge || "",
    idealFor: doc.idealFor || "",
    features: doc.features || [],
    designTokens: doc.designTokens || {},
    usageCount,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/** Public endpoint helper: returns active templates sorted by display order. */
export async function listPublicTemplates({ type } = {}) {
  await ensureTemplatesSeeded();
  const query = { isActive: true };
  if (type === "resume" || type === "portfolio") {
    query.type = type;
  }
  const docs = await Template.find(query).sort({ sortOrder: 1, createdAt: 1 }).lean();
  return docs.map((d) => formatTemplateDoc(d));
}

/** Returns default active template slug for the given type, with safe built-in fallback. */
export async function getDefaultTemplateSlug(type) {
  await ensureTemplatesSeeded();
  const def = await Template.findOne({ type, isActive: true, isDefault: true }).select("slug").lean();
  if (def?.slug) return def.slug;
  const firstActive = await Template.findOne({ type, isActive: true }).sort({ sortOrder: 1 }).select("slug").lean();
  if (firstActive?.slug) return firstActive.slug;
  return type === "portfolio" ? "spotlight" : "classic-rose-serif";
}

/** Resolves a resume or portfolio template slug to its base renderer and DB design tokens. */
export async function resolveTemplateConfig(type, rawSlug) {
  await ensureTemplatesSeeded();
  const trimmed = String(rawSlug || "").trim().toLowerCase();
  const legacyMap = type === "portfolio" ? PORTFOLIO_LEGACY_MAP : RESUME_LEGACY_MAP;
  const candidate = legacyMap[trimmed] || trimmed;

  const doc =
    (candidate ? await Template.findOne({ type, slug: candidate }).lean() : null) ||
    (trimmed ? await Template.findOne({ type, slug: trimmed }).lean() : null) ||
    (await Template.findOne({ type, isActive: true, isDefault: true }).lean());

  if (doc) {
    return {
      slug: doc.slug,
      baseRendererId: doc.baseRendererId,
      designTokens: doc.designTokens || {},
      tier: doc.tier || "free",
      isActive: doc.isActive !== false,
    };
  }

  return {
    slug: type === "portfolio" ? "spotlight" : "classic-rose-serif",
    baseRendererId: type === "portfolio" ? "spotlight" : "classic-rose-serif",
    designTokens: {},
    tier: "free",
    isActive: true,
  };
}

/** Admin endpoint: lists all templates (active & inactive) with real DB usage counts. */
export async function listAdminTemplates({
  type = "all",
  search = "",
  category = "all",
  tier = "all",
  status = "all",
} = {}) {
  await ensureTemplatesSeeded();

  const query = {};
  if (type === "resume" || type === "portfolio") query.type = type;
  if (category !== "all") query.category = category;
  if (tier === "free" || tier === "premium") query.tier = tier;
  if (status === "active") query.isActive = true;
  else if (status === "inactive") query.isActive = false;

  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [{ name: regex }, { slug: regex }, { description: regex }, { category: regex }];
  }

  const [docs, resumeAgg, portfolioAgg] = await Promise.all([
    Template.find(query).sort({ type: 1, sortOrder: 1, createdAt: 1 }).lean(),
    Resume.aggregate([{ $group: { _id: "$template", count: { $sum: 1 } } }]),
    Portfolio.aggregate([{ $group: { _id: "$design.template", count: { $sum: 1 } } }]),
  ]);

  const rMap = new Map(resumeAgg.map((r) => [r._id, r.count]));
  const pMap = new Map(portfolioAgg.map((p) => [p._id, p.count]));

  return {
    items: docs.map((d) => {
      const usageCount = d.type === "resume" ? (rMap.get(d.slug) ?? 0) : (pMap.get(d.slug) ?? 0);
      return formatTemplateDoc(d, usageCount);
    }),
    renderers: {
      resume: [...RESUME_BASE_RENDERERS],
      portfolio: [...PORTFOLIO_BASE_RENDERERS],
    },
  };
}

/** Validates uploaded preview image magic bytes and returns a public relative URL. */
export async function processTemplatePreviewUpload(file) {
  if (!file) throw ApiError.badRequest("No preview image file uploaded");
  await validateMagicBytes(file, AVATAR_MIME, "Only JPEG, PNG, or WebP preview images are allowed");
  const filename = path.basename(file.path);
  return `/uploads/templates/${filename}`;
}

/** Admin endpoint: creates a new DB-backed resume or portfolio template powered by a valid base renderer. */
export async function createAdminTemplate({ actor, data, req }) {
  await ensureTemplatesSeeded();

  const allowedRenderers = data.type === "portfolio" ? PORTFOLIO_BASE_RENDERERS : RESUME_BASE_RENDERERS;
  if (!allowedRenderers.includes(data.baseRendererId)) {
    throw ApiError.badRequest(
      `Unsupported ${data.type} baseRendererId "${data.baseRendererId}". Supported renderers: ${allowedRenderers.join(", ")}`,
    );
  }

  const slug = data.slug.trim().toLowerCase();
  const exists = await Template.exists({ slug });
  if (exists) {
    throw ApiError.conflict(`Template slug "${slug}" is already in use`);
  }

  // If marked default, require active and unset previous default of same type
  if (data.isDefault) {
    await Template.updateMany({ type: data.type, isDefault: true }, { $set: { isDefault: false } });
  }

  let sortOrder = data.sortOrder;
  if (sortOrder === undefined || sortOrder === null) {
    const last = await Template.findOne({ type: data.type }).sort({ sortOrder: -1 }).select("sortOrder").lean();
    sortOrder = (last?.sortOrder ?? 0) + 1;
  }

  const created = await Template.create({
    slug,
    type: data.type,
    name: data.name,
    description: data.description || "",
    category: data.category || "Modern",
    baseRendererId: data.baseRendererId,
    previewImage: data.previewImage || "",
    tier: data.tier || "free",
    isActive: data.isDefault ? true : data.isActive !== false,
    isDefault: Boolean(data.isDefault),
    sortOrder,
    isBuiltIn: false,
    badge: data.badge || "",
    idealFor: data.idealFor || "",
    features: data.features || [],
    designTokens: data.designTokens || {},
    createdBy: actor._id,
  });

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.template.created",
    targetType: "template",
    targetId: created._id,
    summary: `Created ${created.type} template "${created.name}" (${created.slug}) using renderer ${created.baseRendererId}`,
    metadata: { slug: created.slug, type: created.type, baseRendererId: created.baseRendererId },
  });

  return formatTemplateDoc(created.toObject(), 0);
}

/** Admin endpoint: updates template metadata, design tokens, category, tier, order, or active/default flags. */
export async function updateAdminTemplate({ actor, templateId, data, req }) {
  await ensureTemplatesSeeded();
  if (!mongoose.isValidObjectId(templateId)) {
    throw ApiError.badRequest("Invalid template ID format");
  }

  const tpl = await Template.findById(templateId);
  if (!tpl) {
    throw ApiError.notFound("Template not found");
  }

  if (data.baseRendererId !== undefined) {
    const allowedRenderers = tpl.type === "portfolio" ? PORTFOLIO_BASE_RENDERERS : RESUME_BASE_RENDERERS;
    if (!allowedRenderers.includes(data.baseRendererId)) {
      throw ApiError.badRequest(`Unsupported baseRendererId "${data.baseRendererId}" for ${tpl.type}`);
    }
    tpl.baseRendererId = data.baseRendererId;
  }

  if (data.isActive === false && tpl.isDefault) {
    throw ApiError.badRequest("Cannot disable the current default template. Set another template as default first.");
  }

  if (data.isActive === false) {
    const activeCount = await Template.countDocuments({ type: tpl.type, isActive: true, _id: { $ne: tpl._id } });
    if (activeCount === 0) {
      throw ApiError.badRequest(`At least one active ${tpl.type} template must remain enabled`);
    }
  }

  if (data.name !== undefined) tpl.name = data.name;
  if (data.description !== undefined) tpl.description = data.description;
  if (data.category !== undefined) tpl.category = data.category;
  if (data.previewImage !== undefined) tpl.previewImage = data.previewImage;
  if (data.tier !== undefined) tpl.tier = data.tier;
  if (data.isActive !== undefined) tpl.isActive = data.isActive;
  if (data.sortOrder !== undefined) tpl.sortOrder = data.sortOrder;
  if (data.badge !== undefined) tpl.badge = data.badge;
  if (data.idealFor !== undefined) tpl.idealFor = data.idealFor;
  if (data.features !== undefined) tpl.features = data.features;
  if (data.designTokens !== undefined) {
    tpl.designTokens = {
      ...(tpl.designTokens?.toObject ? tpl.designTokens.toObject() : tpl.designTokens),
      ...data.designTokens,
    };
  }

  if (data.isDefault === true) {
    tpl.isDefault = true;
    tpl.isActive = true;
    await Template.updateMany({ type: tpl.type, _id: { $ne: tpl._id } }, { $set: { isDefault: false } });
  }

  await tpl.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.template.updated",
    targetType: "template",
    targetId: tpl._id,
    summary: `Updated ${tpl.type} template "${tpl.name}" (${tpl.slug})`,
    metadata: { slug: tpl.slug, updatedFields: Object.keys(data) },
  });

  const usageCount =
    tpl.type === "resume"
      ? await Resume.countDocuments({ template: tpl.slug })
      : await Portfolio.countDocuments({ "design.template": tpl.slug });

  return formatTemplateDoc(tpl.toObject(), usageCount);
}

/** Sets a template as the active default for its type (`resume` or `portfolio`). */
export async function setDefaultAdminTemplate({ actor, templateId, req }) {
  return updateAdminTemplate({
    actor,
    templateId,
    data: { isDefault: true, isActive: true },
    req,
  });
}

/** Batch updates display `sortOrder` across a list of template IDs of the same type. */
export async function reorderAdminTemplates({ actor, type, orderedIds, req }) {
  await ensureTemplatesSeeded();
  if (!orderedIds.length) return [];

  const ops = orderedIds.map((id, idx) => ({
    updateOne: {
      filter: { _id: id, type },
      update: { $set: { sortOrder: idx + 1 } },
    },
  }));
  await Template.bulkWrite(ops);

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.template.reordered",
    targetType: "template",
    targetId: type,
    summary: `Reordered ${orderedIds.length} ${type} templates`,
    metadata: { type, orderedIds },
  });

  return listAdminTemplates({ type });
}

/**
 * Safely deletes a template. If actively referenced by resumes or portfolios,
 * requires an explicit replacement `migrateToSlug` to migrate existing records cleanly before deleting.
 */
export async function deleteAdminTemplate({ actor, templateId, migrateToSlug = "", req }) {
  await ensureTemplatesSeeded();
  if (!mongoose.isValidObjectId(templateId)) {
    throw ApiError.badRequest("Invalid template ID format");
  }

  const tpl = await Template.findById(templateId);
  if (!tpl) {
    throw ApiError.notFound("Template not found");
  }
  if (tpl.isDefault) {
    throw ApiError.badRequest("Cannot delete the default template. Set another default template first.");
  }

  const remainingSameType = await Template.countDocuments({ type: tpl.type, _id: { $ne: tpl._id } });
  if (remainingSameType === 0) {
    throw ApiError.badRequest(`Cannot delete the last remaining ${tpl.type} template`);
  }

  const usageCount =
    tpl.type === "resume"
      ? await Resume.countDocuments({ template: tpl.slug })
      : await Portfolio.countDocuments({ "design.template": tpl.slug });

  let migratedTo = null;
  if (usageCount > 0) {
    const cleanTarget = String(migrateToSlug || "").trim().toLowerCase();
    if (!cleanTarget || cleanTarget === tpl.slug) {
      throw new ApiError(
        409,
        `Template "${tpl.name}" is referenced by ${usageCount} ${tpl.type}(s). Select a target template to safely migrate references before deleting.`,
        { code: "TEMPLATE_IN_USE", usageCount, slug: tpl.slug },
      );
    }

    const replacement = await Template.findOne({ type: tpl.type, slug: cleanTarget }).lean();
    if (!replacement) {
      throw ApiError.badRequest(`Migration target template "${cleanTarget}" not found for type "${tpl.type}"`);
    }

    if (tpl.type === "resume") {
      await Resume.updateMany({ template: tpl.slug }, { $set: { template: replacement.slug } });
    } else {
      await Portfolio.updateMany({ "design.template": tpl.slug }, { $set: { "design.template": replacement.slug } });
    }
    migratedTo = replacement.slug;
  }

  // Delete uploaded local preview image file if stored under /uploads/templates/
  if (tpl.previewImage && tpl.previewImage.startsWith("/uploads/templates/")) {
    const filename = path.basename(tpl.previewImage);
    fs.unlink(path.resolve("uploads/templates", filename), () => {});
  }

  await Template.deleteOne({ _id: tpl._id });

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.template.deleted",
    targetType: "template",
    targetId: tpl._id,
    summary: migratedTo
      ? `Deleted ${tpl.type} template "${tpl.name}" (${tpl.slug}) after migrating ${usageCount} record(s) to "${migratedTo}"`
      : `Deleted unused ${tpl.type} template "${tpl.name}" (${tpl.slug})`,
    metadata: { slug: tpl.slug, type: tpl.type, usageCount, migratedTo },
  });

  return { deletedId: String(tpl._id), deletedSlug: tpl.slug, migratedCount: usageCount, migratedTo };
}
