import { Resume } from "../models/Resume.js";
import { ApiError } from "../utils/ApiError.js";
import { mergeGeneratedData } from "../validations/generation.js";
import { geminiService } from "./ai/gemini.service.js";
import { computeAtsReport } from "./ats.service.js";
import * as resumeService from "./resume.service.js";

const PASSIVE_TO_ACTIVE = [
  [/^\s*responsible\s+for\s+/i, "Managed "],
  [/^\s*duties\s+included\s+/i, "Executed "],
  [/^\s*worked\s+(?:closely\s+)?with\s+/i, "Collaborated with "],
  [/^\s*worked\s+on\s+/i, "Developed "],
  [/^\s*helped\s+(?:to\s+|with\s+)?/i, "Delivered "],
  [/^\s*assisted\s+(?:with\s+|in\s+|on\s+)?/i, "Supported "],
  [/^\s*handled\s+/i, "Coordinated "],
  [/^\s*participated\s+in\s+/i, "Contributed to "],
];

const BUZZWORD_CLEANUP_RE = /\b(hard[- ]working|team player|self[- ]starter|go-getter|detail[- ]oriented|results[- ]driven|results[- ]oriented|passionate|dynamic|fast learner|quick learner|synergy|value-add|various|several tasks)\b/gi;

function deterministicPolishLine(lineText = "") {
  let text = String(lineText ?? "").trim();
  for (const [pattern, replacement] of PASSIVE_TO_ACTIVE) {
    if (pattern.test(text)) {
      text = text.replace(pattern, replacement);
      break;
    }
  }
  text = text
    .replace(/\bI\s+(built|created|developed|designed|led|managed|implemented|improved|worked)\b/gi, "$1")
    .replace(/\b(?:my|our)\s+/gi, "")
    .replace(/\bI\b\s*/g, "")
    .replace(BUZZWORD_CLEANUP_RE, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;])/g, "$1")
    .trim();

  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }
  return text;
}

function deterministicPolishBlock(text = "") {
  if (!text) return "";
  return String(text)
    .split(/\r?\n/)
    .map((line) => {
      const prefixMatch = line.match(/^\s*([-•*▪◦·→‣]|\d+[.)])\s+/);
      const body = prefixMatch ? line.slice(prefixMatch[0].length) : line;
      const cleaned = deterministicPolishLine(body);
      return prefixMatch ? `${prefixMatch[1]} ${cleaned}` : cleaned;
    })
    .filter((l) => l.trim().length > 0)
    .join("\n");
}

function buildFallbackLineSuggestions({ lineText, targetCheckId }) {
  const polished = deterministicPolishLine(lineText);
  const suggestions = [
    {
      text: polished,
      reason: "Uses direct active voice without filler or personal pronouns",
    },
  ];

  if (targetCheckId === "quantify-impact" && !/\d/.test(polished)) {
    const cleanStem = polished.replace(/\.$/, "");
    suggestions.unshift({
      text: `${cleanStem}, improving efficiency by [X%] across [N+] users.`,
      reason: "Adds quantifiable scope — replace [X%] / [N+] with your real numbers",
    });
  }

  if (polished.split(/\s+/).length > 26) {
    const words = polished.split(/\s+/);
    suggestions.push({
      text: `${words.slice(0, 22).join(" ").replace(/[,;]+$/, "")}.`,
      reason: "Shortened to under 22 words for fast recruiter scanning",
    });
  } else {
    suggestions.push({
      text: `Engineered and delivered ${polished.charAt(0).toLowerCase() + polished.slice(1)}`,
      reason: "Highlights technical ownership right at the start of the bullet",
    });
  }

  // Deduplicate identical strings
  const seen = new Set();
  return suggestions.filter((s) => {
    if (!s.text || seen.has(s.text)) return false;
    seen.add(s.text);
    return true;
  });
}

/**
 * Generate 2–3 ATS-optimized rewrite options for a single resume line.
 */
export async function suggestAtsLineRewrites({
  userId,
  resumeId,
  lineText,
  section = "experience",
  entryTitle = "",
  targetCheckId = "",
  targetRole = "",
}) {
  const resume = await Resume.findOne({ _id: resumeId, user: userId }).select("_id").lean();
  if (!resume) throw new ApiError(404, "Resume not found");

  try {
    const raw = await geminiService.rewriteAtsLine({
      lineText,
      section,
      entryTitle,
      targetCheckId,
      targetRole,
    });
    const suggestions = Array.isArray(raw?.suggestions)
      ? raw.suggestions
          .filter((item) => item && typeof item.text === "string" && item.text.trim().length > 0)
          .slice(0, 3)
          .map((item) => ({
            text: item.text.trim(),
            reason: typeof item.reason === "string" && item.reason.trim() ? item.reason.trim() : "Improved ATS impact and clarity",
          }))
      : [];
    if (suggestions.length > 0) {
      return { suggestions };
    }
  } catch (error) {
    console.warn("[atsOptimize] Line rewrite AI fallback:", error?.message);
  }

  return { suggestions: buildFallbackLineSuggestions({ lineText, targetCheckId }) };
}

/**
 * Whole-resume ATS AutoFix: rewrites summary & core bullets while preserving
 * all companies, titles, dates, degrees, and real numbers, switches template
 * to an ATS-safe single-column template if desired, persists a versioned update,
 * and returns the updated resume + recalculated ATS report.
 */
export async function runResumeAtsAutoFix({
  userId,
  resumeId,
  careerLevel = "entry",
  targetTemplate = "classic-ats-executive",
}) {
  const originalResume = await Resume.findOne({ _id: resumeId, user: userId }).select("-filePath -__v").lean();
  if (!originalResume) throw new ApiError(404, "Resume not found");

  const initialReport = computeAtsReport({
    parsedData: originalResume.parsedData ?? {},
    parseStatus: originalResume.status,
    parseError: originalResume.parseError,
    careerLevel,
  });

  const failingChecks = initialReport.rwReport?.whatToFix ?? [];
  const orig = originalResume.parsedData ?? {};

  let aiRaw = null;
  try {
    aiRaw = await geminiService.autoFixResumeAts({
      resume: {
        name: orig.name ?? "",
        title: orig.title ?? "",
        summary: orig.summary ?? "",
        skills: orig.skills ?? [],
        experience: orig.experience ?? [],
        projects: orig.projects ?? [],
      },
      failingChecks: failingChecks.slice(0, 8),
      careerLevel,
    });
  } catch (error) {
    console.warn("[atsOptimize] AutoFix AI fallback:", error?.message);
  }

  // Deterministic post-pass ensures buzzwords / pronouns / passive openers are always cleaned
  const fallbackExperience = (Array.isArray(orig.experience) ? orig.experience : []).map((exp) => ({
    ...exp,
    description: deterministicPolishBlock(exp?.description ?? ""),
  }));
  const fallbackProjects = (Array.isArray(orig.projects) ? orig.projects : []).map((proj) => ({
    ...proj,
    description: deterministicPolishBlock(proj?.description ?? ""),
  }));

  const mergedInput = aiRaw
    ? {
        summary: deterministicPolishLine(aiRaw.summary || orig.summary || ""),
        experience: (Array.isArray(aiRaw.experience) ? aiRaw.experience : fallbackExperience).map((e) => ({
          ...e,
          description: deterministicPolishBlock(e?.description ?? ""),
        })),
        projects: (Array.isArray(aiRaw.projects) ? aiRaw.projects : fallbackProjects).map((p) => ({
          ...p,
          description: deterministicPolishBlock(p?.description ?? ""),
        })),
      }
    : {
        summary: deterministicPolishLine(orig.summary || ""),
        experience: fallbackExperience,
        projects: fallbackProjects,
      };

  const mergedParsedData = mergeGeneratedData(mergedInput, orig);
  if (orig.title) mergedParsedData.title = orig.title;
  if (orig.sectionOrder) mergedParsedData.sectionOrder = orig.sectionOrder;

  const updatedResume = await resumeService.updateResume(userId, resumeId, {
    parsedData: mergedParsedData,
    ...(targetTemplate ? { template: targetTemplate } : {}),
    versionSource: "ai-optimization",
    versionNote: "ATS AutoFix optimization",
  });

  const updatedReport = computeAtsReport({
    parsedData: updatedResume.parsedData ?? {},
    parseStatus: updatedResume.status,
    parseError: updatedResume.parseError,
    careerLevel,
  });

  return {
    originalResume,
    rewrittenResume: updatedResume,
    report: updatedReport,
  };
}
