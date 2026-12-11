import { apiClient } from "./client";
import type { ApiEnvelope } from "@/types";

export type BillingOperationId =
  | "resume_creation"
  | "resume_upload_parse"
  | "ats_analysis"
  | "ai_optimization"
  | "ai_resume_generation"
  | "pdf_export"
  | "docx_export"
  | "portfolio_generation"
  | "portfolio_export";

export interface BillingFeaturePolicy {
  id: BillingOperationId;
  label: string;
  access: "free" | "paid";
  creditsRequired: number;
  rateLimit: string;
  whatYouReceive: string;
  exportRestriction: string;
  requiresConfirmation?: boolean;
}

export interface BillingStatus {
  billingConfigured: boolean;
  planName: string;
  subscriptionStatus: "not_configured" | "active";
  availableCredits: number | null;
  availableCreditsLabel: string;
  usedCredits: number;
  usedCreditsLabel: string;
  remainingUsageLabel: string;
  policyNote: string;
  rateLimits: {
    global: { max: number; windowMinutes: number };
    auth: { max: number; windowMinutes: number };
    ai: { max: number; windowMinutes: number };
  };
  storageLimits: {
    maxFileSizeMb: number;
    allowedTypes: string[];
  };
  operationCounts: Record<string, number>;
  totalTransactions: number;
  features: BillingFeaturePolicy[];
}

export interface UsageTransactionRecord {
  _id: string;
  operation: BillingOperationId;
  resourceId: string;
  creditsRequired: number;
  creditsCharged: number;
  status: "completed" | "cached" | "blocked";
  description: string;
  createdAt: string;
}

export const billingApi = {
  async getStatus(): Promise<BillingStatus> {
    const res = await apiClient.get<ApiEnvelope<{ billing: BillingStatus }>>("/billing/status");
    return res.data.data.billing;
  },

  async listTransactions(page = 1, limit = 20): Promise<{
    transactions: UsageTransactionRecord[];
    pagination: { page: number; limit: number; total: number; pages: number };
  }> {
    const res = await apiClient.get<
      ApiEnvelope<{
        transactions: UsageTransactionRecord[];
        pagination: { page: number; limit: number; total: number; pages: number };
      }>
    >("/billing/transactions", { params: { page, limit } });
    return res.data.data;
  },

  async preflight(operation: BillingOperationId): Promise<{
    allowed: boolean;
    billingConfigured: boolean;
    availableCredits: number | null;
    availableCreditsLabel: string;
    feature: BillingFeaturePolicy;
  }> {
    const res = await apiClient.get<
      ApiEnvelope<{
        allowed: boolean;
        billingConfigured: boolean;
        availableCredits: number | null;
        availableCreditsLabel: string;
        feature: BillingFeaturePolicy;
      }>
    >(`/billing/preflight/${operation}`);
    return res.data.data;
  },
};
