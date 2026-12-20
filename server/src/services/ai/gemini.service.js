import { env } from "../../config/env.js";
import { AiError } from "./base.js";
import { extractJson } from "./json.js";
import { withRetry } from "./retry.js";
import {
  assertAiAccessAllowed,
  getAiControlConfig,
  getCurrentAiUserId,
  logAiRequest,
} from "./aiTelemetry.service.js";
import {
  buildAssistPrompt,
  buildAtsAutoFixPrompt,
  buildAtsLineRewritePrompt,
  buildGenerationPrompt,
  buildGithubReadmePrompt,
  buildGithubReadmeAssistPrompt,
  buildJdOnlyPrompt,
  buildOptimizePrompt,
  buildPortfolioExtractionPrompt,
  buildRegenerateSuggestionPrompt,
  buildSuggestPrompt,
} from "./prompts.js";

/**
 * THE single AI service of this application.
 *
 * Every AI feature (resume generation, JD-only generation, optimization,
 * suggestions, section assist, health ping) goes through this class and its
 * singleton `geminiService`. There is no provider switching and no local
 * model — Google Gemini serves everything via the Generative Language API
 * (plain fetch, no SDK).
 *
 * Error handling maps failures to stable AiError codes with actionable
 * messages:
 *   - missing/invalid API key   -> AI_CONFIG
 *   - rate limit (429)          -> AI_RATE_LIMIT
 *   - request timeout           -> AI_TIMEOUT
 *   - empty/unparsable response -> AI_BAD_RESPONSE
 *   - network failure           -> AI_NETWORK
 *   - other 5xx                 -> AI_API
 */
class GeminiService {
  constructor() {
    this.apiKey = env.GEMINI_API_KEY;
    this.model = env.GEMINI_MODEL;
    this.timeoutMs = 35_000;
  }

  isConfigured() {
    return Boolean(this.apiKey);
  }

  /**
   * Raw Gemini call with retry + timeout + error mapping.
   * @param {string} prompt
   * @param {{ json?: boolean, temperature?: number, timeoutMs?: number }} [opts]
   * @returns {Promise<string>} model text
   */
  async generate(
    prompt,
    { json = false, temperature = 0.2, timeoutMs, feature = "resume_generation", userId = null, bypassQuotas = false } = {},
  ) {
    const resolvedUserId = userId || getCurrentAiUserId();
    const cfg = bypassQuotas
      ? { activeModel: this.model }
      : await assertAiAccessAllowed({ userId: resolvedUserId, feature });
    const activeModel = cfg?.activeModel || this.model || env.GEMINI_MODEL || "gemini-2.5-flash";

    if (!this.isConfigured()) {
      void logAiRequest({
        userId: resolvedUserId,
        feature,
        model: activeModel,
        status: "error",
        errorCategory: "AI_CONFIG",
        httpStatus: 500,
        durationMs: 0,
      });
      throw new AiError(
        "GEMINI_API_KEY is not configured — set it in server/.env (local) or the Render environment",
        "AI_CONFIG",
      );
    }

    const effectiveTimeout = timeoutMs ?? this.timeoutMs;
    const startedAt = Date.now();
    let lastUsageMetadata = null;
    let lastHttpStatus = null;

    try {
      const text = await withRetry(
        async (_attempt, signal) => {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(activeModel)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
            const res = await fetch(url, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                  temperature,
                  ...(json ? { responseMimeType: "application/json" } : {}),
                  // Disable thinking budget for speed and to prevent 502 gateway timeouts
                  ...(activeModel.includes("2.5") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
                },
              }),
              signal,
            });
            lastHttpStatus = res.status;

            if (!res.ok) {
              const body = await res.text().catch(() => "");
              console.error(`[ai] Gemini API error HTTP ${res.status}:`, body.slice(0, 150));
              if (res.status === 401 || res.status === 403) {
                throw new AiError(
                  `Gemini rejected the API key (${res.status}) — check GEMINI_API_KEY in the environment`,
                  "AI_CONFIG",
                  { status: res.status },
                );
              }
              if (res.status === 429) {
                throw new AiError(
                  "Gemini rate limit exceeded (429) — wait a minute and try again",
                  "AI_RATE_LIMIT",
                  { status: 429 },
                );
              }
              if (res.status >= 400 && res.status < 500) {
                throw new AiError(
                  `Gemini refused the request (${res.status}): ${body.slice(0, 140)}`,
                  "AI_CONFIG",
                  { status: res.status },
                );
              }
              throw new AiError(`Gemini API failure (${res.status}) — try again`, "AI_API", { status: res.status });
            }

            const data = await res.json();
            lastUsageMetadata = data?.usageMetadata || null;
            const candidate = data?.candidates?.[0];
            const parts = candidate?.content?.parts || [];
            // Filter out internal thought blocks so we always get the actual generated text
            const textParts = parts.filter((p) => typeof p.text === "string" && !p.thought);
            const generatedText = textParts.length > 0 ? textParts.map((p) => p.text).join("") : (parts[0]?.text ?? "");
            if (typeof generatedText !== "string" || !generatedText.trim()) {
              const reason = candidate?.finishReason || data?.promptFeedback?.blockReason || "empty";
              console.warn(`[ai] Gemini returned empty text (finishReason: ${reason})`);
              throw new AiError(`Gemini returned an empty response (${reason}) — try again`, "AI_BAD_RESPONSE", {
                reason,
              });
            }
            return generatedText;
          } catch (error) {
            if (error?.name === "AbortError" || signal?.aborted) {
              throw new AiError(
                `Gemini request timed out after ${Math.round(effectiveTimeout / 1000)}s`,
                "AI_TIMEOUT",
              );
            }
            if (error instanceof TypeError && error.message.includes("fetch")) {
              throw new AiError("Network error reaching Gemini — check connectivity", "AI_NETWORK");
            }
            throw error;
          }
        },
        { attempts: 2, timeoutMs: effectiveTimeout, totalTimeoutMs: 50_000 },
      );

      void logAiRequest({
        userId: resolvedUserId,
        feature,
        model: activeModel,
        status: "success",
        httpStatus: lastHttpStatus || 200,
        durationMs: Date.now() - startedAt,
        usageMetadata: lastUsageMetadata,
      });

      return text;
    } catch (error) {
      void logAiRequest({
        userId: resolvedUserId,
        feature,
        model: activeModel,
        status: "error",
        errorCategory: error?.code || "AI_API",
        httpStatus: error?.details?.status || lastHttpStatus || null,
        durationMs: Date.now() - startedAt,
        usageMetadata: lastUsageMetadata,
      });
      throw error;
    }
  }

  /** Generate a JSON value, parsing provider output robustly. */
  async generateJson(prompt, opts = {}) {
    const text = await this.generate(prompt, { ...opts, json: true });
    return extractJson(text);
  }

  /** Lightweight health check — used by /api/ai/ping and admin diagnostics. */
  async ping({ bypassQuotas = true } = {}) {
    const started = Date.now();
    const cfg = await getAiControlConfig().catch(() => ({ activeModel: this.model }));
    const activeModel = cfg?.activeModel || this.model;
    try {
      const text = await this.generate('Reply with exactly: {"ok":true}', {
        json: true,
        temperature: 0,
        timeoutMs: 30_000,
        feature: "health_ping",
        bypassQuotas,
      });
      return {
        ok: true,
        provider: "gemini",
        model: activeModel,
        latencyMs: Date.now() - started,
        sample: text.slice(0, 80),
      };
    } catch (error) {
      return {
        ok: false,
        provider: "gemini",
        model: activeModel,
        latencyMs: Date.now() - started,
        error: error.message,
      };
    }
  }

  // ------------------------------------------------------------------
  // Domain wrappers — every AI feature calls exactly one of these.
  // Prompts live in prompts.js; DB access + merge/normalize logic stays
  // in the calling domain service.
  // ------------------------------------------------------------------

  /** Rewrite an existing resume against an optional job description. */
  generateResume({ resume, jd = null, targetTitle = "", experienceLevel = "fresher" }) {
    return this.generateJson(buildGenerationPrompt({ resume, jd, targetTitle, experienceLevel }), {
      timeoutMs: 40_000,
      temperature: 0.3,
      feature: jd ? "jd_tailoring" : "resume_generation",
    });
  }

  /** Build a fresh resume from a JD alone (Workflow 1 — no existing resume). */
  analyzeJd({ jd, targetTitle, experienceLevel }) {
    return this.generateJson(buildJdOnlyPrompt({ jd, targetTitle, experienceLevel }), {
      timeoutMs: 40_000,
      temperature: 0.3,
      feature: "resume_generation",
    });
  }

  /** ATS optimization report for a resume + JD pair. */
  optimizeResume({ resume, jd }) {
    return this.generateJson(buildOptimizePrompt({ resume, jd }), {
      timeoutMs: 40_000,
      temperature: 0.2,
      feature: "jd_tailoring",
    });
  }

  /** Regenerate a single suggestion without re-optimizing the whole resume. */
  regenerateSuggestion({ section, type, targetEntry, original, currentValue, jd, userInstruction }) {
    return this.generateJson(
      buildRegenerateSuggestionPrompt({ section, type, targetEntry, original, currentValue, jd, userInstruction }),
      {
        timeoutMs: 25_000,
        temperature: 0.45,
        feature: "ai_suggestions",
      },
    );
  }

  /** Editor-time "what else should I add?" suggestions. */
  generateSuggestions({ resume, jd }) {
    return this.generateJson(buildSuggestPrompt({ resume, jd }), {
      timeoutMs: 40_000,
      temperature: 0.4,
      feature: "ai_suggestions",
    });
  }

  /** Single-section writing assist — returns raw model output (JSON or text). */
  async assistSection({ section, action, content }) {
    const prompt = buildAssistPrompt({ section, action, content });
    if (section === "summary") {
      return this.generate(prompt, { timeoutMs: 35_000, temperature: 0.6, feature: "content_improvement" });
    }
    return this.generateJson(prompt, { timeoutMs: 35_000, temperature: 0.5, feature: "content_improvement" });
  }

  /** Extract structured portfolio draft content from raw resume text. */
  extractPortfolioFromResume({ resumeText }) {
    return this.generateJson(buildPortfolioExtractionPrompt({ resumeText }), {
      timeoutMs: 40_000,
      temperature: 0.1,
      feature: "portfolio_generation",
    });
  }

  /** Generate structured GitHub profile README content via Gemini AI */
  generateGithubReadme({ promptText, resumeText, githubUsername, template, tone }) {
    return this.generateJson(
      buildGithubReadmePrompt({ promptText, resumeText, githubUsername, template, tone }),
      {
        timeoutMs: 45_000,
        temperature: 0.3,
        feature: "readme_generation",
      },
    );
  }

  /** Refine and edit GitHub README sections via Gemini AI */
  assistGithubReadme({ doc, action, instruction }) {
    return this.generateJson(
      buildGithubReadmeAssistPrompt({ doc, action, instruction }),
      {
        timeoutMs: 45_000,
        temperature: 0.3,
        feature: "readme_generation",
      },
    );
  }

  /** Suggest 3 ATS-friendly rewrites for a single resume line or bullet. */
  rewriteAtsLine({ lineText, section, entryTitle, targetCheckId, targetRole }) {
    return this.generateJson(
      buildAtsLineRewritePrompt({ lineText, section, entryTitle, targetCheckId, targetRole }),
      {
        timeoutMs: 30_000,
        temperature: 0.35,
        feature: "content_improvement",
      },
    );
  }

  /** Whole-resume AutoFix rewrite targeting failing ATS & recruiter checks. */
  autoFixResumeAts({ resume, failingChecks, careerLevel }) {
    return this.generateJson(
      buildAtsAutoFixPrompt({ resume, failingChecks, careerLevel }),
      {
        timeoutMs: 45_000,
        temperature: 0.25,
        feature: "content_improvement",
      },
    );
  }
}

/** Singleton — import `geminiService` wherever AI is needed. */
export const geminiService = new GeminiService();
