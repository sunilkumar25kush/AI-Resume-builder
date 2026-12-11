import { create } from "zustand";

import { getApiErrorMessage } from "@/api/client";
import { resumesApi } from "@/api/resumes";
import type { Resume } from "@/types";

interface ResumesState {
  items: Resume[];
  loading: boolean;
  error: string | null;
  lastFetchedAt: number | null;
  fetch: (force?: boolean) => Promise<void>;
  prepend: (resume: Resume) => void;
  update: (resume: Resume) => void;
  remove: (id: string) => Promise<void>;
}

const CACHE_TTL_MS = 15_000;
let inflightResumesFetch: Promise<void> | null = null;

export const useResumesStore = create<ResumesState>((set, get) => ({
  items: [],
  loading: false,
  error: null,
  lastFetchedAt: null,

  async fetch(force = false) {
    if (inflightResumesFetch) return inflightResumesFetch;
    const { lastFetchedAt } = get();
    if (!force && lastFetchedAt && Date.now() - lastFetchedAt < CACHE_TTL_MS) {
      return;
    }

    inflightResumesFetch = (async () => {
      set({ loading: true, error: null });
      try {
        const items = await resumesApi.list();
        set({ items, error: null, lastFetchedAt: Date.now() });
      } catch (err) {
        set({ error: getApiErrorMessage(err) });
      } finally {
        set({ loading: false });
      }
    })().finally(() => {
      inflightResumesFetch = null;
    });

    return inflightResumesFetch;
  },

  prepend: (resume) =>
    set((state) => ({
      items: [resume, ...state.items.filter((r) => r._id !== resume._id)],
      error: null,
      lastFetchedAt: Date.now(),
    })),

  update: (resume) =>
    set((state) => ({
      items: state.items.some((r) => r._id === resume._id)
        ? state.items.map((r) => (r._id === resume._id ? resume : r))
        : [resume, ...state.items],
      error: null,
      lastFetchedAt: Date.now(),
    })),

  async remove(id) {
    await resumesApi.remove(id);
    set((state) => ({ items: state.items.filter((r) => r._id !== id) }));
  },
}));
