import fs from "node:fs";
import path from "node:path";

import mongoose from "mongoose";

import { AVATAR_MIME, validateMagicBytes } from "../middlewares/upload.js";
import { SiteContent } from "../models/SiteContent.js";
import { ApiError } from "../utils/ApiError.js";
import { recordAuditLog } from "./auditLog.service.js";
import { isCloudinaryConfigured, uploadCmsAssetToCloudinary } from "./cloudinary.service.js";

export const DEFAULT_CMS_SNAPSHOT = Object.freeze({
  homepage: {
    heroBadge: "Applicant Tracking System and Developer Portfolio Suite",
    heroTitle: "Build an interview-winning resume and live portfolio in minutes",
    heroDescription:
      "Optimize your qualifications against target job descriptions with instant keyword analysis, then publish an interactive developer portfolio website with one click.",
    primaryCtaText: "Create Resume Free",
    primaryCtaLink: "/login",
    secondaryCtaText: "Explore Portfolios",
    secondaryCtaLink: "/portfolio-templates",
    proofSignals: [
      "Zero credit card required",
      "Instant PDF and Word export",
      "Deterministic ATS validation",
    ],
    featuresHeading: "Every tool engineered to take you from draft to interview",
    featuresSubheading:
      "One structured career profile powers your ATS resume, skill gap analysis, live portfolio site, and GitHub profile README.",
    features: [
      {
        id: "feat-resume",
        title: "Resume Creation",
        description: "Upload PDF/DOCX, start from scratch, or use the guided wizard with 10 print-accurate templates.",
        to: "/ai-resume-builder",
        cta: "Explore Resume Builder",
      },
      {
        id: "feat-ats",
        title: "ATS Analysis",
        description: "Deterministic 17-check audit across Impact, Brevity, Style, and Parsing Compatibility.",
        to: "/ats-resume-checker",
        cta: "Run ATS Check",
      },
      {
        id: "feat-ai",
        title: "AI Optimization",
        description: "Compare before/after bullet suggestions against target job descriptions without invented facts.",
        to: "/ai-resume-optimizer",
        cta: "Try AI Optimizer",
      },
      {
        id: "feat-portfolio",
        title: "Portfolio Generation",
        description: "Turn parsed resume achievements into live developer sites across interactive themes.",
        to: "/portfolio-builder",
        cta: "Build Portfolio",
      },
      {
        id: "feat-readme",
        title: "GitHub README Studio",
        description: "Design GitHub profile READMEs from 17 templates, validate Markdown, and publish via API.",
        to: "/github-readme-generator",
        cta: "Create README",
      },
    ],
    stats: [
      {
        id: "stat-ats-checks",
        value: "17 Checks",
        label: "Deterministic ATS Audit",
        caption: "Evaluates Impact, Brevity, Style, and Section Parsing",
      },
      {
        id: "stat-resume-tpl",
        value: "10 Layouts",
        label: "Print-Ready Resume Templates",
        caption: "A4 vector PDF, Word DOCX, and JSON exports",
      },
      {
        id: "stat-portfolio-tpl",
        value: "8 Themes",
        label: "Developer Portfolio Designs",
        caption: "Instant /p/:slug links & React/HTML ZIP code exports",
      },
      {
        id: "stat-readme-tpl",
        value: "17 Styles",
        label: "GitHub Profile READMEs",
        caption: "Live Markdown preview and direct GitHub commit flow",
      },
    ],
    testimonials: [],
  },
  faqs: [
    {
      id: "faq-ats-accuracy",
      category: "ATS Checker",
      question: "How accurate is the deterministic ATS scoring algorithm?",
      answer:
        "Our parser evaluates section hierarchy, contact completeness, measurable impact metrics, bullet brevity, style quality, and job keyword coverage across 17 weighted checks. Because scoring rules run deterministically alongside optional job-description comparison, scores stay reproducible and explainable.",
      showOnLanding: true,
    },
    {
      id: "faq-portfolio-code",
      category: "Portfolio Builder",
      question: "Can I export my developer portfolio to raw code?",
      answer:
        "Yes. Every portfolio can be published to an instant public URL (/p/your-slug) or exported as a React + Vite source bundle or pre-built static HTML archive with zero vendor lock-in.",
      showOnLanding: true,
    },
    {
      id: "faq-resume-formats",
      category: "Resume Builder",
      question: "What file formats can I download for my resumes?",
      answer:
        "You can export clean vector A4 PDF documents as well as editable Microsoft Word (.docx) files and JSON career backups, including a Single-Column ATS PDF export option.",
      showOnLanding: true,
    },
    {
      id: "faq-privacy",
      category: "Privacy & Security",
      question: "Do you sell or share my resume data with recruiters or third parties?",
      answer:
        "No. Your resumes, contact details, career history, and draft portfolios remain private to your account. We do not sell candidate data to third parties or share drafts publicly unless you publish a portfolio URL.",
      showOnLanding: true,
    },
    {
      id: "faq-ai-tailor",
      category: "AI Optimization",
      question: "How does the AI tailor my resume to specific job descriptions?",
      answer:
        "When you paste a job description or select a saved posting, the optimizer extracts technical skills, role requirements, and missing keywords, then proposes diff-based bullet and summary rewrites grounded strictly in your actual career records.",
      showOnLanding: true,
    },
    {
      id: "faq-custom-slug",
      category: "Portfolio Builder",
      question: "Can I use a custom URL slug for my portfolio?",
      answer:
        "Yes. You can claim an alphanumeric URL handle such as /p/yourname inside Publish Settings, toggle public visibility anytime, and configure SEO title and meta description tags.",
      showOnLanding: true,
    },
    {
      id: "faq-free-plan",
      category: "Account & Billing",
      question: "What is included in the Open Access Free Plan?",
      answer:
        "Core accounts include access to free resume templates, PDF/DOCX exports, deterministic ATS audits, AI optimization, portfolio templates, and the GitHub README generator under platform rate limits.",
      showOnLanding: true,
    },
    {
      id: "faq-ats-no-jd",
      category: "ATS Checker",
      question: "Can I run an ATS check without pasting a job description?",
      answer:
        "Yes. Our standalone ATS Check workspace evaluates any uploaded PDF/DOCX or saved resume across 17 weighted checks spanning Impact, Brevity, Style, and Sections & ATS Parsing with or without a JD.",
      showOnLanding: false,
    },
  ],
  seo: [
    {
      path: "/",
      pageName: "Homepage",
      title: "AI Resume Builder, ATS Checker & Developer Portfolio Generator | ResumeBuddy",
      description:
        "Online AI Resume Builder and ATS Resume Builder with 17-check recruiter audits, 10 print-ready templates, AI Portfolio Builder, and GitHub README Generator.",
      canonicalUrl: "",
      ogImage: "/blog/resume-vs-portfolio.svg",
      robots: "index, follow",
      schemaEnabled: true,
      customJsonLd: "",
    },
    {
      path: "/ai-resume-builder",
      pageName: "AI Resume Builder",
      title: "AI Resume Builder — Create & Customize ATS Resumes | ResumeBuddy",
      description: "Build, upload, and tailor ATS-ready technical resumes across 10 print-accurate templates with live A4 preview.",
      canonicalUrl: "",
      ogImage: "/blog/ats-parsing-guide.svg",
      robots: "index, follow",
      schemaEnabled: true,
      customJsonLd: "",
    },
    {
      path: "/ats-resume-checker",
      pageName: "ATS Resume Checker",
      title: "Free ATS Resume Checker — 17-Check Audit | ResumeBuddy",
      description: "Scan any PDF or DOCX resume for parsing traps, measurable impact, brevity, and optional job description alignment.",
      canonicalUrl: "",
      ogImage: "/blog/ats-parsing-guide.svg",
      robots: "index, follow",
      schemaEnabled: true,
      customJsonLd: "",
    },
    {
      path: "/portfolio-builder",
      pageName: "Portfolio Builder",
      title: "Developer Portfolio Builder from Resume | ResumeBuddy",
      description: "Turn your resume into an interactive developer portfolio site across 8 themes with custom /p/:slug links and code exports.",
      canonicalUrl: "",
      ogImage: "/blog/resume-vs-portfolio.svg",
      robots: "index, follow",
      schemaEnabled: true,
      customJsonLd: "",
    },
    {
      path: "/pricing",
      pageName: "Pricing",
      title: "Pricing — Transparent Access & Plans | ResumeBuddy",
      description: "Clear feature access, rate guardrails, and subscription plans for ResumeBuddy.",
      canonicalUrl: "",
      ogImage: "/blog/ats-parsing-guide.svg",
      robots: "index, follow",
      schemaEnabled: true,
      customJsonLd: "",
    },
    {
      path: "/faq",
      pageName: "FAQ",
      title: "Frequently Asked Questions | ResumeBuddy",
      description: "Answers covering ATS scoring, AI safety guardrails, PDF/DOCX exports, and developer portfolios.",
      canonicalUrl: "",
      ogImage: "/blog/ats-parsing-guide.svg",
      robots: "index, follow",
      schemaEnabled: true,
      customJsonLd: "",
    },
    {
      path: "/contact",
      pageName: "Contact",
      title: "Contact & Support | ResumeBuddy",
      description: "Send questions about ATS scoring, exports, portfolio publishing, or account requests to ResumeBuddy support.",
      canonicalUrl: "",
      ogImage: "/blog/ats-parsing-guide.svg",
      robots: "index, follow",
      schemaEnabled: true,
      customJsonLd: "",
    },
  ],
  announcements: [],
  contact: {
    companyName: "ResumeBuddy",
    tagline:
      "Deterministic ATS resume optimization, developer portfolio generator, and GitHub profile README studio built for engineers and technical talent.",
    supportEmail: "support@resumebuddy.app",
    location: "Remote / Web Platform",
    responseTime: "Replies within 1–2 business days",
    socialLinks: [
      { id: "social-github", platform: "GitHub", label: "GitHub", url: "https://github.com" },
    ],
  },
});

function cloneDefaultSnapshot() {
  return JSON.parse(JSON.stringify(DEFAULT_CMS_SNAPSHOT));
}

let initPromise = null;

/** Ensures the singleton SiteContent document exists in MongoDB. */
export async function ensureSiteContentInitialized() {
  if (mongoose.connection.readyState !== 1) return null;
  if (!initPromise) {
    initPromise = (async () => {
      const exists = await SiteContent.exists({ key: "global" });
      if (!exists) {
        const snapshot = cloneDefaultSnapshot();
        await SiteContent.create({
          key: "global",
          version: 1,
          draft: snapshot,
          published: cloneDefaultSnapshot(),
          hasUnpublishedChanges: false,
          publishedAt: new Date(),
        }).catch(() => {});
      }
    })().finally(() => {
      initPromise = null;
    });
  }
  await initPromise;
  return SiteContent.findOne({ key: "global" }).lean();
}

/** Public endpoint: returns ONLY published CMS content with active scheduled announcements. */
export async function getPublicCmsContent() {
  if (mongoose.connection.readyState !== 1) {
    return {
      ...cloneDefaultSnapshot(),
      announcements: [],
      version: 1,
      publishedAt: new Date().toISOString(),
    };
  }

  const doc = await ensureSiteContentInitialized();
  const published = doc?.published || cloneDefaultSnapshot();
  const nowMs = Date.now();

  const activeAnnouncements = (published.announcements || []).filter((item) => {
    if (!item?.enabled) return false;
    if (item.startsAt && new Date(item.startsAt).getTime() > nowMs) return false;
    if (item.endsAt && new Date(item.endsAt).getTime() < nowMs) return false;
    return true;
  });

  return {
    homepage: published.homepage || cloneDefaultSnapshot().homepage,
    faqs: Array.isArray(published.faqs) ? published.faqs : cloneDefaultSnapshot().faqs,
    seo: Array.isArray(published.seo) ? published.seo : cloneDefaultSnapshot().seo,
    announcements: activeAnnouncements,
    contact: published.contact || cloneDefaultSnapshot().contact,
    version: doc?.version ?? 1,
    publishedAt: doc?.publishedAt || null,
  };
}

/** Admin endpoint: returns both draft and published CMS snapshots plus storage provider info. */
export async function getAdminCmsContent() {
  const doc = await ensureSiteContentInitialized();
  return {
    draft: doc?.draft || cloneDefaultSnapshot(),
    published: doc?.published || cloneDefaultSnapshot(),
    storage: {
      provider: isCloudinaryConfigured() ? "cloudinary" : "local",
    },
    meta: {
      version: doc?.version ?? 1,
      hasUnpublishedChanges: Boolean(doc?.hasUnpublishedChanges),
      publishedAt: doc?.publishedAt || null,
      updatedAt: doc?.updatedAt || null,
    },
  };
}

/** Admin endpoint: validates and saves partial/full CMS sections into draft without modifying live site. */
export async function updateAdminCmsDraft({ actor, section, payload, req }) {
  await ensureSiteContentInitialized();

  const doc = await SiteContent.findOne({ key: "global" });
  if (!doc) throw ApiError.internal("Failed to initialize site content store");

  const nextDraft = doc.draft?.toObject ? doc.draft.toObject() : { ...doc.draft };

  if (section === "all") {
    if (payload.homepage) nextDraft.homepage = payload.homepage;
    if (payload.faqs) nextDraft.faqs = payload.faqs;
    if (payload.seo) nextDraft.seo = payload.seo;
    if (payload.announcements) nextDraft.announcements = payload.announcements;
    if (payload.contact) nextDraft.contact = payload.contact;
  } else {
    nextDraft[section] = payload;
  }

  doc.draft = nextDraft;
  doc.hasUnpublishedChanges = true;
  doc.updatedBy = actor._id;
  await doc.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.content.draft_saved",
    targetType: "site_content",
    targetId: doc._id,
    summary: `Saved draft updates for CMS section "${section}"`,
    metadata: { section, version: doc.version },
  });

  return getAdminCmsContent();
}

/** Admin endpoint: promotes validated draft snapshot to published live content. */
export async function publishAdminCmsDraft({ actor, req }) {
  await ensureSiteContentInitialized();

  const doc = await SiteContent.findOne({ key: "global" });
  if (!doc) throw ApiError.internal("Site content store not found");

  doc.published = JSON.parse(JSON.stringify(doc.draft));
  doc.hasUnpublishedChanges = false;
  doc.version = (doc.version ?? 1) + 1;
  doc.publishedAt = new Date();
  doc.publishedBy = actor._id;
  doc.updatedBy = actor._id;
  await doc.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.content.published",
    targetType: "site_content",
    targetId: doc._id,
    summary: `Published Website CMS changes (v${doc.version})`,
    metadata: { version: doc.version },
  });

  return getAdminCmsContent();
}

/** Admin endpoint: discards unpublished draft edits and reverts draft to live published snapshot. */
export async function discardAdminCmsDraft({ actor, req }) {
  await ensureSiteContentInitialized();

  const doc = await SiteContent.findOne({ key: "global" });
  if (!doc) throw ApiError.internal("Site content store not found");

  doc.draft = JSON.parse(JSON.stringify(doc.published));
  doc.hasUnpublishedChanges = false;
  doc.updatedBy = actor._id;
  await doc.save();

  await recordAuditLog({
    req,
    actor: actor._id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "admin.content.draft_discarded",
    targetType: "site_content",
    targetId: doc._id,
    summary: "Reverted unpublished CMS draft back to live published snapshot",
  });

  return getAdminCmsContent();
}

/** Uploads validated CMS/blog/OG image via Cloudinary (if configured) or local /uploads/cms storage. */
export async function processCmsImageUpload({ file, folder = "cms" }) {
  if (!file) throw ApiError.badRequest("No image file uploaded");
  await validateMagicBytes(file, AVATAR_MIME, "Only JPEG, PNG, or WebP images up to 5MB are allowed");

  if (isCloudinaryConfigured()) {
    try {
      const uploaded = await uploadCmsAssetToCloudinary(file.path, folder);
      fs.unlink(file.path, () => {});
      return { url: uploaded.url, storage: "cloudinary" };
    } catch (err) {
      fs.unlink(file.path, () => {});
      throw ApiError.internal(`Cloudinary upload failed: ${err.message}`);
    }
  }

  const filename = path.basename(file.path);
  return {
    url: `/uploads/cms/${filename}`,
    storage: "local",
  };
}
