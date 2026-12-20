import { useEffect } from "react";

import { usePublicContentStore } from "@/stores/publicContent";

const SITE_NAME = "ResumeBuddy";
const DEFAULT_ORIGIN = "https://ai-resume-builder-client-three.vercel.app";
const DEFAULT_OG_IMAGE = "/blog/ats-parsing-guide.svg";

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

export interface PageSeoProps {
  title: string;
  description: string;
  path?: string;
  type?: "website" | "article";
  image?: string;
  publishedTime?: string;
  modifiedTime?: string;
  noindex?: boolean;
  breadcrumbs?: BreadcrumbEntry[];
  schema?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMeta(selector: string, attrName: "name" | "property", attrValue: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/**
 * Reusable SEO metadata manager for React 19 + Vite SPA routes.
 * Syncs title, description, canonical URL, robots directive, Open Graph,
 * Twitter Card metadata, and optional JSON-LD structured data.
 */
export function PageSeo({
  title,
  description,
  path = "/",
  type = "website",
  image,
  publishedTime,
  modifiedTime,
  noindex = false,
  breadcrumbs,
  schema,
}: PageSeoProps) {
  const seoOverrides = usePublicContentStore((s) => s.content?.seo);
  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : DEFAULT_ORIGIN;
  const rawPath = path.startsWith("/") ? path : `/${path}`;
  const normalizedPath = rawPath.length > 1 ? rawPath.replace(/\/+$/, "") : rawPath;
  const override = !noindex ? seoOverrides?.find((item) => item.path === normalizedPath) : undefined;

  const effectiveTitle = override?.title?.trim() || title;
  const effectiveDescription = override?.description?.trim() || description;
  const effectiveCanonical = override?.canonicalUrl?.trim()
    ? override.canonicalUrl.startsWith("http")
      ? override.canonicalUrl
      : `${origin}${override.canonicalUrl.startsWith("/") ? override.canonicalUrl : `/${override.canonicalUrl}`}`
    : `${origin}${normalizedPath === "/" ? "" : normalizedPath}`;
  const rawImg = override?.ogImage?.trim() || image;
  const resolvedImage = rawImg
    ? rawImg.startsWith("http")
      ? rawImg
      : `${origin}${rawImg.startsWith("/") ? rawImg : `/${rawImg}`}`
    : `${origin}${DEFAULT_OG_IMAGE}`;
  const robotsValue = noindex ? "noindex, nofollow" : override?.robots || "index, follow";

  const combinedSchemas: Record<string, unknown>[] = [];
  if (!override || override.schemaEnabled !== false) {
    if (schema) {
      if (Array.isArray(schema)) combinedSchemas.push(...schema);
      else combinedSchemas.push(schema);
    }
    if (override?.customJsonLd?.trim()) {
      try {
        const parsedCustom = JSON.parse(override.customJsonLd);
        if (Array.isArray(parsedCustom)) combinedSchemas.push(...parsedCustom);
        else if (parsedCustom && typeof parsedCustom === "object") combinedSchemas.push(parsedCustom);
      } catch {
        // Ignore malformed optional override JSON-LD defensively
      }
    }
  }
  if (breadcrumbs && breadcrumbs.length > 0 && (!override || override.schemaEnabled !== false)) {
    combinedSchemas.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((b, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: b.name,
        item: `${origin}${b.path === "/" ? "/" : b.path.startsWith("/") ? b.path : `/${b.path}`}`,
      })),
    });
  }
  const schemaPayload =
    combinedSchemas.length === 1
      ? combinedSchemas[0]
      : combinedSchemas.length > 1
        ? combinedSchemas
        : null;
  const schemaJson = schemaPayload ? JSON.stringify(schemaPayload).replace(/</g, "\\u003c") : "";

  useEffect(() => {
    const prevTitle = document.title;
    document.title = effectiveTitle;

    upsertMeta('meta[name="description"]', "name", "description", effectiveDescription);
    upsertMeta('meta[name="robots"]', "name", "robots", robotsValue);
    upsertMeta('meta[property="og:site_name"]', "property", "og:site_name", SITE_NAME);
    upsertMeta('meta[property="og:title"]', "property", "og:title", effectiveTitle);
    upsertMeta('meta[property="og:description"]', "property", "og:description", effectiveDescription);
    upsertMeta('meta[property="og:type"]', "property", "og:type", type);
    upsertMeta('meta[property="og:url"]', "property", "og:url", effectiveCanonical);
    upsertMeta('meta[property="og:image"]', "property", "og:image", resolvedImage);
    if (publishedTime) {
      upsertMeta('meta[property="article:published_time"]', "property", "article:published_time", publishedTime);
    }
    if (modifiedTime) {
      upsertMeta('meta[property="article:modified_time"]', "property", "article:modified_time", modifiedTime);
    }
    upsertMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", effectiveTitle);
    upsertMeta('meta[name="twitter:description"]', "name", "twitter:description", effectiveDescription);
    upsertMeta('meta[name="twitter:image"]', "name", "twitter:image", resolvedImage);

    let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement("link");
      canonicalEl.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute("href", effectiveCanonical);

    return () => {
      document.title = prevTitle;
    };
  }, [effectiveTitle, effectiveDescription, robotsValue, type, effectiveCanonical, resolvedImage, publishedTime, modifiedTime]);

  return (
    <>
      <title>{effectiveTitle}</title>
      <meta name="description" content={effectiveDescription} />
      <meta name="robots" content={robotsValue} />
      <link rel="canonical" href={effectiveCanonical} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={effectiveTitle} />
      <meta property="og:description" content={effectiveDescription} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={effectiveCanonical} />
      <meta property="og:image" content={resolvedImage} />
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}
      {modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={effectiveTitle} />
      <meta name="twitter:description" content={effectiveDescription} />
      <meta name="twitter:image" content={resolvedImage} />
      {schemaJson ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJson }} />
      ) : null}
    </>
  );
}
