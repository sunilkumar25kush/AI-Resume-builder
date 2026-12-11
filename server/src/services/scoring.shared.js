/**
 * Shared deterministic normalization and keyword/section matching helpers
 * used by both ATS Scoring (`ats.service.js`) and AI Optimizer (`optimizer.service.js`).
 */

/** Normalize a skill/keyword token (keeps c++, c#, node.js intact while stripping spaces/punctuation). */
export function normalizeToken(value) {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9+#.]/g, "");
}

/**
 * Convert free-form text into BOTH:
 * - normalized continuous phrase string (space-delimited words kept clean)
 * - Set of single normalized word tokens (prevents "Git" matching "GitHub" or "Java" matching "JavaScript")
 */
export function buildSearchCorpus(text) {
  const words = String(text ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s/,-]/g, " ")
    .split(/[\s,/|;()]+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ""))
    .filter(Boolean);

  const normalizedWords = words.map(normalizeToken).filter(Boolean);
  return {
    tokenSet: new Set(normalizedWords),
    phraseText: normalizedWords.join(" "),
  };
}

function matchesKeywordInCorpus(keyword, corpus) {
  const raw = String(keyword ?? "").trim().toLowerCase();
  if (!raw) return false;
  if (/\s/.test(raw)) {
    const normalizedPhrase = raw
      .split(/\s+/)
      .map(normalizeToken)
      .filter(Boolean)
      .join(" ");
    return normalizedPhrase.length > 0 && corpus.phraseText.includes(normalizedPhrase);
  }
  const normalized = normalizeToken(raw);
  return normalized.length > 0 && corpus.tokenSet.has(normalized);
}

function extractResumeSectionTexts(resume) {
  const summaryText = String(resume?.summary ?? "");
  const skillsList = Array.isArray(resume?.skills)
    ? resume.skills.flatMap((s) => (typeof s === "string" ? [s] : Array.isArray(s?.items) ? s.items : []))
    : [];
  const experienceText = (Array.isArray(resume?.experience) ? resume.experience : [])
    .flatMap((exp) => [exp?.title, exp?.company, exp?.description, exp?.achievements, exp?.technologies])
    .filter(Boolean)
    .join(" ");
  const projectsText = (Array.isArray(resume?.projects) ? resume.projects : [])
    .flatMap((proj) => [proj?.name, proj?.description, proj?.technologies])
    .filter(Boolean)
    .join(" ");

  return {
    summaryText,
    skillsList: skillsList.map((s) => String(s).trim()).filter(Boolean),
    experienceText,
    projectsText,
    fullText: [summaryText, ...skillsList, experienceText, projectsText].join(" "),
  };
}

/**
 * Deterministic match metrics & section relevance computed strictly from
 * actual resume content and JD requirements (never fabricated by AI).
 */
export function computeMatchMetrics({ resume = {}, jd = {} }) {
  const sections = extractResumeSectionTexts(resume);
  const fullCorpus = buildSearchCorpus(sections.fullText);
  const summaryCorpus = buildSearchCorpus(sections.summaryText);
  const expCorpus = buildSearchCorpus(sections.experienceText);
  const projCorpus = buildSearchCorpus(sections.projectsText);

  const jdRequiredSkills = (Array.isArray(jd.skills) ? jd.skills : [])
    .map((s) => String(s).trim())
    .filter(Boolean);
  const jdPreferredSkills = (Array.isArray(jd.preferredSkills) ? jd.preferredSkills : [])
    .map((s) => String(s).trim())
    .filter(Boolean);
  const jdAtsKeywords = (Array.isArray(jd.atsKeywords) ? jd.atsKeywords : [])
    .map((k) => String(k).trim())
    .filter(Boolean);

  const resumeSkillSet = new Set(sections.skillsList.map(normalizeToken).filter(Boolean));

  // Skill match: present either in explicit skills list OR anywhere in experience/projects/summary text
  const isSkillMatched = (skill) =>
    resumeSkillSet.has(normalizeToken(skill)) || matchesKeywordInCorpus(skill, fullCorpus);

  const matchedSkills = jdRequiredSkills.filter(isSkillMatched);
  const missingSkills = jdRequiredSkills.filter((skill) => !isSkillMatched(skill));

  // Combined case-insensitive unique keyword pool for keyword density calculation
  const poolMap = new Map();
  for (const kw of [...jdAtsKeywords, ...jdRequiredSkills, ...jdPreferredSkills]) {
    const key = normalizeToken(kw);
    if (key && !poolMap.has(key)) {
      poolMap.set(key, kw);
    }
  }
  const keywordPool = [...poolMap.values()];
  const matchedKeywords = keywordPool.filter((kw) => matchesKeywordInCorpus(kw, fullCorpus));
  const missingKeywords = keywordPool.filter((kw) => !matchesKeywordInCorpus(kw, fullCorpus));

  const matchPercent = jdRequiredSkills.length
    ? Math.round((matchedSkills.length / jdRequiredSkills.length) * 100)
    : keywordPool.length
      ? Math.round((matchedKeywords.length / keywordPool.length) * 100)
      : 0;

  const keywordDensity = keywordPool.length
    ? Math.round((matchedKeywords.length / keywordPool.length) * 100)
    : 0;

  // Section relevance scores against JD keyword pool
  const computeSectionRelevance = (corpus, hasContent) => {
    if (!hasContent) return 0;
    if (keywordPool.length === 0) return 50;
    const hits = keywordPool.filter((kw) => matchesKeywordInCorpus(kw, corpus)).length;
    // Reaching ~35%+ JD keyword coverage in a single section reflects strong alignment
    return Math.min(100, Math.round((hits / Math.max(1, Math.min(keywordPool.length, 8))) * 100));
  };

  const sectionRelevance = {
    summary: computeSectionRelevance(summaryCorpus, Boolean(sections.summaryText.trim())),
    experience: computeSectionRelevance(expCorpus, Boolean(sections.experienceText.trim())),
    projects: computeSectionRelevance(projCorpus, Boolean(sections.projectsText.trim())),
  };

  // Weighted composite JD alignment score
  const sectionAvg = Math.round(
    (sectionRelevance.summary * 0.25 +
      sectionRelevance.experience * 0.5 +
      sectionRelevance.projects * 0.25),
  );
  const atsScore = keywordPool.length
    ? Math.round(0.45 * matchPercent + 0.35 * keywordDensity + 0.2 * sectionAvg)
    : matchPercent;

  return {
    atsScore,
    matchPercent,
    keywordDensity,
    matchedSkills,
    missingSkills,
    matchedKeywords,
    missingKeywords,
    sectionRelevance,
  };
}
