import { create } from "zustand";

import { contentApi, type PublicCmsResponse } from "@/api/content";

interface PublicContentState {
  content: PublicCmsResponse | null;
  loaded: boolean;
  loading: boolean;
  dismissedAnnouncementIds: string[];
  fetchPublicContent: (force?: boolean) => Promise<PublicCmsResponse | null>;
  dismissAnnouncement: (id: string) => void;
}

let inFlightPromise: Promise<PublicCmsResponse | null> | null = null;

export const usePublicContentStore = create<PublicContentState>((set, get) => ({
  content: null,
  loaded: false,
  loading: false,
  dismissedAnnouncementIds: [],

  async fetchPublicContent(force = false) {
    if (!force && get().loaded && get().content) {
      return get().content;
    }
    if (!force && inFlightPromise) {
      return inFlightPromise;
    }

    set({ loading: true });
    inFlightPromise = contentApi
      .getPublicContent()
      .then((data) => {
        set({ content: data, loaded: true, loading: false });
        return data;
      })
      .catch(() => {
        set({ loading: false });
        return get().content;
      })
      .finally(() => {
        inFlightPromise = null;
      });

    return inFlightPromise;
  },

  dismissAnnouncement(id) {
    set((s) => ({
      dismissedAnnouncementIds: s.dismissedAnnouncementIds.includes(id)
        ? s.dismissedAnnouncementIds
        : [...s.dismissedAnnouncementIds, id],
    }));
  },
}));
