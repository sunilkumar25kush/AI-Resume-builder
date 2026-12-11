import { AI_REQUEST_TIMEOUT, apiClient } from "./client";
import type { AiChange, ApiEnvelope, Optimization } from "@/types";

export const resumeOptimizationsApi = {
  async run(resumeId: string, jdId: string, forceRefresh = false): Promise<Optimization> {
    const res = await apiClient.post<ApiEnvelope<{ optimization: Optimization }>>(
      "/resume-optimizations",
      {
        resumeId,
        jdId,
        ...(forceRefresh ? { forceRefresh: true } : {}),
      },
      { timeout: AI_REQUEST_TIMEOUT },
    );
    return res.data.data.optimization;
  },

  async list(): Promise<Optimization[]> {
    const res = await apiClient.get<ApiEnvelope<{ optimizations: Optimization[] }>>("/resume-optimizations");
    return res.data.data.optimizations;
  },

  async get(id: string): Promise<Optimization> {
    const res = await apiClient.get<ApiEnvelope<{ optimization: Optimization }>>(`/resume-optimizations/${id}`);
    return res.data.data.optimization;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/resume-optimizations/${id}`);
  },

  async regenerateSuggestion(
    optimizationId: string,
    input: {
      section: string;
      type: string;
      targetIndex?: number;
      original?: string;
      currentValue?: string;
      reason?: string;
      userInstruction?: string;
    },
  ): Promise<AiChange> {
    const res = await apiClient.post<ApiEnvelope<{ suggestion: AiChange }>>(
      `/resume-optimizations/${optimizationId}/regenerate-suggestion`,
      input,
      { timeout: AI_REQUEST_TIMEOUT },
    );
    return res.data.data.suggestion;
  },
};

/** Backward-compatibility alias */
export const optimizationsApi = resumeOptimizationsApi;
