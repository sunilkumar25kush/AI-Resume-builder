import { z } from "zod";

/** POST /api/optimizations body. */
export const runOptimizationSchema = z.object({
  resumeId: z.string().min(1),
  jdId: z.string().min(1),
  forceRefresh: z.boolean().optional().default(false),
});

/** POST /api/optimizations/:id/regenerate-suggestion body. */
export const regenerateSuggestionSchema = z.object({
  section: z.string().trim().min(1).max(100),
  type: z.string().trim().min(1).max(100).default("improve-clarity"),
  targetIndex: z.number().int().min(0).max(100).optional(),
  original: z.string().max(4000).optional().default(""),
  currentValue: z.string().max(4000).optional().default(""),
  reason: z.string().max(500).optional().default(""),
  userInstruction: z.string().max(500).optional().default(""),
});

const stringOrArrayToString = (joiner = "\n") =>
  z.preprocess((val) => {
    if (Array.isArray(val)) {
      return val
        .map((item) =>
          typeof item === "string"
            ? item.trim()
            : typeof item === "object" && item !== null
              ? Object.values(item).join(" ").trim()
              : String(item ?? "").trim(),
        )
        .filter(Boolean)
        .join(joiner);
    }
    return typeof val === "string" ? val : val != null ? String(val) : "";
  }, z.string());

/** One concrete addition the AI recommends (or made) to raise the ATS score. */
const aiChangeSchema = z.object({
  type: z
    .enum([
      "add-skill",
      "add-keyword",
      "add-section",
      "improve-description",
      "improve-summary",
      "improve-experience",
      "improve-project",
      "improve-achievements",
      "improve-clarity",
      "add-technologies",
      "add-project",
    ])
    .catch("add-skill"),
  section: z.string().max(100).default("skills"),
  field: z.string().max(100).default("skills"),
  targetIndex: z.number().int().min(0).max(100).optional(),
  original: stringOrArrayToString("\n").pipe(z.string().max(3000)).optional().default(""),
  value: stringOrArrayToString(", ").pipe(z.string().max(3000)).default(""),
  reason: z.string().max(500).default(""),
  missingInfoPrompt: z.string().max(400).optional().default(""),
  truthFlags: z.array(z.string().max(200)).max(10).optional().default([]),
});

/**
 * Normalizes whatever the AI returned into the guaranteed result shape —
 * a degraded score is still a usable score.
 */
const optimizationResultSchema = z.object({
  atsScore: z.unknown().optional(),
  matchPercent: z.unknown().optional(),
  keywordDensity: z.unknown().optional(),
  missingSkills: z.array(z.string().max(200)).max(50).catch([]),
  matchedSkills: z.array(z.string().max(200)).max(50).catch([]),
  weakBullets: z.array(z.string().max(500)).max(30).catch([]),
  grammarIssues: z.array(z.string().max(500)).max(30).catch([]),
  formattingSuggestions: z.array(z.string().max(500)).max(30).catch([]),
  keywordSuggestions: z.array(z.string().max(200)).max(50).catch([]),
  changes: z.array(aiChangeSchema).max(50).catch([]),
  summary: z.string().max(2000).catch(""),
});

/** Coerce any AI value to an integer clamped to 0-100 (invalid → fallback). */
function clampScore(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n)));
}

/** Pick valid result keys only — ignores stray AI fields. */
export function normalizeResult(raw) {
  const parsed = optimizationResultSchema.parse(raw ?? {});
  const unique = (list) => [
    ...new Set(
      (Array.isArray(list) ? list : [])
        .map((item) => (typeof item === "string" ? item.trim() : String(item ?? "").trim()))
        .filter(Boolean),
    ),
  ];
  return {
    atsScore: clampScore(parsed.atsScore),
    matchPercent: clampScore(parsed.matchPercent),
    keywordDensity: clampScore(parsed.keywordDensity),
    missingSkills: unique(parsed.missingSkills).slice(0, 50),
    matchedSkills: unique(parsed.matchedSkills).slice(0, 50),
    weakBullets: unique(parsed.weakBullets).slice(0, 30),
    grammarIssues: unique(parsed.grammarIssues).slice(0, 30),
    formattingSuggestions: unique(parsed.formattingSuggestions).slice(0, 30),
    keywordSuggestions: unique(parsed.keywordSuggestions).slice(0, 50),
    changes: parsed.changes
      .filter((change) => typeof change.value === "string" && change.value.trim().length > 0)
      .slice(0, 50),
    summary: parsed.summary,
  };
}
