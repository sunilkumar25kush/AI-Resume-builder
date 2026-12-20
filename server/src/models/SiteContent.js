import mongoose from "mongoose";

const homepageFeatureSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 80 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 360 },
    to: { type: String, required: true, trim: true, maxlength: 200 },
    cta: { type: String, required: true, trim: true, maxlength: 80 },
  },
  { _id: false },
);

const homepageStatSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 80 },
    value: { type: String, required: true, trim: true, maxlength: 60 },
    label: { type: String, required: true, trim: true, maxlength: 120 },
    caption: { type: String, default: "", trim: true, maxlength: 240 },
  },
  { _id: false },
);

const testimonialSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 80 },
    quote: { type: String, required: true, trim: true, maxlength: 600 },
    author: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, default: "", trim: true, maxlength: 120 },
    company: { type: String, default: "", trim: true, maxlength: 100 },
    avatarUrl: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { _id: false },
);

const faqItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, default: "general", trim: true, maxlength: 80 },
    question: { type: String, required: true, trim: true, maxlength: 260 },
    answer: { type: String, required: true, trim: true, maxlength: 1800 },
    showOnLanding: { type: Boolean, default: false },
  },
  { _id: false },
);

const seoEntrySchema = new mongoose.Schema(
  {
    path: { type: String, required: true, trim: true, maxlength: 180 },
    pageName: { type: String, default: "", trim: true, maxlength: 120 },
    title: { type: String, default: "", trim: true, maxlength: 180 },
    description: { type: String, default: "", trim: true, maxlength: 360 },
    canonicalUrl: { type: String, default: "", trim: true, maxlength: 300 },
    ogImage: { type: String, default: "", trim: true, maxlength: 1000 },
    robots: {
      type: String,
      enum: ["index, follow", "noindex, follow", "index, nofollow", "noindex, nofollow"],
      default: "index, follow",
    },
    schemaEnabled: { type: Boolean, default: true },
    customJsonLd: { type: String, default: "", trim: true, maxlength: 8000 },
  },
  { _id: false },
);

const announcementSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 80 },
    message: { type: String, required: true, trim: true, maxlength: 280 },
    ctaLabel: { type: String, default: "", trim: true, maxlength: 60 },
    ctaUrl: { type: String, default: "", trim: true, maxlength: 300 },
    variant: {
      type: String,
      enum: ["info", "success", "warning"],
      default: "info",
    },
    enabled: { type: Boolean, default: true },
    dismissible: { type: Boolean, default: true },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
  },
  { _id: false },
);

const socialLinkSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 80 },
    platform: { type: String, required: true, trim: true, maxlength: 60 },
    label: { type: String, default: "", trim: true, maxlength: 80 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false },
);

const cmsSnapshotSchema = new mongoose.Schema(
  {
    homepage: {
      heroBadge: { type: String, default: "Applicant Tracking System and Developer Portfolio Suite", maxlength: 140 },
      heroTitle: {
        type: String,
        default: "Build an interview-winning resume and live portfolio in minutes",
        maxlength: 200,
      },
      heroDescription: {
        type: String,
        default:
          "Optimize your qualifications against target job descriptions with instant keyword analysis, then publish an interactive developer portfolio website with one click.",
        maxlength: 500,
      },
      primaryCtaText: { type: String, default: "Create Resume Free", maxlength: 60 },
      primaryCtaLink: { type: String, default: "/login", maxlength: 200 },
      secondaryCtaText: { type: String, default: "Explore Portfolios", maxlength: 60 },
      secondaryCtaLink: { type: String, default: "/portfolio-templates", maxlength: 200 },
      proofSignals: {
        type: [String],
        default: ["Zero credit card required", "Instant PDF and Word export", "Deterministic ATS validation"],
      },
      featuresHeading: {
        type: String,
        default: "Every tool engineered to take you from draft to interview",
        maxlength: 180,
      },
      featuresSubheading: {
        type: String,
        default:
          "One structured career profile powers your ATS resume, skill gap analysis, live portfolio site, and GitHub profile README.",
        maxlength: 400,
      },
      features: { type: [homepageFeatureSchema], default: [] },
      stats: { type: [homepageStatSchema], default: [] },
      testimonials: { type: [testimonialSchema], default: [] },
    },
    faqs: { type: [faqItemSchema], default: [] },
    seo: { type: [seoEntrySchema], default: [] },
    announcements: { type: [announcementSchema], default: [] },
    contact: {
      companyName: { type: String, default: "ResumeBuddy", maxlength: 100 },
      tagline: {
        type: String,
        default:
          "Deterministic ATS resume optimization, developer portfolio generator, and GitHub profile README studio built for engineers and technical talent.",
        maxlength: 400,
      },
      supportEmail: { type: String, default: "support@resumebuddy.app", maxlength: 160 },
      location: { type: String, default: "Remote / Web Platform", maxlength: 160 },
      responseTime: { type: String, default: "Replies within 1–2 business days", maxlength: 120 },
      socialLinks: { type: [socialLinkSchema], default: [] },
    },
  },
  { _id: false },
);

const siteContentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "global" },
    version: { type: Number, default: 1, min: 1 },
    draft: { type: cmsSnapshotSchema, required: true },
    published: { type: cmsSnapshotSchema, required: true },
    hasUnpublishedChanges: { type: Boolean, default: false },
    publishedAt: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export const SiteContent = mongoose.model("SiteContent", siteContentSchema);
