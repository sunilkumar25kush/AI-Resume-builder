import { create } from "zustand";

import { getApiErrorMessage } from "@/api/client";
import { jdsApi, type JdUpdateData } from "@/api/jds";
import type { JobDescription } from "@/types";

interface JdsState {
  items: JobDescription[];
  loading: boolean;
  error: string | null;
  lastFetchedAt: number | null;
  fetch: (force?: boolean) => Promise<void>;
  prepend: (jd: JobDescription) => void;
  update: (id: string, data: JdUpdateData) => Promise<JobDescription>;
  remove: (id: string) => Promise<void>;
}

const CACHE_TTL_MS = 15_000;
let inflightJdsFetch: Promise<void> | null = null;

export const useJdsStore = create<JdsState>((set, get) => ({
  items: [],
  loading: false,
  error: null,
  lastFetchedAt: null,

  fetch: async (force = false) => {
    if (inflightJdsFetch) return inflightJdsFetch;
    const { lastFetchedAt } = get();
    if (!force && lastFetchedAt && Date.now() - lastFetchedAt < CACHE_TTL_MS) {
      return;
    }

    inflightJdsFetch = (async () => {
      set({ loading: true, error: null });
      try {
        const items = await jdsApi.list();
        set({ items, error: null, lastFetchedAt: Date.now() });
      } catch (err) {
        set({ error: getApiErrorMessage(err) });
      } finally {
        set({ loading: false });
      }
    })().finally(() => {
      inflightJdsFetch = null;
    });

    return inflightJdsFetch;
  },

  prepend: (jd) =>
    set((state) => ({
      items: [jd, ...state.items.filter((item) => item._id !== jd._id)],
      lastFetchedAt: Date.now(),
    })),

  update: async (id, data) => {
    const updated = await jdsApi.update(id, data);
    set((state) => ({ items: state.items.map((item) => (item._id === id ? updated : item)) }));
    return updated;
  },

  remove: async (id) => {
    await jdsApi.remove(id);
    set((state) => ({ items: state.items.filter((item) => item._id !== id) }));
  },
}));
