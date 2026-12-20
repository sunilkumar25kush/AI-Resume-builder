import { z } from "zod";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const safeImageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Featured image must be a relative asset path or http(s) URL",
  );

const safeInternalOrHttpPath = z
  .string()
  .trim()
  .max(200)
  .refine(
    (val) => val.startsWith("/") || val.startsWith("https://"),
    "CTA path must start with '/' or 'https://'",
  );

const sectionSchema = z.object({
  id: z.string().trim().min(1).max(120).optional(),
  heading: z.string().trim().min(2, "Section heading is required").max(180),
  level: z.union([z.literal(2), z.literal(3)]).optional().default(2),
  paragraphs: z
    .array(z.string().trim().min(1, "Paragraph cannot be empty").max(4000))
    .min(1, "Each section must include at least one paragraph")
    .max(20),
});

export const createBlogPostSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Slug must be at least 3 characters")
    .max(140)
    .regex(SLUG_REGEX, "Slug must contain lowercase letters, numbers, and hyphens only"),
  title: z.string().trim().min(5, "Title is too short").max(180),
  description: z.string().trim().min(20, "Introduction/excerpt must be at least 20 characters").max(500),
  seoTitle: z.string().trim().max(180).optional().default(""),
  metaDescription: z.string().trim().max(320).optional().default(""),
  featuredImage: safeImageUrl.optional().default(""),
  featuredImageAlt: z.string().trim().max(200).optional().default(""),
  category: z.string().trim().min(2, "Category is required").max(80),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  author: z.string().trim().min(2).max(100).optional().default("ResumeBuddy Editorial"),
  authorRole: z.string().trim().max(120).optional().default("Engineering Career Research Team"),
  status: z.enum(["draft", "published"]).optional().default("draft"),
  featured: z.boolean().optional().default(false),
  readingTime: z.string().trim().max(40).optional().default("5 min read"),
  sections: z.array(sectionSchema).min(1, "Include at least one article section").max(30),
  relatedCta: z
    .object({
      label: z.string().trim().min(3).max(120),
      to: safeInternalOrHttpPath,
    })
    .optional(),
  publishedAt: z.string().trim().nullable().optional(),
});

export const updateBlogPostSchema = z.object({
  slug: createBlogPostSchema.shape.slug.optional(),
  title: createBlogPostSchema.shape.title.optional(),
  description: createBlogPostSchema.shape.description.optional(),
  seoTitle: z.string().trim().max(180).optional(),
  metaDescription: z.string().trim().max(320).optional(),
  featuredImage: safeImageUrl.optional(),
  featuredImageAlt: z.string().trim().max(200).optional(),
  category: createBlogPostSchema.shape.category.optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  author: z.string().trim().min(2).max(100).optional(),
  authorRole: z.string().trim().max(120).optional(),
  status: z.enum(["draft", "published"]).optional(),
  featured: z.boolean().optional(),
  readingTime: z.string().trim().max(40).optional(),
  sections: z.array(sectionSchema).min(1, "Include at least one article section").max(30).optional(),
  relatedCta: z
    .object({
      label: z.string().trim().min(3).max(120),
      to: safeInternalOrHttpPath,
    })
    .optional(),
  publishedAt: z.string().trim().nullable().optional(),
});

export const listBlogQuerySchema = z.object({
  category: z.string().trim().max(80).optional(),
  search: z.string().trim().max(120).optional(),
  featured: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).max(200).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});
