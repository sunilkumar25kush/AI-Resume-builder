import type { ParsedResumeData, ResumeTemplate } from "./resume";

export type ResumeVersionSource = "initial" | "manual" | "ai-optimization" | "ai-assist" | "restore";

export interface ResumeVersion {
  _id: string;
  resume: string;
  version: number;
  template: ResumeTemplate;
  parsedData: ParsedResumeData;
  source?: ResumeVersionSource;
  note?: string;
  createdAt: string;
}
