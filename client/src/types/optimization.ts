import type { AtsFactor } from "@/api/ats";
import type { AiChange } from "@/types/resume";

export interface OptimizationBreakdown {
  jobMatchScore: number | null;
  resumeQualityScore: number;
  parsingCompatibilityScore: number;
  sectionRelevance?: {
    summary: number;
    experience: number;
    projects: number;
  };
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
}

export interface OptimizationResult {
  atsScore: number;
  matchPercent: number;
  keywordDensity: number;
  missingSkills: string[];
  matchedSkills: string[];
  weakBullets: string[];
  grammarIssues: string[];
  formattingSuggestions: string[];
  keywordSuggestions: string[];
  changes: AiChange[];
  summary: string;
  breakdown?: OptimizationBreakdown | null;
}

export interface Optimization {
  _id: string;
  resumeId: string;
  jdId: string;
  resumeTitle: string;
  jdTitle: string;
  jdCompany: string;
  result: OptimizationResult;
  cached?: boolean;
  createdAt: string;
  updatedAt: string;
}
