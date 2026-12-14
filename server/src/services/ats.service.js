import { computeMatchMetrics } from "./scoring.shared.js";
import { evaluateResumeWordedChecks } from "./atsChecks.service.js";

const ACTION_VERBS = [
  "led",
  "built",
  "created",
  "developed",
  "designed",
  "managed",
  "implemented",
  "improved",
  "reduced",
  "delivered",
  "optimized",
  "automated",
  "launched",
  "achieved",
  "coordinated",
  "streamlined",
  "architected",
  "engineered",
  "scaled",
];

/**
 * Configurable scoring weights — transparent, reproducible, never fabricated by AI.
 */
export const ATS_SCORING_CONFIG = Object.freeze({
  withJdWeights: Object.freeze({
    jobMatch: 0.4,
    resumeQuality: 0.35,
    parsingCompatibility: 0.25,
  }),
  withoutJdWeights: Object.freeze({
    resumeQuality: 0.6,
    parsingCompatibility: 0.4,
  }),
});

export const ATS_SCORE_DISCLAIMER =
  "Scores measure keyword overlap, section completeness, and parser readability against a configurable deterministic rubric. They are guidance only and do not guarantee ATS pass-through or hiring outcomes.";

function countWords(data) {
  const experienceText = (Array.isArray(data.experience) ? data.experience : [])
    .flatMap((entry) => Object.values(entry ?? {}))
    .join(" ");
  const projectsText = (Array.isArray(data.projects) ? data.projects : [])
    .flatMap((entry) => Object.values(entry ?? {}))
    .join(" ");
  const skillsText = Array.isArray(data.skills)
    ? data.skills.flatMap((s) => (typeof s === "string" ? [s] : s?.items ?? [])).join(" ")
    : "";

  const allText = [data.summary ?? "", skillsText, experienceText, projectsText]
    .join(" ")
    .trim();
  return allText ? allText.split(/\s+/).length : 0;
}

/**
 * Parsing compatibility (0-100): measures extractability, clean structure,
 * essential contact fields, dated entries, and healthy word density.
 */
export function computeParsingCompatibilityScore(parsedData, { status = "parsed", parseError = "" } = {}) {
  const data = parsedData ?? {};
  const contact = data.contact ?? {};
  const experience = Array.isArray(data.experience) ? data.experience : [];
  const education = Array.isArray(data.education) ? data.education : [];
  const skills = Array.isArray(data.skills) ? data.skills : [];
  const totalWords = countWords(data);

  const checks = [
    {
      label: "Clean text extraction",
      ok: status !== "error" && !parseError && totalWords >= 40,
      weight: 25,
      detail: parseError || (totalWords >= 40 ? "Readable structured text extracted" : "Very little readable text detected"),
    },
    {
      label: "Contact email extractable",
      ok: Boolean(contact.email?.trim()),
      weight: 20,
      detail: contact.email?.trim() ? "Email recognized" : "Missing contact email",
    },
    {
      label: "Phone & location extractable",
      ok: Boolean(contact.phone?.trim() || contact.location?.trim()),
      weight: 15,
      detail:
        contact.phone?.trim() && contact.location?.trim()
          ? "Phone and location present"
          : "Add phone and location for ATS contact parsing",
    },
    {
      label: "Standard sections recognized",
      ok: skills.length > 0 && (experience.length > 0 || education.length > 0),
      weight: 20,
      detail: "Standard Skills, Experience, or Education headings detected",
    },
    {
      label: "Structured dates on experience",
      ok: experience.length === 0 || experience.every((entry) => Boolean(entry?.startDate || entry?.endDate)),
      weight: 10,
      detail:
        experience.length === 0
          ? "No experience dates needed yet"
          : "Start/end dates help parsers calculate years of experience",
    },
    {
      label: "Healthy parser word count (80-1500 words)",
      ok: totalWords >= 80 && totalWords <= 1500,
      weight: 10,
      detail: `${totalWords} words extracted`,
    },
  ];

  const earned = checks.reduce((sum, item) => sum + (item.ok ? item.weight : 0), 0);
  const totalWeight = checks.reduce((sum, item) => sum + item.weight, 0);
  return {
    score: Math.round((earned / totalWeight) * 100),
    factors: checks,
    totalWords,
  };
}

/**
 * Deterministic ATS quality & completeness score (0-100) — preserves all 13
 * checklist checks for backward compatibility with AtsCheckPage.
 */
export function computeAtsStructureScore(parsedData) {
  const data = parsedData ?? {};
  const contact = data.contact ?? {};
  const summary = (data.summary ?? "").trim();
  const summaryWords = summary ? summary.split(/\s+/).length : 0;
  const skills = Array.isArray(data.skills) ? data.skills : [];
  const experience = Array.isArray(data.experience) ? data.experience : [];
  const education = Array.isArray(data.education) ? data.education : [];
  const projects = Array.isArray(data.projects) ? data.projects : [];
  const certifications = Array.isArray(data.certifications) ? data.certifications : [];
  const languages = Array.isArray(data.languages) ? data.languages : [];

  const checks = [];
  const add = (label, ok, hint) => checks.push({ label, ok, hint });

  add("Email present", Boolean(contact.email?.trim()), "Add your email address at the top of your resume");
  add("Phone present", Boolean(contact.phone?.trim()), "Add your phone number for recruiter contact");
  add("Location present", Boolean(contact.location?.trim()), "Add your location (City, State / Country)");

  add("Summary of 15+ words", summaryWords >= 15, "Write a 2-3 sentence professional summary (15+ words)");
  add("5+ skills listed", skills.length >= 5, "List at least 5 relevant skills to match target ATS keywords");
  add("Experience section", experience.length > 0, "Add at least one work experience or internship entry");
  add(
    "Dates on every experience",
    experience.length > 0 && experience.every((entry) => entry.startDate || entry.endDate),
    "Include start and end dates for every work experience entry",
  );
  add("Projects section", projects.length > 0, "Add 2+ projects showcasing your practical technical experience");
  add("Education section", education.length > 0, "Add your educational qualifications (degree, institution, dates)");
  add(
    "Quantified results (numbers)",
    [...experience, ...projects].some((entry) => /\d/.test(`${entry.description ?? ""} ${entry.achievements ?? ""}`)),
    "Include quantified impact metrics (e.g. \"40% faster\", \"200+ users\") for higher ATS ranking",
  );
  add(
    "Action verbs in bullets",
    [...experience, ...projects]
      .map((entry) => `${entry.description ?? ""}`)
      .join(" ")
      .toLowerCase()
      .split(/\b/)
      .some((word) => ACTION_VERBS.includes(word)),
    "Start bullet points with strong action verbs (e.g. \"Led\", \"Built\", \"Optimized\")",
  );
  add(
    "Certifications or languages",
    certifications.length > 0 || languages.length > 0,
    "Add relevant certifications or languages to further distinguish your profile",
  );

  const totalWords = countWords(data);
  add(
    "Length ~1-2 pages (300-1200 words)",
    totalWords >= 300 && totalWords <= 1200,
    "Keep resume length focused around 1-2 pages (300-1200 words)",
  );

  const passed = checks.filter((check) => check.ok).length;
  const score = Math.round((passed / checks.length) * 100);
  return { score, checks, totalWords };
}

/**
 * Full explainable ATS report separating:
 * - jobMatchScore (null when no JD is supplied)
 * - resumeQualityScore (structure & content completeness)
 * - parsingCompatibilityScore (extractability & formatting hygiene)
 * Preserves legacy keys (`atsScore`, `structureScore`, `matchPercent`, `keywordDensity`, etc.).
 */
export function computeAtsReport({ parsedData, jd, parseStatus, parseError, careerLevel = "entry" } = {}) {
  const quality = computeAtsStructureScore(parsedData);
  const parsing = computeParsingCompatibilityScore(parsedData, { status: parseStatus, parseError });
  const rwReport = evaluateResumeWordedChecks(parsedData, {
    careerLevel,
    parseStatus,
    parseError,
  });

  let match = null;
  if (jd) {
    match = computeMatchMetrics({ resume: parsedData ?? {}, jd });
  }

  const jobMatchScore = match ? match.atsScore : null;
  const resumeQualityScore = quality.score;
  const parsingCompatibilityScore = parsing.score;

  const atsScore =
    jobMatchScore !== null
      ? Math.round(
          ATS_SCORING_CONFIG.withJdWeights.jobMatch * jobMatchScore +
            ATS_SCORING_CONFIG.withJdWeights.resumeQuality * resumeQualityScore +
            ATS_SCORING_CONFIG.withJdWeights.parsingCompatibility * parsingCompatibilityScore,
        )
      : rwReport.overallScore;

  const jobMatchFactors = match
    ? [
        {
          label: "Required skills coverage",
          score: match.matchPercent,
          weight: 45,
          ok: match.matchPercent >= 60,
          detail: `${match.matchedSkills.length} of ${match.matchedSkills.length + match.missingSkills.length} extracted JD skills matched`,
        },
        {
          label: "Keyword density across sections",
          score: match.keywordDensity,
          weight: 35,
          ok: match.keywordDensity >= 50,
          detail: `${match.matchedKeywords.length} of ${match.matchedKeywords.length + match.missingKeywords.length} JD keywords found`,
        },
        {
          label: "Experience & summary alignment",
          score: Math.round(
            match.sectionRelevance.summary * 0.25 +
              match.sectionRelevance.experience * 0.5 +
              match.sectionRelevance.projects * 0.25,
          ),
          weight: 20,
          ok: match.sectionRelevance.experience >= 40,
          detail: `Summary ${match.sectionRelevance.summary}% · Experience ${match.sectionRelevance.experience}% · Projects ${match.sectionRelevance.projects}%`,
        },
      ]
    : [];

  return {
    atsScore,
    structureScore: quality.score,
    jobMatchScore,
    resumeQualityScore,
    parsingCompatibilityScore,
    matchPercent: match?.matchPercent ?? null,
    keywordDensity: match?.keywordDensity ?? null,
    matchedSkills: match?.matchedSkills ?? [],
    missingSkills: match?.missingSkills ?? [],
    matchedKeywords: match?.matchedKeywords ?? [],
    missingKeywords: match?.missingKeywords ?? [],
    sectionRelevance: match?.sectionRelevance ?? { summary: 0, experience: 0, projects: 0 },
    checklist: quality.checks,
    totalWords: quality.totalWords,
    factors: {
      jobMatch: jobMatchFactors,
      resumeQuality: quality.checks.map((c) => ({
        label: c.label,
        ok: c.ok,
        detail: c.hint,
      })),
      parsingCompatibility: parsing.factors,
    },
    scoringConfig: ATS_SCORING_CONFIG,
    disclaimer: ATS_SCORE_DISCLAIMER,
    rwReport,
  };
}
