import { create } from "zustand";

import { apiClient } from "@/api/client";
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
  const link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (link) {
    link.href = faviconUrl;
  }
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
