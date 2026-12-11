import { create } from "zustand";

import { billingApi, type BillingOperationId, type BillingStatus, type UsageTransactionRecord } from "@/api/billing";
import { getApiErrorMessage } from "@/api/client";

interface BillingState {
  status: BillingStatus | null;
  transactions: UsageTransactionRecord[];
  loading: boolean;
  transactionsLoading: boolean;
  transactionsFetchedAt: number | null;
  error: string | null;
  lastFetchedAt: number | null;
  fetchStatus: (force?: boolean) => Promise<void>;
  fetchTransactions: (page?: number, force?: boolean) => Promise<void>;
  getFeature: (operation: BillingOperationId) => BillingStatus["features"][number] | null;
}

const CACHE_TTL_MS = 30_000;
let inflightTransactionsFetch: Promise<void> | null = null;

export const useBillingStore = create<BillingState>((set, get) => ({
  status: null,
  transactions: [],
  loading: false,
  transactionsLoading: false,
  transactionsFetchedAt: null,
  error: null,
  lastFetchedAt: null,

  fetchStatus: async (force = false) => {
    const { loading, lastFetchedAt, status } = get();
    if (loading) return;
    if (!force && status && lastFetchedAt && Date.now() - lastFetchedAt < CACHE_TTL_MS) {
      return;
    }

    set({ loading: true, error: null });
    try {
      const next = await billingApi.getStatus();
      set({ status: next, lastFetchedAt: Date.now(), error: null });
    } catch (err) {
      set({ error: getApiErrorMessage(err) });
    } finally {
      set({ loading: false });
    }
  },

  fetchTransactions: async (page = 1, force = false) => {
    if (inflightTransactionsFetch) return inflightTransactionsFetch;
    const { transactionsFetchedAt, transactionsLoading } = get();
    if (transactionsLoading) return;
    if (!force && page === 1 && transactionsFetchedAt && Date.now() - transactionsFetchedAt < CACHE_TTL_MS) {
      return;
    }

    inflightTransactionsFetch = (async () => {
      set({ transactionsLoading: true });
      try {
        const data = await billingApi.listTransactions(page, 20);
        set({ transactions: data.transactions, transactionsFetchedAt: Date.now() });
      } catch {
        // Non-critical audit trail fetch
      } finally {
        set({ transactionsLoading: false });
      }
    })().finally(() => {
      inflightTransactionsFetch = null;
    });

    return inflightTransactionsFetch;
  },

  getFeature: (operation) => {
    const features = get().status?.features;
    if (!features) return null;
    return features.find((f) => f.id === operation) ?? null;
  },
}));
