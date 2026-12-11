import { normalizeToken } from "@/components/resumes/editorForm";
import type { AiChange, ParsedResumeData } from "@/types";

export type SuggestionDecisionStatus = "pending" | "accepted" | "rejected";

export interface ReviewableSuggestion {
  id: string;
  change: AiChange;
  status: SuggestionDecisionStatus;
  editedValue: string;
}

/**
 * Pure helper that applies ONLY accepted suggestions (using user's editedValue)
 * onto a cloned ParsedResumeData without modifying factual names/dates/companies
 * or inventing unapproved skills.
 */
export function applyAcceptedSuggestions(
  baseData: ParsedResumeData,
  items: ReviewableSuggestion[],
): ParsedResumeData {
  const next: ParsedResumeData = {
    ...baseData,
    contact: { ...(baseData.contact || { email: "", phone: "", location: "", linkedin: "", github: "" }) },
    skills: [...(baseData.skills || [])],
    experience: (baseData.experience || []).map((e) => ({ ...e })),
    education: (baseData.education || []).map((e) => ({ ...e })),
    projects: (baseData.projects || []).map((p) => ({ ...p })),
    certifications: [...(baseData.certifications || [])],
    languages: [...(baseData.languages || [])],
    awards: [...(baseData.awards || [])],
    customSections: (baseData.customSections || []).map((c) => ({ ...c })),
    hiddenSections: [...(baseData.hiddenSections || [])],
    sectionOrder: [...(baseData.sectionOrder || [])],
  };

  const accepted = items.filter((item) => item.status === "accepted" && item.editedValue.trim().length > 0);
  const existingSkillTokens = new Set(next.skills.map(normalizeToken).filter(Boolean));

  for (const { change, editedValue } of accepted) {
    const val = editedValue.trim();
    const sec = (change.section || "").toLowerCase();

    if (change.type === "add-skill" || sec === "skills") {
      for (const token of val.split(/,|\n/).map((s) => s.trim()).filter(Boolean)) {
        const norm = normalizeToken(token);
        if (norm && !existingSkillTokens.has(norm)) {
          next.skills.push(token);
          existingSkillTokens.add(norm);
        }
      }
      continue;
    }

    if (change.type === "add-keyword" || sec === "keywords") {
      if (val.length <= 40 && !val.includes(".")) {
        const norm = normalizeToken(val);
        if (norm && !existingSkillTokens.has(norm)) {
          next.skills.push(val);
          existingSkillTokens.add(norm);
        }
      } else if (!next.summary.toLowerCase().includes(val.toLowerCase())) {
        next.summary = next.summary ? `${next.summary.trim()} ${val}` : val;
      }
      continue;
    }

    if (change.type === "improve-summary" || sec === "summary") {
      next.summary = val;
      continue;
    }

    if (change.type === "improve-achievements" || sec === "achievements") {
      const idx =
        typeof change.targetIndex === "number" && next.experience[change.targetIndex]
          ? change.targetIndex
          : 0;
      if (next.experience[idx]) {
        next.experience[idx].achievements = val;
      } else {
        const lines = val
          .split(/\n/)
          .map((l) => l.replace(/^[-•*\s]+/, "").trim())
          .filter(Boolean);
        for (const item of lines) {
          if (!next.awards.some((a) => a.toLowerCase() === item.toLowerCase())) {
            next.awards.push(item);
          }
        }
      }
      continue;
    }

    if (change.type === "improve-experience" || sec === "experience") {
      const idx =
        typeof change.targetIndex === "number" && next.experience[change.targetIndex]
          ? change.targetIndex
          : next.experience.findIndex(
              (exp) =>
                change.original &&
                exp.description?.toLowerCase().includes(change.original.trim().slice(0, 40).toLowerCase()),
            );
      const safeIdx = idx >= 0 ? idx : 0;
      if (next.experience[safeIdx]) {
        next.experience[safeIdx].description = val;
      }
      continue;
    }

    if (change.type === "improve-project" || sec === "projects") {
      const idx =
        typeof change.targetIndex === "number" && next.projects[change.targetIndex]
          ? change.targetIndex
          : next.projects.findIndex(
              (proj) =>
                change.original &&
                proj.description?.toLowerCase().includes(change.original.trim().slice(0, 40).toLowerCase()),
            );
      const safeIdx = idx >= 0 ? idx : 0;
      if (next.projects[safeIdx]) {
        next.projects[safeIdx].description = val;
      }
      continue;
    }

    if (change.original) {
      const snippet = change.original.trim();
      if (snippet && next.summary.includes(snippet)) {
        next.summary = next.summary.replace(snippet, val);
      } else {
        const expHit = next.experience.find((exp) => exp.description?.includes(snippet));
        if (expHit) {
          expHit.description = expHit.description.replace(snippet, val);
        } else {
          const projHit = next.projects.find((proj) => proj.description?.includes(snippet));
          if (projHit) {
            projHit.description = projHit.description.replace(snippet, val);
          }
        }
      }
    }
  }

  return next;
}
