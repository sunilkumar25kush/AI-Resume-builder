import { AI_REQUEST_TIMEOUT, apiClient } from "./client";
import type { ApiEnvelope } from "@/types";

export type AssistSection = "summary" | "skills" | "experience" | "education" | "project";
export type AssistAction =
  | "improve"
  | "shorten"
  | "expand"
  | "rewrite"
  | "professional"
  | "technical"
  | "entry"
  | "senior"
  | "executive";

export const ASSIST_ACTION_LABELS: Record<AssistAction, string> = {
  improve: "Improve with AI",
  shorten: "Shorten",
  expand: "Expand",
  rewrite: "Rewrite",
  professional: "Professional tone",
  technical: "Technical tone",
  entry: "Entry level",
  senior: "Senior level",
  executive: "Executive tone",
};

export interface AssistReviewResult {
  result: unknown;
  warnings: string[];
  missingInfoPrompt: string;
}

export const aiApi = {
  /** Rewrite one section with Before/After audit metadata (warnings + prompt). */
  async assistWithReview(
    section: AssistSection,
    action: AssistAction,
    content: unknown,
  ): Promise<AssistReviewResult> {
    const res = await apiClient.post<
      ApiEnvelope<{ result: unknown; warnings?: string[]; missingInfoPrompt?: string }>
    >(
      "/ai/section-rewrites",
      { section, action, content },
      { timeout: AI_REQUEST_TIMEOUT },
    );
    return {
      result: res.data.data.result,
      warnings: res.data.data.warnings ?? [],
      missingInfoPrompt: res.data.data.missingInfoPrompt ?? "",
    };
  },

  /** Rewrite one section (summary text, skill list, or an entry object). */
  async assist(section: AssistSection, action: AssistAction, content: unknown): Promise<unknown> {
    const { result } = await this.assistWithReview(section, action, content);
    return result;
  },

  /** Alias matching canonical naming */
  async rewriteSection(section: AssistSection, action: AssistAction, content: unknown): Promise<unknown> {
    return this.assist(section, action, content);
  },

  /** Editor-time JD-aware "what else should I add?" suggestions. */
  async suggestions(
    resumeId: string,
    input: { jdId?: string; jdText?: string },
  ): Promise<{ suggestions: AiSuggestion[] }> {
    const res = await apiClient.post<ApiEnvelope<{ suggestions: AiSuggestion[] }>>(
      "/ai/content-suggestions",
      {
        resumeId,
        jdId: input.jdId,
        jdText: input.jdText,
      },
      { timeout: AI_REQUEST_TIMEOUT },
    );
    return res.data.data;
  },

  /** Alias matching canonical naming */
  async getSuggestions(
    resumeId: string,
    input: { jdId?: string; jdText?: string },
  ): Promise<{ suggestions: AiSuggestion[] }> {
    return this.suggestions(resumeId, input);
  },
};

export type AiSuggestionType =
  | "add-skill"
  | "add-keyword"
  | "add-project"
  | "improve-summary"
  | "add-section";

export interface AiSuggestion {
  type: AiSuggestionType;
  section: string;
  field: string;
  value: string;
  detail: string;
  reason: string;
}
