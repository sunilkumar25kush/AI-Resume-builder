import { geminiService } from "./ai/gemini.service.js";

/** Strip quotes/fences/markdown that a model may wrap around plain text. */
function cleanText(text) {
  if (typeof text !== "string") return "";
  return text
    .trim()
    .replace(/^```[a-z]*\n?/i, "")
    .replace(/```$/i, "")
    .replace(/^"(.*)"$/s, "$1")
    .trim();
}

/** Skills result: must be an array of non-empty strings (no invention). */
function normalizeSkills(raw, original) {
  const list = Array.isArray(raw) ? raw.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean) : [];
  if (list.length === 0) return original;
  const known = new Set(original.map((skill) => skill.toLowerCase()));
  const reordered = list.filter((skill) => known.has(skill.toLowerCase()));
  if (reordered.length === 0) return original;
  const tail = original.filter((skill) => !reordered.some((r) => r.toLowerCase() === skill.toLowerCase()));
  return [...reordered, ...tail];
}

const METRIC_TOKEN_RE = /(?:\$\s?\d[\d,.]*|\b\d+(?:\.\d+)?%|\b\d+\s*[xX]\b|\b\d{2,}\+?)/g;

function findInventedMetrics(originalText = "", nextText = "") {
  const origSet = new Set((String(originalText).match(METRIC_TOKEN_RE) ?? []).map((m) => m.replace(/\s+/g, "").toLowerCase()));
  const nextMatches = String(nextText).match(METRIC_TOKEN_RE) ?? [];
  return [...new Set(nextMatches.filter((m) => !origSet.has(m.replace(/\s+/g, "").toLowerCase())))];
}

/**
 * Single-section AI assist with truthful audit warnings.
 * Facts (title/company/dates/degree/institution/name/link) always remain verbatim
 * from input; new unverified metrics are surfaced transparently to the user.
 */
export async function assistSectionWithAudit({ section, action, content }) {
  const raw = await geminiService.assistSection({ section, action, content });
  const warnings = [];
  let missingInfoPrompt = "";

  if (section === "skills") {
    const result = normalizeSkills(raw, content);
    return { result, warnings, missingInfoPrompt };
  }

  if (section === "summary") {
    const originalStr = typeof content === "string" ? content : "";
    const result = cleanText(raw) || originalStr;
    const invented = findInventedMetrics(originalStr, result);
    if (invented.length > 0) {
      warnings.push(`Introduced numeric figures (${invented.join(", ")}) not in original summary — verify before accepting.`);
      missingInfoPrompt = "Replace any unverified figures with your real experience metrics.";
    }
    return { result, warnings, missingInfoPrompt };
  }

  // Entry sections: JSON in -> fact-merged entry out (facts preserved verbatim).
  const origDesc = content?.description || "";
  const description = cleanText(raw?.description) || origDesc;
  const invented = findInventedMetrics(origDesc, description);
  if (invented.length > 0) {
    warnings.push(`Introduced numeric figures (${invented.join(", ")}) not found in the original entry — replace with verified metrics.`);
    missingInfoPrompt = "Only accept or edit numbers you can verify from your actual work.";
  } else if (!(origDesc.match(METRIC_TOKEN_RE) ?? []).length) {
    missingInfoPrompt = "No metrics were found in this entry — feel free to add real impact figures manually during review.";
  }

  return {
    result: { ...content, description },
    warnings,
    missingInfoPrompt,
  };
}

/** Backwards-compatible wrapper returning just the result payload. */
export async function assistSection({ section, action, content }) {
  const { result } = await assistSectionWithAudit({ section, action, content });
  return result;
}
