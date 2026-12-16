import { useEffect } from "react";

const SITE_NAME = "ResumeBuddy";
const DEFAULT_ORIGIN = "https://ai-resume-builder-client-three.vercel.app";

export interface PageSeoProps {
  title: string;
  description: string;
  path?: string;
  type?: "website" | "article";
  noindex?: boolean;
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
  noindex = false,
  schema,
}: PageSeoProps) {
  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : DEFAULT_ORIGIN;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = `${origin}${normalizedPath === "/" ? "" : normalizedPath}`;
  const robotsValue = noindex ? "noindex, nofollow" : "index, follow";
  const schemaJson = schema ? JSON.stringify(schema).replace(/</g, "\\u003c") : "";

  useEffect(() => {
    const prevTitle = document.title;
    document.title = title;

    upsertMeta('meta[name="description"]', "name", "description", description);
    upsertMeta('meta[name="robots"]', "name", "robots", robotsValue);
    upsertMeta('meta[property="og:site_name"]', "property", "og:site_name", SITE_NAME);
    upsertMeta('meta[property="og:title"]', "property", "og:title", title);
    upsertMeta('meta[property="og:description"]', "property", "og:description", description);
    upsertMeta('meta[property="og:type"]', "property", "og:type", type);
    upsertMeta('meta[property="og:url"]', "property", "og:url", canonicalUrl);
    upsertMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", title);
    upsertMeta('meta[name="twitter:description"]', "name", "twitter:description", description);

    let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement("link");
      canonicalEl.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute("href", canonicalUrl);

    return () => {
      document.title = prevTitle;
    };
  }, [title, description, robotsValue, type, canonicalUrl]);

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={robotsValue} />
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {schemaJson ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJson }} />
      ) : null}
    </>
  );
}
