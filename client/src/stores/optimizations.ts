import { create } from "zustand";

import { getApiErrorMessage } from "@/api/client";
import { optimizationsApi } from "@/api/optimizations";
import type { Optimization } from "@/types";

interface OptimizationsState {
  items: Optimization[];
  loading: boolean;
  error: string | null;
  lastFetchedAt: number | null;
  fetch: (force?: boolean) => Promise<void>;
  prepend: (optimization: Optimization) => void;
  remove: (id: string) => Promise<void>;
}

const CACHE_TTL_MS = 60_000;

export const useOptimizationsStore = create<OptimizationsState>((set, get) => ({
  items: [],
  loading: false,
  error: null,
  lastFetchedAt: null,

  fetch: async (force = false) => {
    const { lastFetchedAt, loading, items } = get();
    if (loading) return;
    if (!force && lastFetchedAt && items.length >= 0 && Date.now() - lastFetchedAt < CACHE_TTL_MS) {
      return;
    }

    set({ loading: true, error: null });
    try {
      const nextItems = await optimizationsApi.list();
      set({ items: nextItems, lastFetchedAt: Date.now(), error: null });
    } catch (err) {
      set({ error: getApiErrorMessage(err) });
    } finally {
      set({ loading: false });
    }
  },

  prepend: (optimization) =>
    set((state) => ({
      items: [optimization, ...state.items.filter((item) => item._id !== optimization._id)],
      error: null,
    })),

  remove: async (id) => {
    await optimizationsApi.remove(id);
    set((state) => ({ items: state.items.filter((item) => item._id !== id) }));
  },
}));
