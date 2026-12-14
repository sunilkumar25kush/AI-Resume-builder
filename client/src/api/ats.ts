import { AI_REQUEST_TIMEOUT, apiClient } from "./client";
import type { ApiEnvelope, ParsedResumeData, Resume } from "@/types";

export type CareerLevel = "entry" | "mid" | "senior";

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

export interface RwAffectedLine {
  id: string;
  section: "experience" | "projects" | "summary" | string;
  entryIndex: number;
  bulletIndex: number;
  entryTitle: string;
  text: string;
  wordCount?: number;
  issueNote?: string;
}

export interface RwCheck {
  id: string;
  title: string;
  category: "Impact" | "Brevity" | "Style" | "Sections & ATS";
  score: number;
  maxPoints: number;
  pointsGain: number;
  status: "pass" | "warning" | "critical";
  summary: string;
  detailQuestion: string;
  howCalculated: {
    label: string;
    value: string;
    target: string;
    passed: boolean;
    note?: string;
  }[];
  whatWeVerified: {
    label: string;
    ok: boolean;
    detail: string;
  }[];
  affectedLines: RwAffectedLine[];
  benchmark?: {
    metricLabel: string;
    yours: number;
    idealMin: number;
    idealMax: number;
    unit: string;
  } | null;
  fixActionLabel?: string;
  highlightLegend?: string;
  commonQuestions?: { q: string; a: string }[];
}

export interface RwReport {
  overallScore: number;
  potentialScore: number;
  totalPointsGain: number;
  careerLevel: CareerLevel;
  careerLevelLabel: string;
  tierLabel: string;
  narrative: string;
  totalWords: number;
  coreBulletCount: number;
  checksCount: number;
  whatsWorking: RwCheck[];
  whatToFix: RwCheck[];
  allChecks: RwCheck[];
  bullets: RwAffectedLine[];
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
  rwReport?: RwReport;
}

export interface AtsCheckInput {
  resumeId: string;
  jdId?: string;
  jdText?: string;
  resumeData?: Partial<ParsedResumeData>;
  careerLevel?: CareerLevel;
}

export interface AtsRewriteLineInput {
  resumeId: string;
  lineText: string;
  section?: string;
  entryTitle?: string;
  targetCheckId?: string;
  targetRole?: string;
}

export interface AtsLineSuggestion {
  text: string;
  reason: string;
}

export interface AtsAutoFixInput {
  resumeId: string;
  careerLevel?: CareerLevel;
  targetTemplate?: string;
}

export interface AtsAutoFixResult {
  originalResume: Resume;
  rewrittenResume: Resume;
  report: AtsReport;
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

  /** Suggest 2–3 ATS-optimized rewrites for a single resume line or bullet. */
  async rewriteLine(input: AtsRewriteLineInput): Promise<{ suggestions: AtsLineSuggestion[] }> {
    const res = await apiClient.post<ApiEnvelope<{ suggestions: AtsLineSuggestion[] }>>(
      "/ats-evaluations/rewrite-line",
      input,
      { timeout: AI_REQUEST_TIMEOUT },
    );
    return res.data.data;
  },

  /** Whole-resume AutoFix rewriting summary & bullets and switching to ATS-safe template. */
  async autoFix(input: AtsAutoFixInput): Promise<AtsAutoFixResult> {
    const res = await apiClient.post<ApiEnvelope<AtsAutoFixResult>>(
      "/ats-evaluations/autofix",
      input,
      { timeout: AI_REQUEST_TIMEOUT },
    );
    return res.data.data;
  },
};

/** Backward-compatibility alias */
export const atsApi = atsEvaluationsApi;
