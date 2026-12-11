import { createHash } from "node:crypto";

import { ApiError } from "../utils/ApiError.js";
import { JobDescription } from "../models/JobDescription.js";
import { Optimization } from "../models/Optimization.js";
import { Resume } from "../models/Resume.js";
import { computeAtsReport } from "./ats.service.js";
import { geminiService } from "./ai/gemini.service.js";
import { computeMatchMetrics } from "./scoring.shared.js";
import { normalizeResult } from "../validations/optimization.js";

export { computeMatchMetrics };

/** Compact display snapshot of a resume's parsed data for the prompt & cache key. */
function resumeSnapshot(resume) {
  const { parsedData } = resume;
  return {
    name: parsedData?.name ?? "",
    title: parsedData?.title ?? "",
    summary: parsedData?.summary ?? "",
    contact: parsedData?.contact ?? {},
    skills: parsedData?.skills ?? [],
    experience: parsedData?.experience ?? [],
    education: parsedData?.education ?? [],
    projects: parsedData?.projects ?? [],
    certifications: parsedData?.certifications ?? [],
    languages: parsedData?.languages ?? [],
    awards: parsedData?.awards ?? [],
  };
}

function buildInputHash(resume, jd) {
  const payload = JSON.stringify({
    resume: resumeSnapshot(resume),
    jdText: jd.text ?? "",
    jdSkills: jd.skills ?? [],
    jdPreferred: jd.preferredSkills ?? [],
    jdKeywords: jd.atsKeywords ?? [],
  });
  return createHash("sha256").update(payload).digest("hex");
}

const METRIC_TOKEN_RE = /(?:\$\s?\d[\d,.]*|\b\d+(?:\.\d+)?%|\b\d+\s*[xX]\b|\b\d{2,}\+?)/g;

function extractMetricTokens(text = "") {
  const matches = String(text).match(METRIC_TOKEN_RE) ?? [];
  return new Set(matches.map((m) => m.replace(/\s+/g, "").toLowerCase()));
}

/**
 * Deterministic truthfulness guardrail: ensures AI suggestions never sneak in
 * unverified numeric metrics, unverified skills, or silently replace missing facts.
 */
export function auditSuggestionTruthfulness(change, snap) {
  const snapText = JSON.stringify(snap);
  const existingMetrics = extractMetricTokens(snapText);
  const sec = (change.section || "").toLowerCase();
  const isSkillOrKeyword =
    change.type === "add-skill" ||
    change.type === "add-keyword" ||
    sec === "skills" ||
    sec === "keywords";

  const truthFlags = [...(Array.isArray(change.truthFlags) ? change.truthFlags : [])];
  let missingInfoPrompt = change.missingInfoPrompt || "";

  if (!isSkillOrKeyword && change.value) {
    const suggestedMetrics = extractMetricTokens(change.value);
    const inventedMetrics = [...suggestedMetrics].filter((tok) => !existingMetrics.has(tok));
    if (inventedMetrics.length > 0) {
      const flag = `Unverified metrics detected (${inventedMetrics.join(", ")}) not present in your original resume — replace with your real figures.`;
      if (!truthFlags.includes(flag)) truthFlags.push(flag);
      if (!missingInfoPrompt) {
        missingInfoPrompt = "Provide your real metric or outcome (e.g., team size, users, or latency) rather than using unverified numbers.";
      }
    }
  }

  if (isSkillOrKeyword && change.value) {
    const token = change.value.trim().toLowerCase();
    if (token && !snapText.toLowerCase().includes(token) && !missingInfoPrompt) {
      missingInfoPrompt = "Confirm you have hands-on experience with this skill or keyword before accepting — never add unverified skills.";
    }
  }

  if (
    (sec === "experience" || sec === "achievements" || sec === "projects") &&
    !missingInfoPrompt &&
    extractMetricTokens(change.original || "").size === 0
  ) {
    missingInfoPrompt = "No measurable outcome is listed here yet — you can optionally add your real impact metric when editing manually.";
  }

  return {
    ...change,
    truthFlags,
    missingInfoPrompt,
  };
}

function enrichChangesWithOriginals(changes, snap) {
  return changes.map((rawChange) => {
    let change = rawChange;
    if (!change.original) {
      const sec = (change.section || "").toLowerCase();
      if (sec === "summary") {
        change = { ...change, original: snap.summary || "" };
      } else if ((sec === "experience" || sec === "achievements") && typeof change.targetIndex === "number" && snap.experience?.[change.targetIndex]) {
        const exp = snap.experience[change.targetIndex];
        change = {
          ...change,
          original: sec === "achievements" ? exp.achievements || exp.description || "" : exp.description || "",
        };
      } else if (sec === "projects" && typeof change.targetIndex === "number" && snap.projects?.[change.targetIndex]) {
        change = { ...change, original: snap.projects[change.targetIndex].description || "" };
      }
    }
    return auditSuggestionTruthfulness(change, snap);
  });
}

/**
 * Run an AI optimization: load resume + JD (ownership-checked), reuse cached
 * result if resume & JD content have not changed (unless `forceRefresh`),
 * otherwise invoke Gemini and persist with deterministic scoring breakdown.
 */
export async function runOptimization(userId, resumeId, jdId, { forceRefresh = false } = {}) {
  const [resume, jd] = await Promise.all([
    Resume.findOne({ _id: resumeId, user: userId }),
    JobDescription.findOne({ _id: jdId, user: userId }),
  ]);
  if (!resume) throw new ApiError(404, "Resume not found");
  if (!jd) throw new ApiError(404, "Job description not found");

  const snap = resumeSnapshot(resume);
  const inputHash = buildInputHash(resume, jd);

  if (!forceRefresh) {
    const existing = await Optimization.findOne({
      user: userId,
      resumeId,
      jdId,
      inputHash,
    })
      .sort({ createdAt: -1 })
      .lean();

    if (existing) {
      return { ...existing, cached: true };
    }
  }

  let aiResult;
  try {
    const raw = await geminiService.optimizeResume({
      resume: snap,
      jd: {
        title: jd.title,
        company: jd.company,
        skills: jd.skills,
        preferredSkills: jd.preferredSkills,
        qualifications: jd.qualifications,
        responsibilities: jd.responsibilities,
        atsKeywords: jd.atsKeywords,
        softSkills: jd.softSkills,
        industryKeywords: jd.industryKeywords,
        experienceRequired: jd.experienceRequired,
      },
    });
    aiResult = normalizeResult(raw);
  } catch (error) {
    console.warn(
      `[optimizer] AI call or validation failed (${error.code || error.message}) — falling back to deterministic ATS analysis`,
    );
    aiResult = normalizeResult({
      summary: "Deterministic ATS scoring and keyword analysis completed. AI rewrite suggestions were temporarily unavailable.",
      weakBullets: [],
      grammarIssues: [],
      formattingSuggestions: [],
      keywordSuggestions: [],
      changes: [],
    });
  }

  // Deterministic report separates Job Match, Resume Quality, and Parsing Compatibility.
  const atsReport = computeAtsReport({
    parsedData: snap,
    jd,
    parseStatus: resume.status,
    parseError: resume.parseError,
  });

  const fallbackChanges = [
    ...atsReport.missingSkills.slice(0, 8).map((skill) => ({
      type: "add-skill",
      section: "skills",
      field: "skills",
      original: "",
      value: skill,
      reason: "Listed in target job requirements",
    })),
    ...(!snap.summary?.trim() || snap.summary.trim().split(/\s+/).length < 15
      ? [
          {
            type: "improve-summary",
            section: "summary",
            field: "summary",
            original: snap.summary || "",
            value: snap.summary || "Write a concise 2-3 sentence summary highlighting your core experience and skills.",
            reason: "Professional summary is missing or under 15 words",
          },
        ]
      : []),
  ];

  const baseChanges =
    Array.isArray(aiResult.changes) && aiResult.changes.length > 0
      ? aiResult.changes
      : fallbackChanges;

  const changes = enrichChangesWithOriginals(baseChanges, snap);

  const result = {
    ...aiResult,
    changes,
    atsScore: atsReport.atsScore,
    matchPercent: atsReport.matchPercent ?? 0,
    keywordDensity: atsReport.keywordDensity ?? 0,
    matchedSkills: atsReport.matchedSkills,
    missingSkills: atsReport.missingSkills,
    breakdown: {
      jobMatchScore: atsReport.jobMatchScore,
      resumeQualityScore: atsReport.resumeQualityScore,
      parsingCompatibilityScore: atsReport.parsingCompatibilityScore,
      sectionRelevance: atsReport.sectionRelevance,
      factors: atsReport.factors,
      scoringConfig: atsReport.scoringConfig,
      disclaimer: atsReport.disclaimer,
    },
  };

  const created = await Optimization.create({
    user: userId,
    resumeId,
    jdId,
    resumeTitle: resume.fileName,
    jdTitle: jd.title || jd.fileName,
    jdCompany: jd.company,
    inputHash,
    result,
  });

  return { ...created.toObject(), cached: false };
}

export async function listOptimizations(userId, { page = 1, limit = 20 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [optimizations, total] = await Promise.all([
    Optimization.find({ user: userId }).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
    Optimization.countDocuments({ user: userId }),
  ]);

  return {
    optimizations,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

export async function getOptimization(userId, id) {
  const optimization = await Optimization.findOne({ _id: id, user: userId }).lean();
  if (!optimization) throw new ApiError(404, "Optimization not found");
  return optimization;
}

export async function deleteOptimization(userId, id) {
  const deleted = await Optimization.findOneAndDelete({ _id: id, user: userId });
  if (!deleted) throw new ApiError(404, "Optimization not found");
  return { deleted: true };
}

/**
 * Regenerate ONE individual suggestion without regenerating the whole resume.
 * Preserves user facts and returns deterministic truthfulness flags/prompts.
 */
export async function regenerateSingleSuggestion(
  userId,
  optimizationId,
  { section, type = "improve-clarity", targetIndex, original = "", currentValue = "", reason = "", userInstruction = "" },
) {
  const optimization = await Optimization.findOne({ _id: optimizationId, user: userId }).lean();
  if (!optimization) throw new ApiError(404, "Optimization not found");

  const [resume, jd] = await Promise.all([
    Resume.findOne({ _id: optimization.resumeId, user: userId }).lean(),
    JobDescription.findOne({ _id: optimization.jdId, user: userId }).lean(),
  ]);
  if (!resume) throw new ApiError(404, "Resume not found");
  if (!jd) throw new ApiError(404, "Job description not found");

  const snap = resumeSnapshot(resume);
  const secLower = (section || "").toLowerCase();
  let targetEntry = null;
  let resolvedOriginal = original;

  if ((secLower === "experience" || secLower === "achievements") && typeof targetIndex === "number") {
    targetEntry = snap.experience?.[targetIndex] ?? null;
    if (!resolvedOriginal && targetEntry) {
      resolvedOriginal = secLower === "achievements" ? targetEntry.achievements || targetEntry.description || "" : targetEntry.description || "";
    }
  } else if (secLower === "projects" && typeof targetIndex === "number") {
    targetEntry = snap.projects?.[targetIndex] ?? null;
    if (!resolvedOriginal && targetEntry) {
      resolvedOriginal = targetEntry.description || "";
    }
  } else if (secLower === "summary" && !resolvedOriginal) {
    resolvedOriginal = snap.summary || "";
  }

  let nextValue = currentValue || resolvedOriginal;
  let nextReason = reason || "Refreshed phrasing based on your verified background";
  let nextPrompt = "";

  try {
    const raw = await geminiService.regenerateSuggestion({
      section,
      type,
      targetEntry,
      original: resolvedOriginal,
      currentValue,
      jd,
      userInstruction,
    });
    if (typeof raw?.value === "string" && raw.value.trim()) {
      nextValue = raw.value.trim();
    }
    if (typeof raw?.reason === "string" && raw.reason.trim()) {
      nextReason = raw.reason.trim();
    }
    if (typeof raw?.missingInfoPrompt === "string" && raw.missingInfoPrompt.trim()) {
      nextPrompt = raw.missingInfoPrompt.trim();
    }
  } catch (err) {
    console.warn(`[optimizer] Single-suggestion regeneration failed (${err.code || err.message}) — returning grounded fallback`);
    nextReason = "AI service unavailable — kept existing grounded phrasing; you can edit manually below.";
  }

  return auditSuggestionTruthfulness(
    {
      type,
      section,
      field: section,
      ...(typeof targetIndex === "number" ? { targetIndex } : {}),
      original: resolvedOriginal,
      value: nextValue,
      reason: nextReason,
      missingInfoPrompt: nextPrompt,
    },
    snap,
  );
}
