import { create } from "zustand";

import { getApiErrorMessage } from "@/api/client";
import { portfoliosApi } from "@/api/portfolios";
import type { Portfolio } from "@/types";

interface PortfoliosState {
  items: Portfolio[];
  loading: boolean;
  error: string | null;
  lastFetchedAt: number | null;
  fetch: (force?: boolean) => Promise<void>;
  prepend: (portfolio: Portfolio) => void;
  remove: (id: string) => Promise<void>;
}

const CACHE_TTL_MS = 15_000;
let inflightPortfoliosFetch: Promise<void> | null = null;

export const usePortfoliosStore = create<PortfoliosState>((set, get) => ({
  items: [],
  loading: false,
  error: null,
  lastFetchedAt: null,

  async fetch(force = false) {
    if (inflightPortfoliosFetch) return inflightPortfoliosFetch;
    const { lastFetchedAt } = get();
    if (!force && lastFetchedAt && Date.now() - lastFetchedAt < CACHE_TTL_MS) {
      return;
    }

    inflightPortfoliosFetch = (async () => {
      set({ loading: true, error: null });
      try {
        const items = await portfoliosApi.list();
        set({ items, error: null, loading: false, lastFetchedAt: Date.now() });
      } catch (err: unknown) {
        set({ error: getApiErrorMessage(err), loading: false });
      }
    })().finally(() => {
      inflightPortfoliosFetch = null;
    });

    return inflightPortfoliosFetch;
  },

  prepend: (portfolio) =>
    set((state) => ({
      items: [portfolio, ...state.items.filter((p) => p._id !== portfolio._id)],
      lastFetchedAt: Date.now(),
    })),

  async remove(id) {
    await portfoliosApi.remove(id);
    set((state) => ({ items: state.items.filter((p) => p._id !== id) }));
  },
}));
