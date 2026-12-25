import { create } from "zustand";

import { apiClient } from "@/api/client";
import { resolveBrandAssetUrl } from "@/lib/utils";
import type { ApiEnvelope } from "@/types";

export interface PublicSystemSettings {
  branding: {
    appName: string;
    appTagline: string;
    logoUrl: string;
    faviconUrl: string;
  };
  maintenanceMode: boolean;
  maintenanceMessage: string;
  registrationEnabled: boolean;
  allowGoogleSignUp: boolean;
  featureFlags: {
    aiResumeBuilder: boolean;
    atsChecker: boolean;
    aiOptimization: boolean;
    portfolioBuilder: boolean;
    githubReadmeGenerator: boolean;
    publicBlog: boolean;
  };
  defaultResumeTemplateSlug: string;
  defaultPortfolioTemplateSlug: string;
}

interface SystemSettingsState {
  settings: PublicSystemSettings | null;
  loaded: boolean;
  fetchPublicSettings: (force?: boolean) => Promise<PublicSystemSettings | null>;
}

let inFlight: Promise<PublicSystemSettings | null> | null = null;

function applyFavicon(faviconUrl: string) {
  if (typeof document === "undefined" || !faviconUrl) return;
  const resolved = resolveBrandAssetUrl(faviconUrl);
  if (!resolved) return;

  const swap = () => {
    const links = document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']");
    links.forEach((link) => {
      link.href = resolved;
    });
  };

  // Preflight custom favicons so broken/stale upload URLs never replace the default tab icon
  if (typeof Image !== "undefined") {
    const probe = new Image();
    probe.onload = swap;
    probe.onerror = () => {
      // Keep default bundled favicons intact
    };
    probe.src = resolved;
    return;
  }
  swap();
}

export const useSystemSettingsStore = create<SystemSettingsState>((set, get) => ({
  settings: null,
  loaded: false,

  async fetchPublicSettings(force = false) {
    if (!force && get().loaded && get().settings) return get().settings;
    if (!force && inFlight) return inFlight;

    inFlight = apiClient
      .get<ApiEnvelope<PublicSystemSettings>>("/settings/public")
      .then((res) => {
        const data = res.data.data;
        set({ settings: data, loaded: true });
        applyFavicon(data.branding.faviconUrl);
        return data;
      })
      .catch(() => {
        set({ loaded: true });
        return get().settings;
      })
      .finally(() => {
        inFlight = null;
      });

    return inFlight;
  },
}));
