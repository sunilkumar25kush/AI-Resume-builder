/**
 * Deterministic 17-check Recruiter & ATS Screening Engine modeled on
 * ResumeWorded's core rubric across Impact, Brevity, Style, and Sections & ATS.
 *
 * Weights sum to 100 points total so 10/10 on every criterion yields 100/100,
 * and every failing check exposes exact recoverable points (+X pts) and
 * line-level diagnostics for interactive rewriting and AutoFix.
 */

const CAREER_BENCHMARKS = Object.freeze({
  entry: { label: "Entry-level", words: [350, 675], bullets: [12, 20] },
  mid: { label: "Mid-level", words: [425, 850], bullets: [15, 26] },
  senior: { label: "Senior", words: [500, 1100], bullets: [18, 32] },
});

const STRONG_ACTION_VERBS = new Set([
  "accelerated", "achieved", "architected", "automated", "built", "championed",
  "consolidated", "coordinated", "created", "cut", "delivered", "deployed",
  "designed", "developed", "devised", "directed", "doubled", "drove",
  "eliminated", "enabled", "engineered", "established", "evaluated", "executed",
  "expanded", "expedited", "founded", "generated", "grew", "headed",
  "implemented", "improved", "increased", "initiated", "integrated", "introduced",
  "launched", "led", "managed", "mentored", "migrated", "modernized",
  "negotiated", "optimized", "orchestrated", "overhauled", "pioneered", "planned",
  "produced", "programmed", "rebuilt", "redesigned", "reduced", "refactored",
  "remediated", "resolved", "revamped", "scaled", "secured", "shipped",
  "simplified", "spearheaded", "standardized", "streamlined", "strengthened",
  "structured", "supervised", "transformed", "trimmed", "unified", "upgraded",
]);

const WEAK_OPENER_PATTERNS = [
  /^responsible\s+for\b/i,
  /^duties\s+include[d]?\b/i,
  /^helped\s+(with|to)?\b/i,
  /^assisted\s+(with|in|on)?\b/i,
  /^worked\s+(on|with)\b/i,
  /^handled\b/i,
  /^dealt\s+with\b/i,
  /^participated\s+in\b/i,
  /^tasked\s+with\b/i,
  /^in\s+charge\s+of\b/i,
];

const WEAK_PHRASES_RE = /\b(responsible for|helped to|tried to|worked closely with|assisted with|various|several tasks|day-to-day|and more|etc\.?)\b/i;

const OUTCOME_SIGNAL_RE = /\b(by|resulting in|reducing|improving|increasing|boosting|saving|cutting|enabling|achieving|delivering|scaling|serving|handling|across|for \d+)\b|\d+%|\$\d|\d+x\b/i;

const METRIC_RE = /(?:\$\s?\d[\d,.]*[kmb]?|\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?\s?[xX]\b|\b\d+\+|\b\d{1,3}(?:,\d{3})+|\b\d+\s?(?:users?|clients?|customers?|requests?|ms|sec|seconds?|minutes?|hours?|days?|weeks?|months?|years?|projects?|apps?|apis?|endpoints?|services?|members?|engineers?|students?|laptops?|vendors?|templates?|pages?|files?|records?|tickets?)\b)/i;

const VAGUE_BUZZWORDS = [
  "hard working", "hard-working", "hardworking", "team player", "self starter",
  "self-starter", "go-getter", "detail oriented", "detail-oriented", "results driven",
  "results-driven", "results oriented", "results-oriented", "passionate", "dynamic",
  "fast learner", "quick learner", "motivated", "proactive", "think outside the box",
  "people person", "rockstar", "ninja", "guru",
];

const JARGON_BUZZWORDS = [
  "synergy", "synergize", "best-of-breed", "wheelhouse", "move the needle",
  "paradigm shift", "value-add", "thought leadership", "low-hanging fruit",
  "bandwidth", "circle back",
];

const PERSONAL_PRONOUN_RE = /\b(I|me|my|myself|we|our|ours|ourselves)\b/;

const UNNECESSARY_SECTION_RE = /\b(references available upon request|hobbies|interests|marital status|date of birth|father'?s name|religion|nationality|objective|career objective)\b/i;

const PAST_VERB_ENDINGS_RE = /^(led|built|created|developed|designed|managed|implemented|improved|reduced|delivered|optimized|automated|launched|achieved|coordinated|streamlined|architected|engineered|scaled|migrated|integrated|established|drove|grew|handled|worked|helped|assisted|wrote|ran|made|did)\b/i;

function normalizeCareerLevel(level) {
  if (level === "mid" || level === "junior") return "mid";
  if (level === "senior") return "senior";
  return "entry";
}

function cleanBulletPrefix(line) {
  return String(line ?? "")
    .replace(/^\s*(?:[-•*▪◦·→‣]|\d+[.)])\s+/, "")
    .trim();
}

function countTextWords(text) {
  const trimmed = String(text ?? "").trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/** Extract structured bullets from Experience and Projects (core experience sections). */
export function extractCoreBullets(parsedData) {
  const data = parsedData ?? {};
  const bullets = [];

  const pushLines = (section, entries, titleFn) => {
    const list = Array.isArray(entries) ? entries : [];
    list.forEach((entry, entryIndex) => {
      if (!entry || typeof entry !== "object") return;
      const entryTitle = titleFn(entry);
      const rawText = [entry.description, entry.achievements].filter(Boolean).join("\n").trim();
      if (!rawText) return;
      const lines = rawText
        .split(/\r?\n/)
        .map(cleanBulletPrefix)
        .filter((line) => line.length >= 4);
      lines.forEach((text, bulletIndex) => {
        bullets.push({
          id: `${section}-${entryIndex}-${bulletIndex}`,
          section,
          entryIndex,
          bulletIndex,
          entryTitle,
          entry,
          text,
          wordCount: countTextWords(text),
        });
      });
    });
  };

  pushLines("experience", data.experience, (e) =>
    [e.title, e.company].filter(Boolean).join(" — ") || "Experience",
  );
  pushLines("projects", data.projects, (p) => p.name || "Project");

  return bullets;
}

function extractSummaryLines(parsedData) {
  const summary = String(parsedData?.summary ?? "").trim();
  if (!summary) return [];
  return [
    {
      id: "summary-0",
      section: "summary",
      entryIndex: 0,
      bulletIndex: 0,
      entryTitle: "Professional Summary",
      text: summary,
    },
  ];
}

function scoreStatus(score) {
  if (score === 10) return "pass";
  if (score >= 5) return "warning";
  return "critical";
}

function getTierCopy(overallScore) {
  if (overallScore >= 90) {
    return {
      label: "Exceptional",
      narrative:
        "Your resume scores in the top tier — clear metrics, strong verbs, and clean ATS formatting give recruiters and parsers everything they look for.",
    };
  }
  if (overallScore >= 80) {
    return {
      label: "Strong",
      narrative:
        "A strong foundation with clean ATS readability. Polishing the remaining high-impact items below can push your score into the 90+ tier.",
    };
  }
  if (overallScore >= 60) {
    return {
      label: "Solid",
      narrative:
        "It's a decent start, though a few missing metrics, weak openers, or length gaps are holding your score back. Fixing the top items will lift your score quickly.",
    };
  }
  return {
    label: "Room to grow",
    narrative:
      "It's an okay start, but your resume is weaker than it should be — and that can mean fewer responses from employers. A few of the right fixes can make a big difference quickly — we'll show you what they are.",
  };
}

function countAllWords(parsedData) {
  const data = parsedData ?? {};
  const chunks = [
    data.name ?? "",
    data.title ?? "",
    data.summary ?? "",
    ...(Array.isArray(data.skills)
      ? data.skills.map((s) => (typeof s === "string" ? s : `${s?.category ?? ""} ${(s?.items ?? []).join(" ")}`))
      : []),
    ...(Array.isArray(data.experience) ? data.experience.flatMap((e) => Object.values(e ?? {})) : []),
    ...(Array.isArray(data.education) ? data.education.flatMap((e) => Object.values(e ?? {})) : []),
    ...(Array.isArray(data.projects) ? data.projects.flatMap((p) => Object.values(p ?? {})) : []),
    ...(Array.isArray(data.certifications) ? data.certifications.map((c) => (typeof c === "string" ? c : Object.values(c ?? {}).join(" "))) : []),
  ];
  return countTextWords(chunks.join(" "));
}

/**
 * Compute full ResumeWorded-style 17-check assessment on parsedData.
 */
export function evaluateResumeWordedChecks(
  parsedData,
  { careerLevel = "entry", parseStatus = "parsed", parseError = "" } = {},
) {
  const data = parsedData ?? {};
  const level = normalizeCareerLevel(careerLevel);
  const bench = CAREER_BENCHMARKS[level];
  const bullets = extractCoreBullets(data);
  const summaryLines = extractSummaryLines(data);
  const allTextLines = [...summaryLines, ...bullets];
  const totalWords = countAllWords(data);
  const bulletCount = bullets.length;
  const checks = [];

  const registerCheck = ({
    id,
    title,
    category,
    score,
    maxPoints,
    summary,
    detailQuestion,
    howCalculated = [],
    whatWeVerified = [],
    affectedLines = [],
    benchmark = null,
    fixActionLabel = "Rewrite this line",
    highlightLegend = "",
    commonQuestions = [],
  }) => {
    const clampedScore = Math.max(0, Math.min(10, Math.round(score)));
    const pointsGain =
      clampedScore < 10 ? Math.max(1, Math.round(((10 - clampedScore) / 10) * maxPoints)) : 0;
    checks.push({
      id,
      title,
      category,
      score: clampedScore,
      maxPoints,
      pointsGain,
      status: scoreStatus(clampedScore),
      summary,
      detailQuestion,
      howCalculated,
      whatWeVerified,
      affectedLines,
      benchmark,
      fixActionLabel,
      highlightLegend,
      commonQuestions,
    });
  };

  // ------------------------------------------------------------------
  // 1. IMPACT: Quantify impact (12 pts) — Aim: 75%+ of bullets with numbers
  // ------------------------------------------------------------------
  const quantifiedBullets = bullets.filter((b) => METRIC_RE.test(b.text));
  const unquantifiedBullets = bullets.filter((b) => !METRIC_RE.test(b.text));
  const quantRatio = bulletCount > 0 ? quantifiedBullets.length / bulletCount : 0;
  const quantScore =
    bulletCount === 0 ? 0 : Math.min(10, Math.round((quantRatio / 0.75) * 10));
  registerCheck({
    id: "quantify-impact",
    title: "Quantify impact",
    category: "Impact",
    score: quantScore,
    maxPoints: 12,
    summary:
      bulletCount === 0
        ? "No experience or project bullets found to evaluate"
        : quantScore === 10
          ? `${quantifiedBullets.length} of ${bulletCount} bullets include measurable metrics`
          : `${unquantifiedBullets.length} bullet${unquantifiedBullets.length === 1 ? "" : "s"} have no numbers`,
    detailQuestion:
      "Hiring managers look for numbers, percentages, and scope to gauge the scale of your work. Are your bullets showing measurable outcomes?",
    howCalculated: [
      {
        label: "Bullet points with numbers",
        value: `${quantifiedBullets.length} of ${bulletCount}`,
        target: "aim for: 75%+",
        passed: quantScore === 10,
      },
    ],
    whatWeVerified: [
      {
        label: "Quantified achievements across core bullets",
        ok: quantScore === 10,
        detail: `${quantifiedBullets.length} of ${bulletCount} bullets contain numbers, percentages, or scale indicators.`,
      },
    ],
    affectedLines: unquantifiedBullets.map((b) => ({
      ...b,
      issueNote: "Add scope, count, latency, or outcome metric (without inventing false numbers).",
    })),
    fixActionLabel: "Rewrite this line with numbers",
    highlightLegend: "lines that need a number — click one to fix it",
    commonQuestions: [
      {
        q: "What if I don't have exact revenue or percentage numbers?",
        a: "Quantify scale instead: user count, number of endpoints/components, team size, dataset size, or turnaround time.",
      },
    ],
  });

  // ------------------------------------------------------------------
  // 2. IMPACT: Strong action verbs (9 pts)
  // ------------------------------------------------------------------
  const weakVerbBullets = bullets.filter((b) => {
    const firstWord = b.text.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") ?? "";
    return WEAK_OPENER_PATTERNS.some((re) => re.test(b.text)) || !STRONG_ACTION_VERBS.has(firstWord);
  });
  const strongVerbCount = bulletCount - weakVerbBullets.length;
  const verbScore =
    bulletCount === 0 ? 0 : Math.min(10, Math.round((strongVerbCount / bulletCount) * 10));
  registerCheck({
    id: "action-verbs",
    title: "Strong action verbs",
    category: "Impact",
    score: verbScore,
    maxPoints: 9,
    summary:
      bulletCount === 0
        ? "Add experience or project bullets starting with strong verbs"
        : verbScore === 10
          ? "Every bullet opens with a strong action verb"
          : `${weakVerbBullets.length} bullet${weakVerbBullets.length === 1 ? "" : "s"} open weakly or lack a power verb`,
    detailQuestion:
      "Recruiters scan the first 2 words of each bullet. Strong past-tense action verbs immediately signal ownership instead of passive duties.",
    howCalculated: [
      {
        label: "Bullets opening with strong action verbs",
        value: `${strongVerbCount} of ${bulletCount}`,
        target: "recommended: 100%",
        passed: verbScore === 10,
      },
    ],
    whatWeVerified: [
      {
        label: "No passive openers like 'Responsible for' or 'Helped with'",
        ok: verbScore === 10,
        detail: `${strongVerbCount} of ${bulletCount} bullets start with recognized action verbs.`,
      },
    ],
    affectedLines: weakVerbBullets.map((b) => ({
      ...b,
      issueNote: "Start directly with a strong verb like Engineered, Built, Architected, or Reduced.",
    })),
    fixActionLabel: "Strengthen action verb",
    highlightLegend: "bullets with weak opening verbs",
    commonQuestions: [
      {
        q: "Why avoid 'Responsible for' or 'Worked on'?",
        a: "They describe job duties rather than ownership. Starting with 'Built', 'Led', or 'Automated' puts your contribution first.",
      },
    ],
  });

  // ------------------------------------------------------------------
  // 3. IMPACT: Accomplishment vs. duty depth (9 pts)
  // ------------------------------------------------------------------
  const shallowBullets = bullets.filter((b) => !OUTCOME_SIGNAL_RE.test(b.text) && b.wordCount < 10);
  const deepCount = bulletCount - shallowBullets.length;
  const impactDensityScore =
    bulletCount === 0 ? 0 : Math.min(10, Math.round((deepCount / bulletCount) * 10));
  registerCheck({
    id: "impact-density",
    title: "Accomplishment depth",
    category: "Impact",
    score: impactDensityScore,
    maxPoints: 9,
    summary:
      bulletCount === 0
        ? "No core bullets found to measure accomplishment depth"
        : impactDensityScore === 10
          ? "Bullets clearly connect actions to technical context or outcomes"
          : `${shallowBullets.length} bullet${shallowBullets.length === 1 ? "" : "s"} read like brief duty notes without outcome`,
    detailQuestion:
      "Does each bullet show what you built, how you built it, and why it mattered — rather than just a short task label?",
    howCalculated: [
      {
        label: "Bullets showing context + outcome",
        value: `${deepCount} of ${bulletCount}`,
        target: "aim for: 90%+",
        passed: impactDensityScore === 10,
      },
    ],
    whatWeVerified: [
      {
        label: "Result-oriented accomplishment framing",
        ok: impactDensityScore === 10,
        detail: `${deepCount} of ${bulletCount} bullets include outcomes or clear technical scope.`,
      },
    ],
    affectedLines: shallowBullets.map((b) => ({
      ...b,
      issueNote: "Expand with how you implemented it and the impact it achieved.",
    })),
    fixActionLabel: "Rewrite with outcome",
    highlightLegend: "short duty bullets lacking outcomes",
  });

  // ------------------------------------------------------------------
  // 4. IMPACT: Passive & weak phrasing (7 pts)
  // ------------------------------------------------------------------
  const weakPhraseLines = allTextLines.filter((line) => WEAK_PHRASES_RE.test(line.text));
  const weakPhraseScore =
    allTextLines.length === 0 ? 4 : Math.max(2, 10 - weakPhraseLines.length * 2);
  registerCheck({
    id: "weak-phrasing",
    title: "Passive & vague phrasing",
    category: "Impact",
    score: weakPhraseLines.length === 0 && allTextLines.length > 0 ? 10 : weakPhraseScore,
    maxPoints: 7,
    summary:
      weakPhraseLines.length === 0
        ? "Crisp, direct wording with no vague qualifiers"
        : `${weakPhraseLines.length} line${weakPhraseLines.length === 1 ? "" : "s"} contain vague filler ('various', 'responsible for', 'etc.')`,
    detailQuestion:
      "Vague phrases like 'various tasks', 'worked closely with', or 'etc.' dilute technical credibility during fast recruiter scans.",
    howCalculated: [
      {
        label: "Lines with vague/passive phrasing",
        value: `${weakPhraseLines.length}`,
        target: "target: 0",
        passed: weakPhraseLines.length === 0,
      },
    ],
    whatWeVerified: [
      {
        label: "Zero passive filler phrases",
        ok: weakPhraseLines.length === 0,
        detail: "Direct active phrasing maintained across summary and bullets.",
      },
    ],
    affectedLines: weakPhraseLines.map((line) => ({
      ...line,
      issueNote: "Replace vague phrasing with specific technologies and concrete deliverables.",
    })),
    fixActionLabel: "Sharpen phrasing",
    highlightLegend: "lines with vague or passive phrasing",
  });

  // ------------------------------------------------------------------
  // 5. BREVITY: Length & depth (10 pts)
  // ------------------------------------------------------------------
  const [minWords, maxWords] = bench.words;
  const [minBullets, maxBullets] = bench.bullets;
  const wordsOk = totalWords >= minWords && totalWords <= maxWords;
  const bulletsOk = bulletCount >= minBullets && bulletCount <= maxBullets;
  let lengthScore = 10;
  if (!wordsOk) lengthScore -= totalWords < minWords * 0.6 || totalWords > maxWords * 1.4 ? 4 : 2;
  if (!bulletsOk) lengthScore -= bulletCount < Math.ceil(minBullets * 0.6) ? 3 : 2;
  lengthScore = Math.max(2, lengthScore);
  registerCheck({
    id: "length-depth",
    title: "Length & depth",
    category: "Brevity",
    score: wordsOk && bulletsOk ? 10 : lengthScore,
    maxPoints: 10,
    summary:
      wordsOk && bulletsOk
        ? `Well-balanced ${totalWords} words and ${bulletCount} core bullets`
        : "Your resume isn't the right length or depth",
    detailQuestion:
      `Does your resume give enough technical depth across your sections while staying scannable for ${bench.label.toLowerCase()} roles?`,
    benchmark: {
      metricLabel: `${bench.label} core bullet points`,
      yours: bulletCount,
      idealMin: minBullets,
      idealMax: maxBullets,
      unit: "bullet points",
    },
    howCalculated: [
      {
        label: "Word count",
        value: `${totalWords} words`,
        target: `recommended: ${minWords}–${maxWords} words`,
        passed: wordsOk,
      },
      {
        label: "Bullet points",
        value: `${bulletCount}`,
        target: `recommended: ${minBullets}–${maxBullets} bullet points`,
        passed: bulletsOk,
        note: "Only core experience sections (Experience & Projects) are counted — Skills and Education are excluded.",
      },
    ],
    whatWeVerified: [
      {
        label: `Word count within ${minWords}–${maxWords} words`,
        ok: wordsOk,
        detail: `${totalWords} words detected across your resume.`,
      },
      {
        label: `Bullet depth within ${minBullets}–${maxBullets} core bullets`,
        ok: bulletsOk,
        detail: `${bulletCount} core bullet points detected.`,
      },
    ],
    affectedLines: !bulletsOk && bullets.length > 0 ? bullets.slice(0, 2).map((b) => ({
      ...b,
      issueNote: bulletCount < minBullets ? "Consider adding 1–2 more impact bullets per role/project." : "Trim low-impact bullets to stay concise.",
    })) : [],
    fixActionLabel: "Optimize bullet depth",
    commonQuestions: [
      {
        q: "Which sections count toward the bullet count?",
        a: "Only core experience sections (Work Experience and Projects). Skills, Education, and Certifications are excluded.",
      },
    ],
  });

  // ------------------------------------------------------------------
  // 6. BREVITY: Bullets, not paragraphs (6 pts)
  // ------------------------------------------------------------------
  const paragraphBullets = bullets.filter((b) => b.wordCount > 32 || b.text.length > 220);
  const paraScore = paragraphBullets.length === 0 ? 10 : Math.max(3, 10 - paragraphBullets.length * 2);
  registerCheck({
    id: "bullets-not-paragraphs",
    title: "Bullets, not paragraphs",
    category: "Brevity",
    score: bulletCount === 0 ? 5 : paraScore,
    maxPoints: 6,
    summary:
      paragraphBullets.length === 0
        ? "All bullets are crisp and easy to skim"
        : `${paragraphBullets.length} bullet${paragraphBullets.length === 1 ? " reads" : "s read"} as a block of text`,
    detailQuestion:
      "Recruiters spend ~6 seconds on an initial scan. Long paragraph-style bullets over 2 lines often get skipped completely.",
    howCalculated: [
      {
        label: "Long paragraph-style bullets (>32 words)",
        value: `${paragraphBullets.length}`,
        target: "recommended: 0",
        passed: paragraphBullets.length === 0,
      },
    ],
    whatWeVerified: [
      {
        label: "No oversized paragraph blocks inside experience/projects",
        ok: paragraphBullets.length === 0,
        detail: "Every bullet is under 32 words for fast recruiter skimming.",
      },
    ],
    affectedLines: paragraphBullets.map((b) => ({
      ...b,
      issueNote: `${b.wordCount} words — tighten under 28 words or split into two focused bullets.`,
    })),
    fixActionLabel: "Shorten with AI Rewrite",
    highlightLegend: "paragraphs recruiters will skim",
  });

  // ------------------------------------------------------------------
  // 7. BREVITY: Bullet length & skimmability (5 pts)
  // ------------------------------------------------------------------
  const unskimmableBullets = bullets.filter((b) => b.wordCount < 6 || (b.text.match(/[.!?]\s+[A-Z]/g)?.length ?? 0) >= 2);
  const skimScore =
    bulletCount === 0
      ? 4
      : Math.max(3, Math.round(((bulletCount - unskimmableBullets.length) / bulletCount) * 10));
  registerCheck({
    id: "bullet-conciseness",
    title: "Bullet length & structure",
    category: "Brevity",
    score: skimScore,
    maxPoints: 5,
    summary:
      unskimmableBullets.length === 0 && bulletCount > 0
        ? "Ideal 1-sentence bullet length across sections"
        : `${unskimmableBullets.length} bullet${unskimmableBullets.length === 1 ? "" : "s"} are too short or contain multiple sentences`,
    detailQuestion: "Ideally, each bullet should be a single crisp statement of 8–28 words.",
    howCalculated: [
      {
        label: "Well-sized single-statement bullets",
        value: `${bulletCount - unskimmableBullets.length} of ${bulletCount}`,
        target: "recommended: 90%+",
        passed: skimScore === 10,
      },
    ],
    whatWeVerified: [
      {
        label: "Single-statement bullet formatting",
        ok: skimScore === 10,
        detail: "Bullets avoid multi-sentence run-ons and cryptic fragments.",
      },
    ],
    affectedLines: unskimmableBullets.map((b) => ({
      ...b,
      issueNote: b.wordCount < 6 ? "Too brief — add context and outcome." : "Split multi-sentence bullet into concise single thoughts.",
    })),
    fixActionLabel: "Refine bullet length",
    highlightLegend: "bullets with non-ideal length",
  });

  // ------------------------------------------------------------------
  // 8. STYLE: Buzzwords (6 pts)
  // ------------------------------------------------------------------
  const buzzwordHits = [];
  allTextLines.forEach((line) => {
    const lower = line.text.toLowerCase();
    const vagueFound = VAGUE_BUZZWORDS.filter((bw) => lower.includes(bw));
    const jargonFound = JARGON_BUZZWORDS.filter((bw) => lower.includes(bw));
    const combined = [...vagueFound, ...jargonFound];
    if (combined.length > 0) {
      buzzwordHits.push({
        ...line,
        issueNote: `Found cliché/jargon: ${combined.join(", ")}. Prove it through results instead.`,
      });
    }
  });
  const buzzwordScore = buzzwordHits.length === 0 ? 10 : Math.max(3, 10 - buzzwordHits.length * 3);
  registerCheck({
    id: "buzzwords",
    title: "Buzzwords",
    category: "Style",
    score: buzzwordScore,
    maxPoints: 6,
    summary:
      buzzwordHits.length === 0
        ? "Zero overused clichés or empty corporate buzzwords"
        : `${buzzwordHits.length} line${buzzwordHits.length === 1 ? "" : "s"} include overused buzzwords`,
    detailQuestion:
      "Hiring managers tune out self-described clichés like 'team player' or 'hard working'. Show those traits through concrete achievements instead.",
    howCalculated: [
      {
        label: "Lines containing clichés or business jargon",
        value: `${buzzwordHits.length}`,
        target: "target: 0",
        passed: buzzwordHits.length === 0,
      },
    ],
    whatWeVerified: [
      {
        label: "No overused vague qualities",
        ok: buzzwordHits.length === 0,
        detail: "No phrases like 'hard working', 'self starter', or 'results-driven' found.",
      },
      {
        label: "No unnecessary business jargon",
        ok: buzzwordHits.length === 0,
        detail: "Clean, plain-spoken engineering & impact vocabulary.",
      },
    ],
    affectedLines: buzzwordHits,
    fixActionLabel: "Remove buzzwords",
    highlightLegend: "lines containing vague buzzwords",
  });

  // ------------------------------------------------------------------
  // 9. STYLE: Repetition (5 pts)
  // ------------------------------------------------------------------
  const openerCounts = new Map();
  bullets.forEach((b) => {
    const verb = b.text.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "");
    if (verb && verb.length > 2) {
      openerCounts.set(verb, [...(openerCounts.get(verb) ?? []), b]);
    }
  });
  const repeatedOpenerLines = [];
  const repeatedWords = [];
  for (const [verb, list] of openerCounts.entries()) {
    if (list.length >= 3) {
      repeatedWords.push(`"${verb}" (${list.length}x)`);
      list.slice(1).forEach((item) => {
        repeatedOpenerLines.push({
          ...item,
          issueNote: `Opening verb "${verb}" is repeated ${list.length} times — vary your vocabulary.`,
        });
      });
    }
  }
  const repetitionScore = repeatedWords.length === 0 ? 10 : Math.max(4, 10 - repeatedWords.length * 3);
  registerCheck({
    id: "repetition",
    title: "Repetition",
    category: "Style",
    score: repetitionScore,
    maxPoints: 5,
    summary:
      repeatedWords.length === 0
        ? "Strong action-verb variety across your bullets"
        : `Repeated opening verbs: ${repeatedWords.join(", ")}`,
    detailQuestion:
      "Starting three or more bullets with the same verb ('Built...', 'Built...') makes your resume read mechanically.",
    howCalculated: [
      {
        label: "Overused opening verbs (3+ occurrences)",
        value: `${repeatedWords.length}`,
        target: "target: 0",
        passed: repeatedWords.length === 0,
      },
    ],
    whatWeVerified: [
      {
        label: "Varied action verb vocabulary",
        ok: repeatedWords.length === 0,
        detail: "No opening verb repeated excessively across core bullets.",
      },
    ],
    affectedLines: repeatedOpenerLines,
    fixActionLabel: "Vary opening verb",
    highlightLegend: "bullets with repeated opening verbs",
  });

  // ------------------------------------------------------------------
  // 10. STYLE: Personal pronouns (4 pts)
  // ------------------------------------------------------------------
  const pronounLines = allTextLines.filter((line) => PERSONAL_PRONOUN_RE.test(line.text));
  const pronounScore = pronounLines.length === 0 ? 10 : Math.max(3, 10 - pronounLines.length * 3);
  registerCheck({
    id: "personal-pronouns",
    title: "Personal pronouns",
    category: "Style",
    score: pronounScore,
    maxPoints: 4,
    summary:
      pronounLines.length === 0
        ? "Follows standard implied third-person resume style"
        : `${pronounLines.length} line${pronounLines.length === 1 ? "" : "s"} use first-person pronouns ('I', 'my', 'we')`,
    detailQuestion:
      "Standard ATS resumes drop first-person pronouns ('I built...', 'my team...') in favor of direct action statements ('Built...', 'Collaborated with...').",
    howCalculated: [
      {
        label: "Lines using I / me / my / we / our",
        value: `${pronounLines.length}`,
        target: "target: 0",
        passed: pronounLines.length === 0,
      },
    ],
    whatWeVerified: [
      {
        label: "Implied first-person resume convention",
        ok: pronounLines.length === 0,
        detail: "Zero personal pronouns found across summary or bullets.",
      },
    ],
    affectedLines: pronounLines.map((line) => ({
      ...line,
      issueNote: "Remove 'I', 'my', 'we', or 'our' — lead straight with the verb or noun.",
    })),
    fixActionLabel: "Remove personal pronouns",
    highlightLegend: "lines containing personal pronouns",
  });

  // ------------------------------------------------------------------
  // 11. STYLE: Verb tense consistency (4 pts)
  // ------------------------------------------------------------------
  const experienceList = Array.isArray(data.experience) ? data.experience : [];
  const tenseMismatches = [];
  bullets
    .filter((b) => b.section === "experience")
    .forEach((b) => {
      const end = String(b.entry?.endDate ?? "").trim();
      const isCurrent = /present|current|now/i.test(end);
      const firstWord = b.text.split(/\s+/)[0] ?? "";
      if (!isCurrent && end && /^(manage|build|create|develop|design|implement|lead|optimize|write)\b/i.test(firstWord) && !PAST_VERB_ENDINGS_RE.test(firstWord)) {
        tenseMismatches.push({
          ...b,
          issueNote: `Past role (${end}) opens in present tense "${firstWord}" — switch to past tense.`,
        });
      }
    });
  const tenseScore = tenseMismatches.length === 0 ? 10 : Math.max(4, 10 - tenseMismatches.length * 3);
  registerCheck({
    id: "tense-consistency",
    title: "Verb tense consistency",
    category: "Style",
    score: tenseScore,
    maxPoints: 4,
    summary:
      tenseMismatches.length === 0
        ? "Consistent verb tenses across current and past roles"
        : `${tenseMismatches.length} past-role bullet${tenseMismatches.length === 1 ? "" : "s"} use present tense`,
    detailQuestion: "Past roles should consistently use past-tense verbs while current roles can use present or past tense.",
    howCalculated: [
      {
        label: "Past experience bullets using present tense",
        value: `${tenseMismatches.length}`,
        target: "target: 0",
        passed: tenseMismatches.length === 0,
      },
    ],
    whatWeVerified: [
      {
        label: "Past vs. current role tense alignment",
        ok: tenseMismatches.length === 0,
        detail: "All dated experience entries follow consistent tense conventions.",
      },
    ],
    affectedLines: tenseMismatches,
    fixActionLabel: "Fix verb tense",
  });

  // ------------------------------------------------------------------
  // 12. STYLE: Unnecessary sections (3 pts)
  // ------------------------------------------------------------------
  const customTitles = (Array.isArray(data.customSections) ? data.customSections : [])
    .map((s) => String(s?.title ?? s?.heading ?? "").trim())
    .filter(Boolean);
  const flaggedSections = customTitles.filter((t) => UNNECESSARY_SECTION_RE.test(t));
  const fullBodyText = allTextLines.map((l) => l.text).join(" ");
  const hasReferencesClutter = /references available upon request/i.test(fullBodyText);
  const unnecCount = flaggedSections.length + (hasReferencesClutter ? 1 : 0);
  registerCheck({
    id: "unnecessary-sections",
    title: "Unnecessary sections",
    category: "Style",
    score: unnecCount === 0 ? 10 : Math.max(4, 10 - unnecCount * 4),
    maxPoints: 3,
    summary:
      unnecCount === 0
        ? "Clean focus on high-signal career sections"
        : "Outdated or low-signal sections detected (e.g. Objective, Hobbies, References)",
    detailQuestion: "Does your resume avoid outdated filler like 'References available upon request' or personal hobbies?",
    whatWeVerified: [
      {
        label: "No outdated filler sections or 'References available upon request'",
        ok: unnecCount === 0,
        detail: unnecCount === 0 ? "Only high-value recruiter sections included." : `Flagged: ${[...flaggedSections, hasReferencesClutter ? "References line" : ""].filter(Boolean).join(", ")}`,
      },
    ],
  });

  // ------------------------------------------------------------------
  // 13. SECTIONS & ATS: Contact and personal details (5 pts)
  // ------------------------------------------------------------------
  const contact = data.contact ?? {};
  const hasName = Boolean(String(data.name ?? "").trim());
  const hasEmail = Boolean(String(contact.email ?? "").trim());
  const hasPhone = Boolean(String(contact.phone ?? "").trim());
  const hasLocation = Boolean(String(contact.location ?? "").trim());
  const hasProfileLink = Boolean(
    String(contact.linkedin || contact.github || contact.website || contact.linkedinUrl || contact.githubUrl || "").trim(),
  );
  const contactScoreRaw =
    (hasName ? 2 : 0) + (hasEmail ? 3 : 0) + (hasPhone ? 2 : 0) + (hasLocation ? 1 : 0) + (hasProfileLink ? 2 : 0);
  registerCheck({
    id: "contact-details",
    title: "Contact & personal details",
    category: "Sections & ATS",
    score: contactScoreRaw,
    maxPoints: 5,
    summary:
      contactScoreRaw === 10
        ? "Name, email, phone, location, and profile links are clearly extractable"
        : "Missing key ATS contact details (email, phone, location, or LinkedIn/GitHub)",
    detailQuestion: "Can an ATS parser and recruiter immediately find your email, phone number, location, and portfolio/GitHub?",
    whatWeVerified: [
      { label: "Full Name present", ok: hasName, detail: hasName ? data.name : "Add your full name at top" },
      { label: "Email extractable", ok: hasEmail, detail: hasEmail ? contact.email : "Add a professional email" },
      { label: "Phone extractable", ok: hasPhone, detail: hasPhone ? contact.phone : "Add a reachable phone number" },
      { label: "Location & professional link", ok: hasLocation && hasProfileLink, detail: hasProfileLink ? "Profile link detected" : "Add LinkedIn, GitHub, or portfolio link" },
    ],
  });

  // ------------------------------------------------------------------
  // 14. SECTIONS & ATS: Section completeness (5 pts)
  // ------------------------------------------------------------------
  const hasSummary = countTextWords(data.summary) >= 12;
  const hasSkills = Array.isArray(data.skills) && data.skills.length > 0;
  const hasExpOrProj = experienceList.length > 0 || (Array.isArray(data.projects) && data.projects.length > 0);
  const hasEducation = Array.isArray(data.education) && data.education.length > 0;
  const sectionCount = [hasSummary, hasSkills, hasExpOrProj, hasEducation].filter(Boolean).length;
  registerCheck({
    id: "section-completeness",
    title: "Essential resume sections",
    category: "Sections & ATS",
    score: Math.round((sectionCount / 4) * 10),
    maxPoints: 5,
    summary:
      sectionCount === 4
        ? "All core sections present (Summary, Experience/Projects, Education, Skills)"
        : `Missing ${4 - sectionCount} core resume section${4 - sectionCount === 1 ? "" : "s"}`,
    detailQuestion: "ATS parsers expect standard top-level sections: Summary, Experience/Projects, Education, and Skills.",
    whatWeVerified: [
      { label: "Professional Summary (12+ words)", ok: hasSummary, detail: hasSummary ? "Summary present" : "Add a concise 2–3 line summary" },
      { label: "Experience or Projects", ok: hasExpOrProj, detail: hasExpOrProj ? "Core work/project entries detected" : "Add experience or portfolio projects" },
      { label: "Education", ok: hasEducation, detail: hasEducation ? "Education history present" : "Add your education details" },
      { label: "Skills", ok: hasSkills, detail: hasSkills ? `${data.skills.length} skill entries found` : "Add a dedicated Skills section" },
    ],
  });

  // ------------------------------------------------------------------
  // 15. SECTIONS & ATS: Date formatting & chronology (4 pts)
  // ------------------------------------------------------------------
  const eduList = Array.isArray(data.education) ? data.education : [];
  const datedEntries = [...experienceList, ...eduList];
  const entriesWithDates = datedEntries.filter((e) => Boolean(String(e?.startDate || e?.endDate || "").trim()));
  const dateScore =
    datedEntries.length === 0 ? 5 : Math.round((entriesWithDates.length / datedEntries.length) * 10);
  registerCheck({
    id: "dates-chronology",
    title: "Dates & timeline formatting",
    category: "Sections & ATS",
    score: dateScore,
    maxPoints: 4,
    summary:
      dateScore === 10
        ? "All experience and education entries include clear start/end dates"
        : `${datedEntries.length - entriesWithDates.length} ${datedEntries.length - entriesWithDates.length === 1 ? "entry" : "entries"} missing standard start/end dates`,
    detailQuestion: "ATS systems use start and end dates on every role and degree to calculate years of experience.",
    whatWeVerified: [
      {
        label: "Consistent Month Year / YYYY dates on all entries",
        ok: dateScore === 10,
        detail: `${entriesWithDates.length} of ${datedEntries.length} dated entries have dates.`,
      },
    ],
  });

  // ------------------------------------------------------------------
  // 16. SECTIONS & ATS: Template readability & ATS parsing (3 pts)
  // ------------------------------------------------------------------
  const cleanParse = parseStatus !== "error" && !parseError && totalWords >= 40;
  registerCheck({
    id: "template-readability",
    title: "Template readability",
    category: "Sections & ATS",
    score: cleanParse ? 10 : 4,
    maxPoints: 3,
    summary: cleanParse
      ? "Clean machine-readable text extraction with standard heading hierarchy"
      : parseError || "Low extractable text — check formatting for multi-column/image issues",
    detailQuestion: "Verifies whether automated ATS parsers can extract plain text in logical reading order.",
    whatWeVerified: [
      { label: "Selectable text & clean section parsing", ok: cleanParse, detail: `${totalWords} extractable words recognized cleanly.` },
    ],
  });

  // ------------------------------------------------------------------
  // 17. SECTIONS & ATS: Skills balance & cleanliness (3 pts)
  // ------------------------------------------------------------------
  const skillsCount = Array.isArray(data.skills) ? data.skills.length : 0;
  const skillsBalanced = skillsCount >= 6 && skillsCount <= 30;
  const skillsScore = skillsBalanced ? 10 : skillsCount > 0 ? 6 : 2;
  registerCheck({
    id: "skills-balance",
    title: "Skills depth & organization",
    category: "Sections & ATS",
    score: skillsScore,
    maxPoints: 3,
    summary: skillsBalanced
      ? `${skillsCount} skills listed — clean keyword density without stuffing`
      : skillsCount === 0
        ? "No technical skills listed yet"
        : skillsCount < 6
          ? `Only ${skillsCount} skills listed — add relevant core tools (aim for 8–20)`
          : `${skillsCount} skills listed — consider grouping or trimming low-relevance keywords`,
    detailQuestion: "A focused Skills section (6–30 skills) helps ATS keyword matching without looking like keyword stuffing.",
    whatWeVerified: [
      { label: "Balanced keyword count (6–30 skills)", ok: skillsBalanced, detail: `${skillsCount} skills detected.` },
    ],
  });

  // Aggregate deterministic score (10/10 across all checks = 100/100)
  const earnedTotal = checks.reduce((sum, ch) => sum + (ch.score / 10) * ch.maxPoints, 0);
  const overallScore = Math.max(0, Math.min(100, Math.round(earnedTotal)));
  const totalPointsGain = checks.reduce((sum, ch) => sum + ch.pointsGain, 0);
  const potentialScore = Math.min(99, overallScore + totalPointsGain);
  const tier = getTierCopy(overallScore);

  const whatsWorking = checks.filter((c) => c.score === 10);
  const whatToFix = checks
    .filter((c) => c.score < 10)
    .sort((a, b) => b.pointsGain - a.pointsGain || b.maxPoints - a.maxPoints);

  return {
    overallScore,
    potentialScore,
    totalPointsGain,
    careerLevel: level,
    careerLevelLabel: bench.label,
    tierLabel: tier.label,
    narrative: tier.narrative,
    totalWords,
    coreBulletCount: bulletCount,
    checksCount: checks.length,
    whatsWorking,
    whatToFix,
    allChecks: checks,
    bullets,
  };
}
