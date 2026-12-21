import { type ComponentType } from "react";
import type { PortfolioTemplateProps } from "@/components/portfolios/templates/MinimalTemplate";
import type { PortfolioTemplateId } from "@/types/portfolio";
import { lazyWithRetry } from "@/utils/lazyWithRetry";

export const SpotlightTemplate = lazyWithRetry(() =>
  import("@/components/portfolios/templates/SpotlightTemplate").then((m) => ({
    default: m.SpotlightTemplate,
  })),
);
export const PosterTemplate = lazyWithRetry(() =>
  import("@/components/portfolios/templates/PosterTemplate").then((m) => ({
    default: m.PosterTemplate,
  })),
);
export const DevPortTemplate = lazyWithRetry(() =>
  import("@/components/portfolios/templates/DevPortTemplate").then((m) => ({
    default: m.DevPortTemplate,
  })),
);
export const ModernCreativeTemplate = lazyWithRetry(() =>
  import("@/components/portfolios/templates/ModernCreativeTemplate").then((m) => ({
    default: m.ModernCreativeTemplate,
  })),
);
export const DeveloperTemplate = lazyWithRetry(() =>
  import("@/components/portfolios/templates/DeveloperTemplate").then((m) => ({
    default: m.DeveloperTemplate,
  })),
);
export const MinimalTemplate = lazyWithRetry(() =>
  import("@/components/portfolios/templates/MinimalTemplate").then((m) => ({
    default: m.MinimalTemplate,
  })),
);
export const EditorialTemplate = lazyWithRetry(() =>
  import("@/components/portfolios/templates/EditorialTemplate").then((m) => ({
    default: m.EditorialTemplate,
  })),
);
export const DoodleTemplate = lazyWithRetry(() =>
  import("@/components/portfolios/templates/DoodleTemplate").then((m) => ({
    default: m.DoodleTemplate,
  })),
);

export type TemplateCategory = "all" | "creative" | "technical" | "minimal";

export interface TemplateDefinition {
  id: PortfolioTemplateId;
  name: string;
  description: string;
  idealFor: string;
  category: "creative" | "technical" | "minimal";
  features?: string[];
  badge?: string;
  author?: string;
  license?: string;
  previewImage?: string;
  previewVideo?: string;
}

export const TEMPLATE_REGISTRY: Record<PortfolioTemplateId, ComponentType<PortfolioTemplateProps>> = {
  spotlight: SpotlightTemplate as ComponentType<PortfolioTemplateProps>,
  poster: PosterTemplate as ComponentType<PortfolioTemplateProps>,
  devport: DevPortTemplate as ComponentType<PortfolioTemplateProps>,
  creative: ModernCreativeTemplate as ComponentType<PortfolioTemplateProps>,
  modern: ModernCreativeTemplate as ComponentType<PortfolioTemplateProps>,
  developer: DeveloperTemplate as ComponentType<PortfolioTemplateProps>,
  minimal: MinimalTemplate as ComponentType<PortfolioTemplateProps>,
  executive: MinimalTemplate as ComponentType<PortfolioTemplateProps>,
  editorial: EditorialTemplate as ComponentType<PortfolioTemplateProps>,
  doodle: DoodleTemplate as ComponentType<PortfolioTemplateProps>,
};

export const TEMPLATE_METADATA: TemplateDefinition[] = [
  {
    id: "spotlight",
    name: "Spotlight",
    description: "Obsidian & crimson aesthetic with avatar halo, dynamic typewriter, connected expertise tree, and featured project spotlight.",
    idealFor: "Frontend Engineers, Full-Stack Devs, Founders, Creative Tech Leads",
    category: "creative",
    features: ["Obsidian & Crimson", "Hanging Portrait Halo", "Dual CTA Buttons", "Connected Expertise Tree"],
    badge: "Spotlight ★",
    author: "GitSkins Native",
    license: "MIT",
  },
  {
    id: "poster",
    name: "Poster Brutalist",
    description: "High-contrast brutalist monochrome typography, giant watermark, infinite marquee ticker, and staggered cards.",
    idealFor: "Architects, Visual Artists, Creative Engineers, UI Designers",
    category: "creative",
    features: ["Brutalist Monochrome", "Dynamic Viewport Sizing (vw)", "Infinite Marquee", "Staggered Floating Cards"],
    badge: "Brutalist ★",
    author: "GitSkins Native",
    license: "MIT",
  },
  {
    id: "devport",
    name: "DevPort",
    description: "Cosmic dark aesthetics, orbital avatar, glowing typography, smooth scroll, and tech badges.",
    idealFor: "Full-Stack Developers, Tech Enthusiasts, Creative Engineers, UI/UX Devs",
    category: "technical",
    features: ["Cosmic Dark Theme", "Orbital Avatar Ring", "Tech Badge Grid", "Floating Experience Card"],
    badge: "Featured ★",
  },
  {
    id: "creative",
    name: "Modern 3D",
    description: "Midnight indigo theme, 3D avatar spotlight, electric purple gradient, and floating experience card.",
    idealFor: "Data Analysts, Product Designers, Modern Engineers, Creatives",
    category: "creative",
    features: ["Midnight Indigo", "3D Avatar Spotlight", "Electric Purple Gradient", "Glassmorphic Cards"],
    badge: "Popular ★",
  },
  {
    id: "developer",
    name: "Developer",
    description: "Terminal aesthetics, interactive project cards, and tech stack badges.",
    idealFor: "Software Engineers, Cloud Architects, Full Stack Developers",
    category: "technical",
    features: ["CLI Terminal Header", "Code Syntax Blocks", "Monospace Accents", "Blinking Cursor"],
    badge: "Engineering",
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Clean typography, quiet elegance, and refined whitespace.",
    idealFor: "Executives, Designers, Product Managers, Writers",
    category: "minimal",
    features: ["Minimalist Executive", "Refined Whitespace", "Single-Column Reading", "Zero Distraction"],
    badge: "Minimal",
  },
  {
    id: "editorial",
    name: "Crimson Editorial",
    description: "High-fashion presentation deck with signature crimson & linen aesthetic, cursive script accents, cutout portrait arches, and slide showcases.",
    idealFor: "Creative Directors, Designers, Tech Leads, Strategists, Visual Thinkers",
    category: "creative",
    features: ["Magazine Deck Spreads", "Handwritten Cursive Accents", "Cutout Geometric Arch", "Polaroid Showcase", "Client Quotes Grid"],
    badge: "Editorial ★",
    author: "GitSkins Native",
    license: "MIT",
  },
  {
    id: "doodle",
    name: "Doodle Scrapbook",
    description: "Handmade notebook atelier with ballpoint ink doodles, warm parchment & matte slate contrast, phone mockups, and organic annotations.",
    idealFor: "UI/UX Designers, Product Designers, Illustrators, Creative Developers, Visual Thinkers",
    category: "creative",
    features: [
      "Ballpoint Ink Scribbles & Doodles",
      "Alternating Slate & Parchment Deck",
      "Interactive Device Mockups & App Flows",
      "QR Code CV Scanner",
      "Behind-the-Scenes Fun Facts",
    ],
    badge: "Doodle ★",
    author: "GitSkins Native",
    license: "MIT",
  },
];

export const DEFAULT_TEMPLATE: PortfolioTemplateId = "spotlight";

export const VALID_TEMPLATE_IDS = [
  "spotlight",
  "poster",
  "devport",
  "creative",
  "modern",
  "developer",
  "minimal",
  "executive",
  "editorial",
  "doodle",
] as const;

/**
 * Resolves a template component by ID.
 * Strictly uses the compile-time allowlist.
 * If unknown or missing, securely defaults to `SpotlightTemplate`.
 */
export function getPortfolioTemplate(templateId?: string | null): ComponentType<PortfolioTemplateProps> {
  if (!templateId) return SpotlightTemplate as ComponentType<PortfolioTemplateProps>;
  const normalized = templateId.toLowerCase().trim() as PortfolioTemplateId;

  if (
    Object.prototype.hasOwnProperty.call(TEMPLATE_REGISTRY, normalized) &&
    TEMPLATE_REGISTRY[normalized]
  ) {
    return TEMPLATE_REGISTRY[normalized];
  }

  // Secure default fallback
  return SpotlightTemplate as ComponentType<PortfolioTemplateProps>;
}
