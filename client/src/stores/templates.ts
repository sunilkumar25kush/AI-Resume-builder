import { create } from "zustand";

import type { AdminTemplateRecord, TemplateDesignTokens } from "@/api/admin";
import { apiClient } from "@/api/client";
import { getPortfolioTemplate, TEMPLATE_METADATA, type TemplateDefinition } from "@/components/portfolios/templates/registry";
import { getTemplateById, TEMPLATES } from "@/templates";
import type { PortfolioTemplateId } from "@/types/portfolio";

export interface DynamicResumeTemplateEntry {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  baseRendererId: string;
  previewImage: string;
  tier: "free" | "premium";
  isDefault: boolean;
  sortOrder: number;
  badge?: string;
  reference?: string;
  component: (typeof TEMPLATES)[number]["component"];
  defaultTheme: {
    accentColor: string;
    fontSize: string;
    fontFamily?: string;
  };
  designTokens: TemplateDesignTokens;
}

export interface DynamicPortfolioTemplateEntry {
  id: PortfolioTemplateId | string;
  slug: string;
  name: string;
  description: string;
  idealFor: string;
  category: string;
  baseRendererId: string;
  previewImage: string;
  tier: "free" | "premium";
  isDefault: boolean;
  sortOrder: number;
  features: string[];
  badge?: string;
  designTokens: TemplateDesignTokens;
}

interface TemplatesState {
  loaded: boolean;
  loading: boolean;
  items: AdminTemplateRecord[];
  defaults: {
    resume: string;
    portfolio: string;
  };
  fetchTemplates: (force?: boolean) => Promise<void>;
  getActiveResumeTemplates: () => DynamicResumeTemplateEntry[];
  getActivePortfolioTemplates: () => DynamicPortfolioTemplateEntry[];
  resolveResumeRenderer: (
    slug?: string | null,
    serverResolved?: { baseRendererId?: string; designTokens?: TemplateDesignTokens } | null,
  ) => {
    id: string;
    baseRendererId: string;
    component: (typeof TEMPLATES)[number]["component"];
    defaultTheme: { accentColor: string; fontSize: string; fontFamily?: string };
    designTokens: TemplateDesignTokens;
  };
  resolvePortfolioRenderer: (
    slug?: string | null,
    serverResolved?: { baseRendererId?: string; designTokens?: TemplateDesignTokens } | null,
  ) => {
    baseRendererId: string;
    Component: ReturnType<typeof getPortfolioTemplate>;
    designTokens: TemplateDesignTokens;
  };
}

let inFlightPromise: Promise<void> | null = null;

function mapFallbackResumeTemplates(): DynamicResumeTemplateEntry[] {
  return TEMPLATES.map((t, idx) => ({
    id: t.id,
    slug: t.id,
    name: t.name,
    description: t.description,
    category: idx === 2 || idx === 7 ? "ATS Safe" : "Classic",
    baseRendererId: t.id,
    previewImage: "",
    tier: idx >= 8 ? "premium" : "free",
    isDefault: idx === 0,
    sortOrder: idx + 1,
    badge: t.reference,
    reference: t.reference,
    component: t.component,
    defaultTheme: {
      accentColor: t.defaultTheme?.accentColor || "#C2185B",
      fontSize: t.defaultTheme?.fontSize || "14px",
    },
    designTokens: {
      accentColor: t.defaultTheme?.accentColor || "#C2185B",
      fontSize: t.defaultTheme?.fontSize || "14px",
    },
  }));
}

function mapFallbackPortfolioTemplates(): DynamicPortfolioTemplateEntry[] {
  return TEMPLATE_METADATA.map((t, idx) => ({
    id: t.id,
    slug: t.id,
    name: t.name,
    description: t.description,
    idealFor: t.idealFor,
    category: t.category,
    baseRendererId: t.id,
    previewImage: t.previewImage || "",
    tier: t.id === "developer" || t.id === "minimal" || t.id === "spotlight" ? "free" : "premium",
    isDefault: t.id === "spotlight",
    sortOrder: idx + 1,
    features: t.features || [],
    badge: t.badge,
    designTokens: {},
  }));
}

export const useTemplatesStore = create<TemplatesState>((set, get) => ({
  loaded: false,
  loading: false,
  items: [],
  defaults: {
    resume: "classic-rose-serif",
    portfolio: "spotlight",
  },

  fetchTemplates: async (force = false) => {
    if (!force && get().loaded) return;
    if (inFlightPromise && !force) return inFlightPromise;

    set({ loading: true });
    inFlightPromise = apiClient
      .get<{
        success: boolean;
        data: { templates: AdminTemplateRecord[]; defaults?: { resume?: string; portfolio?: string } };
      }>("/templates")
      .then((res) => {
        const list = res.data?.data?.templates || [];
        const defs = res.data?.data?.defaults || {};
        set({
          items: list,
          loaded: true,
          loading: false,
          defaults: {
            resume: defs.resume || "classic-rose-serif",
            portfolio: defs.portfolio || "spotlight",
          },
        });
      })
      .catch(() => {
        set({ loading: false });
      })
      .finally(() => {
        inFlightPromise = null;
      });

    return inFlightPromise;
  },

  getActiveResumeTemplates: () => {
    const dbResumes = get()
      .items.filter((t) => t.type === "resume" && t.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    if (dbResumes.length === 0) {
      return mapFallbackResumeTemplates();
    }

    return dbResumes.map((t) => {
      const base = getTemplateById(t.baseRendererId || t.slug);
      return {
        id: t.slug,
        slug: t.slug,
        name: t.name,
        description: t.description,
        category: t.category,
        baseRendererId: t.baseRendererId || base.id,
        previewImage: t.previewImage || "",
        tier: t.tier || "free",
        isDefault: t.isDefault,
        sortOrder: t.sortOrder,
        badge: t.badge || base.reference,
        reference: t.badge || base.reference,
        component: base.component,
        defaultTheme: {
          accentColor: t.designTokens?.accentColor || base.defaultTheme?.accentColor || "#C2185B",
          fontSize: t.designTokens?.fontSize || base.defaultTheme?.fontSize || "14px",
          fontFamily: t.designTokens?.fontFamily || undefined,
        },
        designTokens: t.designTokens || {},
      };
    });
  },

  getActivePortfolioTemplates: () => {
    const dbPortfolios = get()
      .items.filter((t) => t.type === "portfolio" && t.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    if (dbPortfolios.length === 0) {
      return mapFallbackPortfolioTemplates();
    }

    return dbPortfolios.map((t) => {
      const meta: TemplateDefinition | undefined = TEMPLATE_METADATA.find(
        (m) => m.id === (t.baseRendererId || t.slug),
      );
      return {
        id: t.slug,
        slug: t.slug,
        name: t.name,
        description: t.description || meta?.description || "",
        idealFor: t.idealFor || meta?.idealFor || "",
        category: t.category || meta?.category || "creative",
        baseRendererId: t.baseRendererId || t.slug,
        previewImage: t.previewImage || "",
        tier: t.tier || "free",
        isDefault: t.isDefault,
        sortOrder: t.sortOrder,
        features: (t.features && t.features.length > 0 ? t.features : meta?.features) || [],
        badge: t.badge || meta?.badge,
        designTokens: t.designTokens || {},
      };
    });
  },

  resolveResumeRenderer: (slug, serverResolved) => {
    const targetSlug = (slug || get().defaults.resume || "classic-rose-serif").toLowerCase().trim();
    const dbMatch = get().items.find((t) => t.type === "resume" && t.slug === targetSlug);
    const effectiveBase = serverResolved?.baseRendererId || dbMatch?.baseRendererId || targetSlug;
    const base = getTemplateById(effectiveBase);
    const tokens: TemplateDesignTokens = {
      ...(dbMatch?.designTokens || {}),
      ...(serverResolved?.designTokens || {}),
    };

    return {
      id: targetSlug,
      baseRendererId: base.id,
      component: base.component,
      defaultTheme: {
        accentColor: tokens.accentColor || base.defaultTheme?.accentColor || "#C2185B",
        fontSize: tokens.fontSize || base.defaultTheme?.fontSize || "14px",
        fontFamily: tokens.fontFamily || undefined,
      },
      designTokens: tokens,
    };
  },

  resolvePortfolioRenderer: (slug, serverResolved) => {
    const targetSlug = (slug || get().defaults.portfolio || "spotlight").toLowerCase().trim();
    const dbMatch = get().items.find((t) => t.type === "portfolio" && t.slug === targetSlug);
    const effectiveBase = serverResolved?.baseRendererId || dbMatch?.baseRendererId || targetSlug;
    const tokens: TemplateDesignTokens = {
      ...(dbMatch?.designTokens || {}),
      ...(serverResolved?.designTokens || {}),
    };

    return {
      baseRendererId: effectiveBase,
      Component: getPortfolioTemplate(effectiveBase),
      designTokens: tokens,
    };
  },
}));
