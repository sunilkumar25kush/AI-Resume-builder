import { apiClient } from "./client";
import type { ApiEnvelope, ParsedResumeData } from "@/types";

export interface AtsCheckItem {
  label: string;
  ok: boolean;
  hint: string;
}

export interface AtsFactor {
  label: string;
  ok: boolean;
  detail: string;
  score?: number;
  weight?: number;
}

export interface AtsReport {
  atsScore: number;
  structureScore: number;
  jobMatchScore: number | null;
  resumeQualityScore: number;
  parsingCompatibilityScore: number;
  matchPercent: number | null;
  keywordDensity: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  matchedKeywords?: string[];
  missingKeywords?: string[];
  sectionRelevance?: {
    summary: number;
    experience: number;
    projects: number;
  };
  checklist: AtsCheckItem[];
  totalWords: number;
  factors?: {
    jobMatch: AtsFactor[];
    resumeQuality: AtsFactor[];
    parsingCompatibility: AtsFactor[];
  };
  scoringConfig?: {
    withJdWeights: { jobMatch: number; resumeQuality: number; parsingCompatibility: number };
    withoutJdWeights: { resumeQuality: number; parsingCompatibility: number };
  };
  disclaimer?: string;
  parsedJd?: {
    title: string;
    company: string;
    experienceRequired: string;
    skills: string[];
    preferredSkills: string[];
    atsKeywords: string[];
  } | null;
}

export interface AtsCheckInput {
  resumeId: string;
  jdId?: string;
  jdText?: string;
  resumeData?: Partial<ParsedResumeData>;
}

export const atsEvaluationsApi = {
  /** Instant deterministic ATS check — no AI call. Optional JD adds match metrics. */
  async evaluate(input: AtsCheckInput): Promise<AtsReport> {
    const res = await apiClient.post<ApiEnvelope<AtsReport>>("/ats-evaluations", input);
    return res.data.data;
  },

  /** Alias matching legacy signature */
  async check(input: AtsCheckInput): Promise<AtsReport> {
    return this.evaluate(input);
  },
};

/** Backward-compatibility alias */
export const atsApi = atsEvaluationsApi;
