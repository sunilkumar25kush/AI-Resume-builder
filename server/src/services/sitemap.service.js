import { env } from "../config/env.js";
import { isDbConnected } from "../config/db.js";
import { BlogPost } from "../models/BlogPost.js";
import { SiteContent } from "../models/SiteContent.js";
import { PORTFOLIO_TEMPLATES } from "../validations/portfolio.validation.js";
import { SEED_BLOG_POSTS, ensureSeededEditorialPosts } from "./blog.service.js";

export const CANONICAL_PRODUCTION_ORIGIN = (
  env.CLIENT_URL && !env.CLIENT_URL.includes("localhost") && !env.CLIENT_URL.includes("127.0.0.1")
    ? env.CLIENT_URL
    : "https://ai-resume-builder-client-three.vercel.app"
).replace(/\/+$/, "");

export const SITEMAP_CHUNK_LIMIT = 50000;

/** Canonical 10 published resume templates (excludes legacy redirect aliases). */
export const PUBLIC_RESUME_TEMPLATE_SLUGS = Object.freeze([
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

/** Alias IDs mapped onto canonical templates (excluded from sitemap to avoid duplicate URLs). */
const PORTFOLIO_TEMPLATE_ALIASES = new Set(["modern", "executive"]);

export const PUBLIC_PORTFOLIO_TEMPLATE_SLUGS = Object.freeze(
  PORTFOLIO_TEMPLATES.filter((id) => !PORTFOLIO_TEMPLATE_ALIASES.has(id)),
);

const STATIC_PUBLIC_ROUTES = Object.freeze([
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/ai-resume-builder", changefreq: "weekly", priority: "0.9" },
  { path: "/ats-resume-checker", changefreq: "weekly", priority: "0.9" },
  { path: "/ai-resume-optimizer", changefreq: "weekly", priority: "0.9" },
  { path: "/resume-templates", changefreq: "weekly", priority: "0.9" },
  { path: "/portfolio-builder", changefreq: "weekly", priority: "0.9" },
  { path: "/portfolio-templates", changefreq: "weekly", priority: "0.9" },
  { path: "/github-readme-generator", changefreq: "weekly", priority: "0.9" },
  { path: "/pricing", changefreq: "monthly", priority: "0.8" },
  { path: "/blog", changefreq: "weekly", priority: "0.8" },
  { path: "/faq", changefreq: "monthly", priority: "0.7" },
  { path: "/about", changefreq: "monthly", priority: "0.6" },
  { path: "/contact", changefreq: "monthly", priority: "0.6" },
  { path: "/privacy-policy", changefreq: "yearly", priority: "0.4" },
  { path: "/terms-and-conditions", changefreq: "yearly", priority: "0.4" },
]);

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toIsoDateOnly(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

/**
 * Fetches published blog slugs & timestamps safely.
 * Falls back cleanly to curated published seed posts if DB is offline or errored.
 */
async function fetchPublishedBlogEntries() {
  if (isDbConnected()) {
    try {
      await ensureSeededEditorialPosts();
      const now = new Date();
      const rows = await BlogPost.find({
        status: "published",
        $or: [{ publishedAt: null }, { publishedAt: { $lte: now } }],
      })
        .sort({ publishedAt: -1 })
        .select("slug updatedAt publishedAt")
        .lean();
      if (Array.isArray(rows)) {
        return rows;
      }
    } catch {
      // Graceful fallback to static published editorial entries below
    }
  }
  return SEED_BLOG_POSTS.filter((p) => p.status === "published").map((p) => ({
    slug: p.slug,
    publishedAt: p.publishedAt,
    updatedAt: p.publishedAt,
  }));
}

async function fetchNoindexSeoPaths() {
  if (!isDbConnected()) return new Set();
  try {
    const doc = await SiteContent.findOne({ key: "global" }).select("published.seo").lean();
    const list = doc?.published?.seo || [];
    return new Set(
      list
        .filter((entry) => String(entry?.robots || "").includes("noindex") && entry?.path)
        .map((entry) => (entry.path === "/" ? "/" : `/${String(entry.path).replace(/^\/+|\/+$/g, "")}`)),
    );
  } catch {
    return new Set();
  }
}

/**
 * Collects deduplicated canonical public sitemap entries with genuine timestamps.
 */
export async function getCanonicalSitemapEntries(origin = CANONICAL_PRODUCTION_ORIGIN) {
  const cleanOrigin = (origin || CANONICAL_PRODUCTION_ORIGIN).replace(/\/+$/, "");
  const [publishedPosts, noindexPaths] = await Promise.all([
    fetchPublishedBlogEntries(),
    fetchNoindexSeoPaths(),
  ]);

  const deduped = new Map();

  const addEntry = (path, { changefreq, priority, lastmod } = {}) => {
    const normalizedPath = path === "/" ? "/" : `/${String(path).replace(/^\/+|\/+$/g, "")}`;
    if (noindexPaths.has(normalizedPath)) return;
    const loc = `${cleanOrigin}${normalizedPath}`;
    if (!deduped.has(loc)) {
      deduped.set(loc, { loc, changefreq, priority, lastmod: lastmod || null });
    }
  };

  for (const r of STATIC_PUBLIC_ROUTES) {
    addEntry(r.path, { changefreq: r.changefreq, priority: r.priority });
  }

  for (const slug of PUBLIC_RESUME_TEMPLATE_SLUGS) {
    addEntry(`/resume-templates/${slug}`, { priority: "0.8" });
  }

  for (const slug of PUBLIC_PORTFOLIO_TEMPLATE_SLUGS) {
    addEntry(`/portfolio-templates/${slug}`, { priority: "0.8" });
  }

  for (const post of publishedPosts) {
    if (!post?.slug) continue;
    const lastmod = toIsoDateOnly(post.updatedAt || post.publishedAt);
    addEntry(`/blog/${String(post.slug).toLowerCase().trim()}`, {
      priority: "0.7",
      lastmod,
    });
  }

  return Array.from(deduped.values());
}

export function renderUrlSetXml(entries) {
  const urlTags = entries.map((entry) => {
    const parts = [`    <loc>${escapeXml(entry.loc)}</loc>`];
    if (entry.lastmod) parts.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    if (entry.changefreq) parts.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
    if (entry.priority) parts.push(`    <priority>${escapeXml(entry.priority)}</priority>`);
    return `  <url>\n${parts.join("\n")}\n  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlTags.join("\n")}\n</urlset>\n`;
}

export function renderSitemapIndexXml(partUrls) {
  const tags = partUrls.map(
    (item) =>
      `  <sitemap>\n    <loc>${escapeXml(item.loc)}</loc>${item.lastmod ? `\n    <lastmod>${escapeXml(item.lastmod)}</lastmod>` : ""}\n  </sitemap>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${tags.join("\n")}\n</sitemapindex>\n`;
}

/**
 * Generates XML sitemap (automatically splitting into `<sitemapindex>` chunks
 * whenever URL count exceeds `chunkLimit`, or when a specific 1-based `part` is requested).
 */
export async function generateDynamicSitemap({
  origin = CANONICAL_PRODUCTION_ORIGIN,
  part = null,
  chunkLimit = SITEMAP_CHUNK_LIMIT,
} = {}) {
  const cleanOrigin = (origin || CANONICAL_PRODUCTION_ORIGIN).replace(/\/+$/, "");
  const entries = await getCanonicalSitemapEntries(cleanOrigin);
  const safeLimit = Math.max(1, Number(chunkLimit) || SITEMAP_CHUNK_LIMIT);

  if (part !== null && part !== undefined) {
    const pageNum = Math.max(1, Number(part) || 1);
    const start = (pageNum - 1) * safeLimit;
    const slice = entries.slice(start, start + safeLimit);
    return {
      type: "urlset",
      totalUrls: entries.length,
      totalParts: Math.max(1, Math.ceil(entries.length / safeLimit)),
      xml: renderUrlSetXml(slice),
      empty: slice.length === 0,
    };
  }

  if (entries.length > safeLimit) {
    const totalParts = Math.ceil(entries.length / safeLimit);
    const partUrls = Array.from({ length: totalParts }, (_, idx) => {
      const slice = entries.slice(idx * safeLimit, (idx + 1) * safeLimit);
      const latest = slice
        .map((e) => e.lastmod)
        .filter(Boolean)
        .sort()
        .pop();
      return {
        loc: `${cleanOrigin}/sitemap-${idx + 1}.xml`,
        lastmod: latest || null,
      };
    });

    return {
      type: "sitemapindex",
      totalUrls: entries.length,
      totalParts,
      xml: renderSitemapIndexXml(partUrls),
      empty: false,
    };
  }

  return {
    type: "urlset",
    totalUrls: entries.length,
    totalParts: 1,
    xml: renderUrlSetXml(entries),
    empty: false,
  };
}

/** Builds clean robots.txt aligned with private, admin, API, and asset rules. */
export function buildRobotsTxt(origin = CANONICAL_PRODUCTION_ORIGIN) {
  const cleanOrigin = (origin || CANONICAL_PRODUCTION_ORIGIN).replace(/\/+$/, "");
  return [
    "User-agent: *",
    "Allow: /",
    "Allow: /assets/",
    "Allow: /blog/",
    "Allow: /github-readme-generator",
    "Allow: /p/",
    "Allow: /portfolio-templates/",
    "Allow: /resume-templates/",
    "Disallow: /api/",
    "Disallow: /admin",
    "Disallow: /dashboard",
    "Disallow: /resumes",
    "Disallow: /portfolios",
    "Disallow: /github-readme$",
    "Disallow: /github-readme/",
    "Disallow: /portfolio-templates/*/preview",
    "Disallow: /wizard",
    "Disallow: /build",
    "Disallow: /ats-check",
    "Disallow: /intelligence",
    "Disallow: /optimize",
    "Disallow: /jds",
    "Disallow: /plans",
    "Disallow: /usage",
    "Disallow: /settings",
    "Disallow: /profile",
    "Disallow: /notifications",
    "Disallow: /support",
    "Disallow: /login",
    "Disallow: /register",
    "Disallow: /forgot-password",
    "Disallow: /reset-password",
    "Disallow: /print/",
    "Disallow: /landing",
    "",
    "# Agentic Crawlers",
    "User-agent: GPTBot",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /admin",
    "",
    "User-agent: ChatGPT-User",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /admin",
    "",
    "User-agent: Claude-Web",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /admin",
    "",
    "User-agent: Google-Extended",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /admin",
    "",
    "User-agent: PerplexityBot",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /admin",
    "",
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
    "",
  ].join("\n");
}
