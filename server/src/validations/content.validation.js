import { z } from "zod";

function isSafeLink(value) {
  const s = String(value || "").trim();
  if (!s) return true;
  if (s.startsWith("/")) return true;
  try {
    const parsed = new URL(s);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const safeLinkSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeLink, "Must be a valid http(s) URL or relative path starting with '/'");

const homepageFeatureSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(2, "Feature title is required").max(120),
  description: z.string().trim().min(4, "Feature description is required").max(360),
  to: safeLinkSchema,
  cta: z.string().trim().min(1).max(80),
});

const homepageStatSchema = z.object({
  id: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1, "Stat value is required").max(60),
  label: z.string().trim().min(2, "Stat label is required").max(120),
  caption: z.string().trim().max(240).optional().default(""),
});

const testimonialSchema = z.object({
  id: z.string().trim().min(1).max(80),
  quote: z.string().trim().min(5, "Quote must be at least 5 characters").max(600),
  author: z.string().trim().min(2, "Author name is required").max(100),
  role: z.string().trim().max(120).optional().default(""),
  company: z.string().trim().max(100).optional().default(""),
  avatarUrl: safeLinkSchema.optional().default(""),
});

export const cmsHomepageSchema = z.object({
  heroBadge: z.string().trim().max(140).optional().default(""),
  heroTitle: z.string().trim().min(4, "Hero title must be at least 4 characters").max(200),
  heroDescription: z.string().trim().min(10, "Hero description must be at least 10 characters").max(500),
  primaryCtaText: z.string().trim().min(1, "Primary CTA text is required").max(60),
  primaryCtaLink: safeLinkSchema,
  secondaryCtaText: z.string().trim().max(60).optional().default(""),
  secondaryCtaLink: safeLinkSchema.optional().default(""),
  proofSignals: z.array(z.string().trim().min(1).max(80)).max(6).optional().default([]),
  featuresHeading: z.string().trim().max(180).optional().default(""),
  featuresSubheading: z.string().trim().max(400).optional().default(""),
  features: z.array(homepageFeatureSchema).max(12).optional().default([]),
  stats: z.array(homepageStatSchema).max(8).optional().default([]),
  testimonials: z.array(testimonialSchema).max(12).optional().default([]),
});

export const cmsFaqItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  category: z.string().trim().min(1).max(80).default("General"),
  question: z.string().trim().min(5, "Question must be at least 5 characters").max(260),
  answer: z.string().trim().min(10, "Answer must be at least 10 characters").max(1800),
  showOnLanding: z.boolean().optional().default(false),
});

export const cmsFaqsArraySchema = z.array(cmsFaqItemSchema).max(100);

export const cmsSeoEntrySchema = z.object({
  path: z
    .string()
    .trim()
    .min(1)
    .max(180)
    .refine((v) => v.startsWith("/"), "Route path must start with '/'"),
  pageName: z.string().trim().max(120).optional().default(""),
  title: z.string().trim().max(180).optional().default(""),
  description: z.string().trim().max(360).optional().default(""),
  canonicalUrl: safeLinkSchema.optional().default(""),
  ogImage: safeLinkSchema.optional().default(""),
  robots: z
    .enum(["index, follow", "noindex, follow", "index, nofollow", "noindex, nofollow"])
    .optional()
    .default("index, follow"),
  schemaEnabled: z.boolean().optional().default(true),
  customJsonLd: z
    .string()
    .trim()
    .max(8000)
    .refine((val) => {
      if (!val) return true;
      try {
        const parsed = JSON.parse(val);
        return typeof parsed === "object" && parsed !== null;
      } catch {
        return false;
      }
    }, "Custom structured data must be valid JSON")
    .optional()
    .default(""),
});

export const cmsSeoArraySchema = z.array(cmsSeoEntrySchema).max(80);

export const cmsAnnouncementSchema = z.object({
  id: z.string().trim().min(1).max(80),
  message: z.string().trim().min(3, "Announcement message must be at least 3 characters").max(280),
  ctaLabel: z.string().trim().max(60).optional().default(""),
  ctaUrl: safeLinkSchema.optional().default(""),
  variant: z.enum(["info", "success", "warning"]).optional().default("info"),
  enabled: z.boolean().optional().default(true),
  dismissible: z.boolean().optional().default(true),
  startsAt: z.string().datetime({ offset: true }).or(z.string().min(1)).nullable().optional().default(null),
  endsAt: z.string().datetime({ offset: true }).or(z.string().min(1)).nullable().optional().default(null),
});

export const cmsAnnouncementsArraySchema = z.array(cmsAnnouncementSchema).max(30);

export const cmsContactSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required").max(100),
  tagline: z.string().trim().max(400).optional().default(""),
  supportEmail: z.string().trim().email("Valid support email is required").max(160),
  location: z.string().trim().max(160).optional().default(""),
  responseTime: z.string().trim().max(120).optional().default(""),
  socialLinks: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        platform: z.string().trim().min(1).max(60),
        label: z.string().trim().max(80).optional().default(""),
        url: z.string().trim().url("Social link must be a valid URL").max(500),
      }),
    )
    .max(15)
    .optional()
    .default([]),
});

export const updateCmsDraftSchema = z.discriminatedUnion("section", [
  z.object({ section: z.literal("homepage"), payload: cmsHomepageSchema }),
  z.object({ section: z.literal("faqs"), payload: cmsFaqsArraySchema }),
  z.object({ section: z.literal("seo"), payload: cmsSeoArraySchema }),
  z.object({ section: z.literal("announcements"), payload: cmsAnnouncementsArraySchema }),
  z.object({ section: z.literal("contact"), payload: cmsContactSchema }),
  z.object({
    section: z.literal("all"),
    payload: z.object({
      homepage: cmsHomepageSchema.optional(),
      faqs: cmsFaqsArraySchema.optional(),
      seo: cmsSeoArraySchema.optional(),
      announcements: cmsAnnouncementsArraySchema.optional(),
      contact: cmsContactSchema.optional(),
    }),
  }),
]);
