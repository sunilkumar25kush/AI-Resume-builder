import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

/**
 * Reliable multi-format resume parser for PDF and DOCX documents.
 *
 * Preserves spatial reading order across multi-column PDFs, HTML/table layouts
 * in DOCX, hyperlinks (annotations + anchors), bullet hierarchies, dates, and
 * unrecognized sections (never silently discarding user information).
 */

const PARSE_TIMEOUT_MS = 15_000;
const MAX_PDF_PAGES = 20;
const MAX_EXTRACTED_CHARS = 120_000;

const SECTION_SYNONYMS = new Map([
  // Summary
  ["summary", "summary"],
  ["profile", "summary"],
  ["objective", "summary"],
  ["professional summary", "summary"],
  ["career summary", "summary"],
  ["executive summary", "summary"],
  ["about", "summary"],
  ["about me", "summary"],
  ["bio", "summary"],

  // Experience
  ["experience", "experience"],
  ["work experience", "experience"],
  ["professional experience", "experience"],
  ["employment history", "experience"],
  ["work history", "experience"],
  ["career history", "experience"],
  ["internships", "experience"],
  ["relevant experience", "experience"],

  // Education
  ["education", "education"],
  ["academic background", "education"],
  ["academics", "education"],
  ["educational background", "education"],
  ["education & training", "education"],
  ["academic qualifications", "education"],

  // Projects
  ["projects", "projects"],
  ["project", "projects"],
  ["personal projects", "projects"],
  ["academic projects", "projects"],
  ["key projects", "projects"],
  ["selected projects", "projects"],
  ["featured projects", "projects"],
  ["open source projects", "projects"],
  ["open source", "projects"],

  // Skills
  ["skills", "skills"],
  ["technical skills", "skills"],
  ["core skills", "skills"],
  ["core competencies", "skills"],
  ["technologies", "skills"],
  ["tech stack", "skills"],
  ["tools & technologies", "skills"],
  ["programming languages", "skills"],
  ["skills & tools", "skills"],

  // Certifications
  ["certifications", "certifications"],
  ["certificates", "certifications"],
  ["licenses & certifications", "certifications"],
  ["certifications & licenses", "certifications"],
  ["courses & certifications", "certifications"],
  ["certifications & courses", "certifications"],
  ["licenses", "certifications"],
  ["credentials", "certifications"],

  // Languages
  ["languages", "languages"],
  ["language proficiency", "languages"],

  // Awards
  ["awards", "awards"],
  ["honors", "awards"],
  ["honors & awards", "awards"],
  ["achievements", "awards"],
  ["accomplishments", "awards"],
  ["scholarships", "awards"],

  // Coursework
  ["coursework", "coursework"],
  ["relevant coursework", "coursework"],
]);

// Known extra sections that should be preserved cleanly inside customSections
const EXTRA_SECTION_TITLES = new Set([
  "publications",
  "volunteering",
  "volunteer experience",
  "activities",
  "extracurricular",
  "extracurricular activities",
  "interests",
  "hobbies",
  "leadership",
  "community",
  "patents",
  "talks",
  "conferences",
  "references",
]);

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]{2,}/g;
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const FULL_OR_BARE_LINK_RE =
  /(?:(?:https?:\/\/|www\.)[^\s<>"')\]]+|(?:linkedin\.com|github\.com)\/[^\s<>"')\]]+)/gi;
const MD_LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi;
const DATE_RE_G =
  /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{4}\b|\b(?:0?[1-9]|1[0-2])\/\d{4}\b|\b(?:19|20)\d{2}\b|\bpresent\b|\bcurrent\b/gi;
const DATE_RE =
  /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{4}\b|\b(?:0?[1-9]|1[0-2])\/\d{4}\b|\b(?:19|20)\d{2}\b|\bpresent\b|\bcurrent\b/i;
const BULLET_LINE_RE = /^\s*(?:[•●▪◦‣–—*]|\d+[.)]|-(?=\s+))\s+/;

function withTimeout(promise, ms, label) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(Object.assign(new Error(`${label} timed out`), { code: "PARSE_TIMEOUT" })),
        ms,
      );
    }),
  ]);
}

function decodeHtmlEntities(str = "") {
  return str
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCharCode(Number.parseInt(h, 16)));
}

function stripTags(html = "") {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, " ")).replace(/[ \t]+/g, " ").trim();
}

/** Public utility preserved for callers such as jdParser & portfolio.service */
export function cleanText(raw = "") {
  return String(raw)
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Internal normalizer preserving `\t` and 2-space column boundaries for structure parsing. */
function cleanTextPreservingColumns(raw = "") {
  return String(raw)
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/\u200b|\ufeff/g, "")
    .split("\n")
    .map((line) => line.replace(/ {3,}/g, "\t").trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeUrl(raw = "") {
  const trimmed = raw.trim().replace(/[),.;]+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizeHeaderKey(line = "") {
  return line
    .trim()
    .replace(/^[*#\s•●\-–—:]+/, "")
    .replace(/[*:\s]+$/, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function canonicalSectionName(line = "") {
  const key = normalizeHeaderKey(line);
  if (!key || key.length > 55) return null;
  if (SECTION_SYNONYMS.has(key)) return SECTION_SYNONYMS.get(key);
  if (EXTRA_SECTION_TITLES.has(key)) return `extra:${key}`;
  // Short ALL-CAPS section titles such as "SELECTED PUBLICATIONS" or "VOLUNTEER WORK"
  const trimmed = line.trim().replace(/[:\s]+$/, "");
  if (
    /^[A-Z][A-Z0-9&/()\-\s]{2,45}$/.test(trimmed) &&
    trimmed.split(/\s+/).length <= 4 &&
    !hasDate(trimmed) &&
    !/@/.test(trimmed)
  ) {
    const mapped = SECTION_SYNONYMS.get(trimmed.toLowerCase());
    return mapped ?? `extra:${trimmed.toLowerCase()}`;
  }
  return null;
}

function looksLikeHeader(line) {
  return canonicalSectionName(line) !== null;
}

function isSkillLine(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 400 || looksLikeHeader(trimmed)) return false;
  if (/[,•·|\t;]/.test(trimmed)) return true;
  if (/^(?:required\s+skills|preferred\s+skills|technical\s+skills|core\s+skills|skills|tech\s+stack|technologies|keywords|tools|languages|frameworks|databases|cloud)\s*:/i.test(trimmed)) {
    return true;
  }
  return BULLET_LINE_RE.test(trimmed) && trimmed.length <= 80;
}

function parseSections(lines) {
  const sections = [{ id: "preamble", rawHeader: "preamble", lines: [] }];
  for (const line of lines) {
    const canonical = canonicalSectionName(line);
    if (canonical) {
      sections.push({
        id: canonical,
        rawHeader: line.trim().replace(/[:\s]+$/, ""),
        lines: [],
      });
    } else {
      sections[sections.length - 1].lines.push(line);
    }
  }
  return sections;
}

export function extractSkills(lines) {
  const skills = [];
  const seen = new Set();

  const addSkill = (rawToken) => {
    const cleaned = rawToken
      .replace(BULLET_LINE_RE, "")
      .replace(/^[:\-–—•·*]+\s*/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (
      cleaned.length > 1 &&
      cleaned.length <= 60 &&
      !/^\d+$/.test(cleaned) &&
      !seen.has(cleaned.toLowerCase())
    ) {
      seen.add(cleaned.toLowerCase());
      skills.push(cleaned);
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (!isSkillLine(trimmed) && !BULLET_LINE_RE.test(trimmed)) {
      // Short standalone tokens inside an explicit skills section (e.g. from tables)
      if (trimmed.length <= 35 && !/[.!?]$/.test(trimmed) && trimmed.split(/\s+/).length <= 4) {
        addSkill(trimmed);
      }
      continue;
    }

    const withoutLabel = trimmed
      .replace(BULLET_LINE_RE, "")
      .replace(
        /^(?:required\s+skills|preferred\s+skills|technical\s+skills|core\s+skills|skills|tech\s+stack|technologies|keywords|tools|languages|frameworks|databases|cloud|backend|frontend|devops|testing)\s*:\s*/i,
        "",
      );

    const tokens = withoutLabel.split(/[,•·|;\t]+/);
    for (const token of tokens) {
      addSkill(token);
    }
  }

  return skills;
}

function hasDate(line = "") {
  DATE_RE_G.lastIndex = 0;
  return DATE_RE_G.test(line);
}

function extractDates(line = "") {
  DATE_RE_G.lastIndex = 0;
  return line.match(DATE_RE_G) ?? [];
}

function isDateOnlyLine(line = "") {
  const trimmed = line.trim();
  return trimmed.length > 0 && trimmed.length < 40 && hasDate(trimmed) && !/[|•·\t]/.test(trimmed);
}

function isBulletLine(line = "") {
  return BULLET_LINE_RE.test(line);
}

function formatBulletLine(line = "") {
  const stripped = line.replace(BULLET_LINE_RE, "").trim();
  return stripped ? `• ${stripped}` : "";
}

function foldDateLines(lines) {
  const folded = [];
  let lastNonEmpty = -1;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !isBulletLine(trimmed) && isDateOnlyLine(trimmed) && lastNonEmpty >= 0) {
      folded[lastNonEmpty] += `\t${trimmed}`;
    } else {
      folded.push(line);
      if (trimmed) lastNonEmpty = folded.length - 1;
    }
  }
  return folded;
}

function mergeDateLines(block) {
  const merged = [];
  for (const line of block) {
    const trimmed = line.trim();
    if (trimmed && !isBulletLine(trimmed) && merged.length && isDateOnlyLine(trimmed)) {
      merged[merged.length - 1] += `\t${trimmed}`;
    } else {
      merged.push(trimmed);
    }
  }
  return merged.filter(Boolean);
}

function isStandaloneLinkOrMetaLine(line = "") {
  const t = line.trim();
  if (!t) return false;
  if (/^\[[^\]]+\]\([^)]+\)$/.test(t)) return true;
  if (/^(?:https?:\/\/|www\.)\S+$/i.test(t)) return true;
  if (/^(?:technologies|tech\s*stack|achievements?|live\s*demo|demo|github|source(?:\s*code)?|repo|links?)\s*[:]/i.test(t)) {
    return true;
  }
  return false;
}

function splitEntryBlocks(lines, kind = "experience") {
  const blocks = [];
  let current = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) {
      // Blank line closes block UNLESS next non-empty line is a bullet or link/metadata continuation
      const nextLine = lines.slice(i + 1).find((l) => l.trim() !== "")?.trim() ?? "";
      if (current.length && nextLine && !isBulletLine(nextLine) && !isStandaloneLinkOrMetaLine(nextLine)) {
        blocks.push(current);
        current = [];
      }
      continue;
    }

    // Even without blank lines, detect an unmistakable new entry header after body bullets
    const prevWasBulletOrBody =
      current.length >= 2 &&
      (isBulletLine(current[current.length - 1]) ||
        (current[current.length - 1].length > 55 && !isStandaloneLinkOrMetaLine(current[current.length - 1])));
    const looksLikeNewHeader =
      !isBulletLine(line) &&
      !isStandaloneLinkOrMetaLine(line) &&
      (hasDate(line) ||
        /\t|\s*[|•·]\s*|\s[—–]\s/.test(line) ||
        (kind === "projects" && (/https?:\/\/|github\.com/i.test(line) || /\[[^\]]+\]\([^)]+\)/.test(line))));

    if (prevWasBulletOrBody && looksLikeNewHeader) {
      blocks.push(current);
      current = [];
    }

    current.push(line);
  }

  if (current.length) blocks.push(current);
  return blocks;
}

function stripMarkdownLinksToText(line = "") {
  return line.replace(MD_LINK_RE, (_m, label, url) => {
    const cleanLabel = label.trim();
    if (!cleanLabel || /^(https?:\/\/|www\.)/i.test(cleanLabel)) return url;
    if (cleanLabel.toLowerCase() === "link") return url;
    return `${cleanLabel} (${url})`;
  });
}

function extractUrlsFromText(text = "") {
  const urls = [];
  let match;
  MD_LINK_RE.lastIndex = 0;
  while ((match = MD_LINK_RE.exec(text)) !== null) {
    urls.push({ label: match[1].trim(), url: normalizeUrl(match[2]) });
  }
  const plainText = text.replace(MD_LINK_RE, " ");
  FULL_OR_BARE_LINK_RE.lastIndex = 0;
  while ((match = FULL_OR_BARE_LINK_RE.exec(plainText)) !== null) {
    const url = normalizeUrl(match[0]);
    if (url) urls.push({ label: "", url });
  }
  return urls;
}

/** Extract a labelled value like "Technologies: React, Node" or "Achievements: …". */
function extractLabelled(lines, labelRe) {
  const index = lines.findIndex((line) => labelRe.test(line));
  if (index === -1) return "";
  return lines[index]
    .replace(labelRe, "")
    .replace(/^[:–—\-–\s]+/, "")
    .trim()
    .slice(0, 1000);
}

function formatBodyDescription(lines) {
  return lines
    .map((line) => {
      const cleaned = stripMarkdownLinksToText(line).trim();
      if (!cleaned) return "";
      return isBulletLine(cleaned) ? formatBulletLine(cleaned) : cleaned;
    })
    .filter(Boolean)
    .join("\n");
}

function parseExperienceBlocks(blocks) {
  return blocks.map((block) => {
    const entry = {
      title: "",
      company: "",
      location: "",
      startDate: "",
      endDate: "",
      description: "",
      achievements: "",
      technologies: "",
    };
    const lines = mergeDateLines(block).map(stripMarkdownLinksToText);
    const headerLine = lines[0] ?? "";
    const secondLine = lines[1] ?? "";
    const dateLineIndex = lines.slice(0, 3).findIndex((l) => !isBulletLine(l) && hasDate(l));
    const dateLine = dateLineIndex >= 0 ? lines[dateLineIndex] : "";

    // Split primary header by tabs, pipes, or em-dash
    const headerCells = headerLine
      .split(/\t+|\s*[|•·]\s*|\s+[—–]\s+/)
      .map((part) => part.replace(DATE_RE_G, "").replace(/\s{2,}/g, " ").replace(/^[-–—,\s]+|[-–—,\s]+$/g, "").trim())
      .filter(Boolean);

    if (headerCells.length >= 2) {
      [entry.title, entry.company] = headerCells;
      if (headerCells.length >= 3) entry.location = headerCells[2];
    } else if (/\s+at\s+/i.test(headerCells[0] ?? "") && !isBulletLine(headerLine)) {
      const [rolePart, companyPart] = headerCells[0].split(/\s+at\s+/i);
      entry.title = rolePart.trim();
      entry.company = companyPart.replace(DATE_RE_G, "").replace(/[|\-–—•·,\s]+$/g, "").trim();
    } else {
      entry.title = headerLine.replace(DATE_RE_G, "").replace(/[|\-–—•·,\s]+$/g, "").trim();
    }

    // Handle 2-line headers: Line 0 = Title, Line 1 = Company | Location | Dates
    let bodyStartIndex = dateLineIndex >= 0 ? dateLineIndex + 1 : 1;
    if (!entry.company && secondLine && !isBulletLine(secondLine) && secondLine.length < 95) {
      const secondCells = secondLine
        .split(/\t+|\s*[|•·]\s*|\s+[—–]\s+/)
        .map((p) => p.replace(DATE_RE_G, "").replace(/^[-–—,\s]+|[-–—,\s]+$/g, "").trim())
        .filter(Boolean);
      if (secondCells.length >= 1) {
        entry.company = secondCells[0];
        if (secondCells.length >= 2 && !entry.location) entry.location = secondCells[1];
        bodyStartIndex = Math.max(bodyStartIndex, 2);
      }
    }

    if (dateLine) {
      const dateParts = extractDates(dateLine);
      if (dateParts.length >= 2) {
        entry.startDate = dateParts[0];
        entry.endDate = dateParts[1];
      } else if (dateParts.length === 1) {
        entry.endDate = /present|current/i.test(dateLine) ? "Present" : dateParts[0];
      }
    }

    const bodyLines = lines
      .slice(bodyStartIndex)
      .filter((line) => !/^(?:achievements?|technolog(?:y|ies)|tech\s*stack)\s*[:]/i.test(line));
    entry.description = formatBodyDescription(bodyLines);
    entry.achievements = extractLabelled(lines, /achievements?\s*[:]/i);
    entry.technologies = extractLabelled(lines, /(?:technolog(?:y|ies)|tech\s*stack)\s*[:]/i);
    return entry;
  });
}

function parseEducationBlocks(blocks) {
  return blocks.map((block) => {
    const entry = { degree: "", institution: "", startDate: "", endDate: "", description: "" };
    const lines = mergeDateLines(block).map(stripMarkdownLinksToText);
    const headerLine = lines[0] ?? "";
    const secondLine = lines[1] ?? "";
    const dateLineIndex = lines.slice(0, 3).findIndex((l) => !isBulletLine(l) && hasDate(l));
    const dateLine = dateLineIndex >= 0 ? lines[dateLineIndex] : "";

    const headerCells = headerLine
      .split(/\t+|\s*[|•·]\s*|\s+[—–]\s+/)
      .map((part) => part.replace(DATE_RE_G, "").replace(/^[-–—,\s]+|[-–—,\s]+$/g, "").trim())
      .filter(Boolean);

    if (headerCells.length >= 2) {
      [entry.degree, entry.institution] = headerCells;
    } else {
      entry.degree = headerLine.replace(DATE_RE_G, "").replace(/[-–—,\s]+$/g, "").trim();
    }

    let bodyStartIndex = dateLineIndex >= 0 ? dateLineIndex + 1 : 1;
    if (!entry.institution && secondLine && !isBulletLine(secondLine) && secondLine.length < 100) {
      const cleanSecond = secondLine
        .replace(DATE_RE_G, "")
        .replace(/^[-–—|,\s]+|[-–—|,\s]+$/g, "")
        .trim();
      if (cleanSecond) {
        entry.institution = cleanSecond;
        bodyStartIndex = Math.max(bodyStartIndex, 2);
      }
    }

    if (dateLine) {
      const dateParts = extractDates(dateLine);
      if (dateParts.length >= 2) {
        entry.startDate = dateParts[0];
        entry.endDate = dateParts[1];
      } else if (dateParts.length === 1) {
        entry.endDate = dateParts[0];
      }
    }

    entry.description = formatBodyDescription(lines.slice(bodyStartIndex));
    return entry;
  });
}

function parseProjectBlocks(blocks) {
  return blocks.map((block) => {
    const entry = { name: "", description: "", link: "", technologies: "", liveDemo: "" };
    const blockUrls = extractUrlsFromText(block.join("\n"));

    const demoPair = blockUrls.find((u) => /demo|live|preview|app|vercel|netlify/i.test(`${u.label} ${u.url}`));
    const repoPair = blockUrls.find((u) => /github\.com|gitlab\.com|bitbucket|repo|source|code/i.test(`${u.label} ${u.url}`));
    if (repoPair) entry.link = repoPair.url;
    else if (blockUrls[0] && blockUrls[0] !== demoPair) entry.link = blockUrls[0].url;
    if (demoPair && demoPair.url !== entry.link) entry.liveDemo = demoPair.url;

    const cleanBlock = block.map((line) =>
      line
        .replace(MD_LINK_RE, (_m, label) => (/^(https?:\/\/|live\s*demo|demo|github|repo|link)$/i.test(label.trim()) ? "" : label.trim()))
        .replace(/https?:\/\/[^\s]+/g, "")
        .replace(/\(\s*\)/g, "")
        .trim(),
    );

    const headerLine = cleanBlock[0] ?? "";
    const headerParts = headerLine.split(/\t+|\s*[|]\s*|\s+[—–]\s+/).map((s) => s.trim()).filter(Boolean);
    entry.name = headerParts[0] || block[0]?.replace(/https?:\/\/[^\s]+/g, "").trim() || "";
    if (!entry.technologies && headerParts.length > 1) {
      entry.technologies = headerParts.slice(1).join(", ");
    }

    const bodyLines = cleanBlock
      .slice(1)
      .filter((line) => line && !/^(?:technolog(?:y|ies)|tech\s*stack|(?:live\s*)?demo|links?|github|source)\s*[:]/i.test(line));
    entry.description = formatBodyDescription(bodyLines);

    if (!entry.technologies) {
      entry.technologies = extractLabelled(cleanBlock, /(?:technolog(?:y|ies)|tech\s*stack)\s*[:]/i);
    }
    if (!entry.liveDemo) {
      const demoLabelled = extractLabelled(block, /(?:live\s*demo|demo)\s*[:]/i);
      const demoUrl = extractUrlsFromText(demoLabelled)[0]?.url;
      if (demoUrl) entry.liveDemo = demoUrl;
    }
    return entry;
  });
}

function extractListSection(lines) {
  const items = [];
  const seen = new Set();
  for (const line of lines) {
    const clean = stripMarkdownLinksToText(line)
      .replace(BULLET_LINE_RE, "")
      .replace(/^[-•*–—:;\s]+/, "")
      .trim();
    if (clean.length > 0 && clean.length <= 240 && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      items.push(clean);
    }
  }
  return items.slice(0, 100);
}

function joinSectionText(lines) {
  return lines
    .map((l) => stripMarkdownLinksToText(l).trim())
    .filter((l) => l && !isSkillLine(l))
    .join(" ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function isContactHeavyLine(line) {
  return (
    EMAIL_RE.test(line) ||
    PHONE_RE.test(line) ||
    FULL_OR_BARE_LINK_RE.test(line) ||
    MD_LINK_RE.test(line)
  );
}

function extractPreambleMetadata(preambleLines) {
  let name = "";
  let headline = "";
  let location = "";
  const leftover = [];

  for (const rawLine of preambleLines) {
    const candidate = stripMarkdownLinksToText(rawLine)
      .split(/\t+/)[0]
      .trim();
    EMAIL_RE.lastIndex = 0;
    PHONE_RE.lastIndex = 0;
    FULL_OR_BARE_LINK_RE.lastIndex = 0;
    MD_LINK_RE.lastIndex = 0;

    if (!candidate) continue;

    if (!name && candidate.length <= 60 && !isContactHeavyLine(candidate) && !hasDate(candidate) && !looksLikeHeader(candidate)) {
      name = candidate;
      continue;
    }

    // Location pattern like "San Francisco, CA", "Bengaluru, India", or "Remote"
    const cleanSegments = rawLine.split(/\t+|\s*[|•·]\s*/).map((s) => s.trim()).filter(Boolean);
    for (const seg of cleanSegments) {
      EMAIL_RE.lastIndex = 0;
      PHONE_RE.lastIndex = 0;
      FULL_OR_BARE_LINK_RE.lastIndex = 0;
      if (isContactHeavyLine(seg)) continue;
      if (!location && (/^[A-Za-z .'-]+,\s*[A-Za-z .'-]{2,}$/.test(seg) || /^remote$/i.test(seg)) && seg.length <= 50) {
        location = seg;
        continue;
      }
      if (!headline && seg !== name && seg.length <= 80 && !hasDate(seg) && !looksLikeHeader(seg)) {
        headline = seg;
        continue;
      }
      if (seg !== name && seg !== headline && seg !== location) {
        leftover.push(seg);
      }
    }
  }

  return { name, headline, location, leftover };
}

/** Normalize raw extracted text into the structured resume shape. */
export function normalizeResumeText(text, meta = {}) {
  const raw = cleanTextPreservingColumns(text);
  if (raw.replace(/\s/g, "").length < 20) {
    throw Object.assign(new Error("Could not find readable content in this file"), { code: "UNREADABLE" });
  }

  const sanitizedForContact = raw.replace(/mailto:/gi, "").replace(/tel:/gi, "");
  const email = sanitizedForContact.match(EMAIL_RE)?.[0] ?? "";
  const phone = sanitizedForContact.match(PHONE_RE)?.[0]?.replace(/\s+/g, " ").trim() ?? "";

  const textUrls = extractUrlsFromText(raw).map((u) => u.url);
  const extraAnnotatedLinks = Array.isArray(meta.extractedLinks)
    ? meta.extractedLinks.map(normalizeUrl).filter(Boolean)
    : [];
  const allLinks = [...new Set([...textUrls, ...extraAnnotatedLinks])];

  const linkedin = allLinks.find((link) => /linkedin\.com/i.test(link)) ?? "";
  const github = allLinks.find((link) => /github\.com/i.test(link)) ?? "";
  const otherLinks = allLinks.filter(
    (link) => link !== linkedin && link !== github && !/^mailto:|^tel:/i.test(link),
  );
  const website = otherLinks[0] ?? "";
  const customLinks = otherLinks.slice(1, 6).map((url, index) => ({
    label: `Portfolio / Link ${index + 1}`,
    url,
  }));

  const sections = parseSections(raw.split("\n"));
  const getSectionLines = (...ids) =>
    sections.filter((s) => ids.includes(s.id)).flatMap((s) => s.lines);

  const summaryLines = getSectionLines("summary");
  const preamble = sections[0]?.lines ?? [];
  const { name, headline, location, leftover } = extractPreambleMetadata(preamble);

  const summary =
    summaryLines.length > 0
      ? joinSectionText(summaryLines)
      : joinSectionText(leftover.filter((line) => line.length > 25));

  const skills = extractSkills(getSectionLines("skills"));
  const experience = parseExperienceBlocks(splitEntryBlocks(foldDateLines(getSectionLines("experience")), "experience"));
  const education = parseEducationBlocks(splitEntryBlocks(foldDateLines(getSectionLines("education")), "education"));
  const projects = parseProjectBlocks(splitEntryBlocks(foldDateLines(getSectionLines("projects")), "projects"));
  const certifications = extractListSection(getSectionLines("certifications"));
  const languages = extractListSection(getSectionLines("languages"));
  const awards = extractListSection(getSectionLines("awards"));
  const coursework = extractListSection(getSectionLines("coursework"));

  // Never silently discard extra/unrecognized sections — store them as Custom Sections
  const customSections = sections
    .filter((s) => s.id.startsWith("extra:") && s.lines.some((l) => l.trim()))
    .map((s) => ({
      title: s.rawHeader.slice(0, 200),
      content: formatBodyDescription(s.lines).slice(0, 10000),
    }))
    .filter((s) => s.content.length > 0);

  if (coursework.length > 0) {
    customSections.unshift({
      title: "Relevant Coursework",
      content: coursework.map((item) => `• ${item}`).join("\n").slice(0, 10000),
    });
  }

  // If zero core sections were parsed despite readable content, preserve text cleanly
  const hasCoreContent =
    Boolean(summary) ||
    skills.length > 0 ||
    experience.length > 0 ||
    education.length > 0 ||
    projects.length > 0 ||
    certifications.length > 0;

  if (!hasCoreContent) {
    customSections.push({
      title: "Imported Resume Content",
      content: raw.replace(/\t+/g, "  ").slice(0, 10000),
    });
  }

  return {
    name,
    title: headline,
    summary,
    contact: {
      email,
      phone,
      location,
      linkedin,
      github,
      website,
      linkedinUrl: linkedin,
      githubUrl: github,
      websiteUrl: website,
      customLinks,
    },
    skills,
    experience,
    education,
    projects,
    certifications,
    languages,
    awards,
    coursework,
    customSections,
  };
}

function buildLineFromItems(lineItems) {
  const sorted = [...lineItems].sort((a, b) => a.x - b.x);
  const parts = [];
  let prevEnd = null;
  const avgWidth =
    sorted.reduce((sum, item) => sum + (item.str.trim() ? item.width / Math.max(1, item.str.length) : 0), 0) /
    Math.max(1, sorted.filter((i) => i.str.trim()).length);
  const tabGap = Math.max(12, (avgWidth || 5) * 3.2);

  for (const item of sorted) {
    if (!item.str) continue;
    if (prevEnd !== null) {
      const gap = item.x - prevEnd;
      if (gap > tabGap && !parts[parts.length - 1]?.endsWith("\t")) {
        parts.push("\t");
      } else if (gap > 1.5 && !parts[parts.length - 1]?.endsWith(" ") && !item.str.startsWith(" ")) {
        parts.push(" ");
      }
    }
    parts.push(item.str);
    prevEnd = item.x + item.width;
  }

  return parts.join("").replace(/[ \t]+$/g, "");
}

function linesToText(lines) {
  const out = [];
  let prevY = null;
  for (const line of lines) {
    if (prevY !== null && line.y - prevY > Math.max(18, line.height * 1.75)) {
      out.push("");
    }
    if (line.text.trim()) {
      out.push(line.text);
      prevY = line.y;
    }
  }
  return out.join("\n");
}

function groupItemsIntoLines(items) {
  const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const rawLines = [];
  for (const item of sorted) {
    const tolerance = Math.max(3.5, item.height * 0.45);
    const matchLine = rawLines.find((l) => Math.abs(l.y - item.y) <= tolerance);
    if (matchLine) {
      matchLine.items.push(item);
    } else {
      rawLines.push({ y: item.y, height: item.height, items: [item] });
    }
  }

  return rawLines
    .map((l) => {
      const text = buildLineFromItems(l.items);
      const nonSpace = l.items.filter((it) => it.str.trim());
      const minX = nonSpace.length ? Math.min(...nonSpace.map((it) => it.x)) : 0;
      const maxX = nonSpace.length ? Math.max(...nonSpace.map((it) => it.x + it.width)) : 0;
      return { y: l.y, height: l.height, text, minX, maxX };
    })
    .filter((l) => l.text.trim() !== "");
}

function detectTwoColumnSplit(items, allLines, pageWidth) {
  if (allLines.length < 8) return null;

  const minPageY = allLines[0]?.y ?? 0;
  const maxPageY = allLines[allLines.length - 1]?.y ?? 800;
  const headerZoneBottomY = minPageY + (maxPageY - minPageY) * 0.28;

  let best = null;
  const startX = pageWidth * 0.26;
  const endX = pageWidth * 0.72;
  const step = Math.max(8, pageWidth * 0.03);

  for (let gx = startX; gx <= endX; gx += step) {
    const topCrossing = allLines.filter(
      (l) => l.y <= headerZoneBottomY && l.minX < gx - 4 && l.maxX > gx + 4,
    );
    const headerMaxY = topCrossing.length ? Math.max(...topCrossing.map((l) => l.y)) : minPageY - 1;

    const bodyItems = items.filter((it) => it.y > headerMaxY + 3 && it.str.trim());
    if (bodyItems.length < 8) continue;

    const leftItems = [];
    const rightItems = [];
    const crossingItems = [];
    for (const it of bodyItems) {
      const end = it.x + it.width;
      if (end <= gx + 6) leftItems.push(it);
      else if (it.x >= gx - 6) rightItems.push(it);
      else crossingItems.push(it);
    }

    if (crossingItems.length > Math.max(2, bodyItems.length * 0.1)) continue;

    const leftLines = groupItemsIntoLines(leftItems);
    const rightLines = groupItemsIntoLines(rightItems);
    if (leftLines.length < 4 || rightLines.length < 4) continue;

    // Safeguard against aligned skills/metadata tables without independent column headers
    const pairedYCount = rightLines.filter((r) => leftLines.some((l) => Math.abs(l.y - r.y) <= 5)).length;
    const hasIndependentSectionHeaders =
      leftLines.some((l) => looksLikeHeader(l.text)) && rightLines.some((l) => looksLikeHeader(l.text));
    if (!hasIndependentSectionHeaders && pairedYCount >= Math.min(leftLines.length, rightLines.length) * 0.85) {
      continue;
    }

    const score = crossingItems.length * 100 - Math.min(leftLines.length, rightLines.length);
    if (!best || score < best.score) {
      best = {
        score,
        headerLines: allLines.filter((l) => l.y <= headerMaxY + 3),
        leftLines,
        rightLines,
      };
    }
  }

  return best;
}

async function extractPdfStructured(buffer) {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  const extractedLinks = new Set();
  let pageCount = 0;
  let multiColumnDetected = false;
  let tablesDetected = false;

  try {
    const doc = await parser.load();
    pageCount = doc.numPages;
    if (!pageCount) {
      throw Object.assign(new Error("Could not find readable pages in this PDF"), { code: "UNREADABLE" });
    }

    const pagesToRead = Math.min(pageCount, MAX_PDF_PAGES);
    const pageTexts = [];

    for (let i = 1; i <= pagesToRead; i += 1) {
      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent({ disableNormalization: false });
      const annotations = (await page.getAnnotations({ intent: "display" })) || [];

      const linkRects = [];
      for (const ann of annotations) {
        if (ann.subtype !== "Link") continue;
        const url = ann.url ?? ann.unsafeUrl;
        if (!url) continue;
        if (!/^mailto:|^tel:/i.test(url)) {
          extractedLinks.add(url);
        }
        if (Array.isArray(ann.rect) && ann.rect.length === 4) {
          const [vx1, vy1, vx2, vy2] = viewport.convertToViewportRectangle(ann.rect);
          linkRects.push({
            url,
            left: Math.min(vx1, vx2) - 4,
            right: Math.max(vx1, vx2) + 4,
            top: Math.min(vy1, vy2) - 4,
            bottom: Math.max(vy1, vy2) + 4,
            annotated: false,
          });
        }
      }

      // Collect positioned items and annotate clickable text links once per annotation
      const items = [];
      for (const item of textContent.items) {
        if (!("str" in item) || !item.str) continue;
        const tm = item.transform;
        const [x, y] = viewport.convertToViewportPoint(tm[4], tm[5]);
        let str = item.str;
        const hit = linkRects.find(
          (r) =>
            !r.annotated &&
            !/^mailto:|^tel:/i.test(r.url) &&
            x + (item.width || 0) * 0.5 >= r.left &&
            x <= r.right &&
            y >= r.top &&
            y <= r.bottom,
        );
        if (hit) {
          hit.annotated = true;
          if (!str.includes("http") && !rHasUrl(str, hit.url)) {
            str = `${str} (${hit.url})`;
          }
        }
        items.push({
          str,
          x,
          y,
          width: Math.max(0, item.width || 0),
          height: Math.max(8, item.height || 10),
        });
      }

      const lines = groupItemsIntoLines(items);
      const split = detectTwoColumnSplit(items, lines, viewport.width);

      if (split) {
        multiColumnDetected = true;
        const sectionsOut = [
          linesToText(split.headerLines),
          linesToText(split.leftLines),
          linesToText(split.rightLines),
        ].filter(Boolean);
        pageTexts.push(sectionsOut.join("\n\n"));
      } else {
        if (lines.filter((l) => l.text.includes("\t")).length >= 4) {
          tablesDetected = true;
        }
        pageTexts.push(linesToText(lines));
      }

      page.cleanup();
    }

    return {
      text: pageTexts.join("\n\n").slice(0, MAX_EXTRACTED_CHARS),
      extractedLinks: [...extractedLinks],
      pageCount,
      multiColumnDetected,
      tablesDetected,
    };
  } finally {
    await parser.destroy().catch(() => { });
  }
}

function rHasUrl(str, url) {
  const bare = url.replace(/^https?:\/\/(www\.)?/i, "").toLowerCase();
  return bare.length > 4 && str.toLowerCase().includes(bare);
}

function docxHtmlToStructuredText(html) {
  const extractedLinks = new Set();
  let tablesDetected = /<table[\s>]/i.test(html);
  let multiColumnDetected = false;

  // Resolve anchor hyperlinks first so anchor labels retain destinations
  let work = html.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href, inner) => {
    const cleanHref = decodeHtmlEntities(href.trim());
    const label = stripTags(inner);
    if (/^mailto:/i.test(cleanHref)) {
      return ` ${cleanHref.replace(/^mailto:/i, "")} `;
    }
    if (/^tel:/i.test(cleanHref)) {
      return ` ${cleanHref.replace(/^tel:/i, "")} `;
    }
    if (/^https?:\/\//i.test(cleanHref) || /linkedin\.com|github\.com/i.test(cleanHref)) {
      extractedLinks.add(cleanHref);
      if (!label || rHasUrl(label, cleanHref)) return ` ${cleanHref} `;
      return ` [${label}](${cleanHref}) `;
    }
    return ` ${label} `;
  });

  // Render DOCX tables thoughtfully: 2-column layout tables read column-by-column;
  // regular row-based tables join cells with `\t`.
  work = work.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_m, tableBody) => {
    const rows = [];
    const rowRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let rMatch;
    while ((rMatch = rowRe.exec(tableBody)) !== null) {
      const cells = [];
      const cellRe = /<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
      let cMatch;
      while ((cMatch = cellRe.exec(rMatch[1])) !== null) {
        const cellText = cMatch[1]
          .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, "\n• $1")
          .replace(/<(?:p|div|h[1-6]|br)\b[^>]*\/?>/gi, "\n")
          .replace(/<\/(?:p|div|h[1-6])>/gi, "\n")
          .replace(/<[^>]+>/g, " ");
        const lines = decodeHtmlEntities(cellText)
          .split("\n")
          .map((l) => l.replace(/[ \t]+/g, " ").trim())
          .filter(Boolean);
        cells.push(lines);
      }
      if (cells.length) rows.push(cells);
    }

    if (!rows.length) return "\n";

    const isLayoutTable =
      rows.length <= 2 &&
      rows.some((r) => r.length >= 2 && r.some((cellLines) => cellLines.length >= 4));

    if (isLayoutTable) {
      multiColumnDetected = true;
      const cols = [];
      const maxCols = Math.max(...rows.map((r) => r.length));
      for (let c = 0; c < maxCols; c += 1) {
        const colLines = rows.flatMap((r) => r[c] ?? []);
        if (colLines.length) cols.push(colLines.join("\n"));
      }
      return `\n\n${cols.join("\n\n")}\n\n`;
    }

    return `\n${rows
      .map((cells) => cells.map((cellLines) => cellLines.join(" ")).filter(Boolean).join("\t"))
      .filter(Boolean)
      .join("\n")}\n\n`;
  });

  // Preserve headings, bullets, and single-newline paragraph boundaries
  work = work
    .replace(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi, (_m, inner) => `\n\n${stripTags(inner)}\n`)
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner) => `\n• ${stripTags(inner)}`)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|ul|ol)>/gi, "\n")
    .replace(/<(?:p|div|ul|ol)\b[^>]*>/gi, "")
    .replace(/<[^>]+>/g, " ");

  const text = decodeHtmlEntities(work)
    .split("\n")
    .map((line) => line.replace(/ +/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .slice(0, MAX_EXTRACTED_CHARS);

  return { text, extractedLinks: [...extractedLinks], tablesDetected, multiColumnDetected };
}

async function extractDocxStructured(buffer) {
  const [htmlRes, rawRes] = await Promise.all([
    mammoth.convertToHtml({ buffer }),
    mammoth.extractRawText({ buffer }).catch(() => ({ value: "" })),
  ]);

  const htmlParsed = docxHtmlToStructuredText(htmlRes?.value || "");
  const text = htmlParsed.text.trim().length >= 20 ? htmlParsed.text : (rawRes?.value || "").slice(0, MAX_EXTRACTED_CHARS);

  return {
    text,
    extractedLinks: htmlParsed.extractedLinks,
    pageCount: 1,
    multiColumnDetected: htmlParsed.multiColumnDetected,
    tablesDetected: htmlParsed.tablesDetected,
  };
}

/** Extract raw/structured text from a buffer based on MIME type (backwards-compatible). */
export async function extractText(buffer, mimeType) {
  if (mimeType === "application/pdf") {
    const out = await withTimeout(extractPdfStructured(buffer), PARSE_TIMEOUT_MS, "PDF parsing");
    return out.text;
  }
  if (mimeType === "text/plain" || mimeType === "text") {
    return buffer.toString("utf8").slice(0, MAX_EXTRACTED_CHARS);
  }
  const out = await withTimeout(extractDocxStructured(buffer), PARSE_TIMEOUT_MS, "DOCX parsing");
  return out.text;
}

/**
 * Full Phase 6 document pipeline: extracts text, layout hints, and hyperlinks,
 * normalizes into the unified resume model, and produces user-facing warnings
 * whenever uncertain or complex structures are encountered.
 */
export async function parseResumeDocument(buffer, mimeType) {
  if (!buffer || buffer.length === 0) {
    throw Object.assign(new Error("Uploaded file is empty — please select a valid resume"), { code: "UNREADABLE" });
  }

  let extracted;
  try {
    if (mimeType === "application/pdf") {
      extracted = await withTimeout(extractPdfStructured(buffer), PARSE_TIMEOUT_MS, "PDF parsing");
    } else if (mimeType === "text/plain" || mimeType === "text") {
      extracted = {
        text: buffer.toString("utf8").slice(0, MAX_EXTRACTED_CHARS),
        extractedLinks: [],
        pageCount: 1,
        multiColumnDetected: false,
        tablesDetected: false,
      };
    } else {
      extracted = await withTimeout(extractDocxStructured(buffer), PARSE_TIMEOUT_MS, "DOCX parsing");
    }
  } catch (err) {
    const msg = String(err?.message || "").toLowerCase();
    if (msg.includes("password") || msg.includes("encrypted")) {
      throw Object.assign(
        new Error("This PDF is password-protected or encrypted. Please upload an unlocked copy."),
        { code: "UNREADABLE" },
      );
    }
    if (err?.code === "PARSE_TIMEOUT") {
      throw Object.assign(
        new Error("Resume parsing timed out because the document is unusually complex or malformed."),
        { code: "UNREADABLE" },
      );
    }
    throw err;
  }

  const parsedData = normalizeResumeText(extracted.text, {
    extractedLinks: extracted.extractedLinks,
  });

  const parseWarnings = [];

  if (extracted.pageCount > MAX_PDF_PAGES) {
    parseWarnings.push(
      `This document has ${extracted.pageCount} pages; only the first ${MAX_PDF_PAGES} pages were processed.`,
    );
  }
  if (extracted.multiColumnDetected) {
    parseWarnings.push(
      "Multi-column layout detected — reading order was automatically reassembled. Please verify section sequencing below.",
    );
  }
  if (extracted.tablesDetected) {
    parseWarnings.push(
      "Tabular layout detected — please verify column alignment for dates, skills, and titles.",
    );
  }

  const hasStandardSections =
    parsedData.experience.length > 0 ||
    parsedData.education.length > 0 ||
    parsedData.projects.length > 0 ||
    parsedData.skills.length > 0 ||
    Boolean(parsedData.summary);

  if (!hasStandardSections) {
    parseWarnings.push(
      "Standard section headings could not be reliably detected. Full extracted text has been preserved under Custom Sections so nothing is lost.",
    );
  } else {
    if (!parsedData.name) {
      parseWarnings.push("Could not confidently detect your name — please fill it in below.");
    }
    if (!parsedData.contact.email && !parsedData.contact.phone) {
      parseWarnings.push("No email or phone number was detected — please verify your contact details.");
    }
    if (parsedData.experience.length === 0 && parsedData.projects.length === 0) {
      parseWarnings.push("No Work Experience or Project blocks were detected — you can add or paste them below.");
    }
    if (parsedData.skills.length === 0) {
      parseWarnings.push("No Technical Skills section was detected — add your key skills before exporting or running ATS.");
    }
  }

  const incompleteExperience = parsedData.experience.some((e) => !e.title || (!e.company && !e.startDate && !e.endDate));
  if (incompleteExperience) {
    parseWarnings.push("Some experience entries have missing company names or dates — please review them.");
  }

  const parseMeta = {
    format: mimeType === "application/pdf" ? "pdf" : "docx",
    pageCount: extracted.pageCount,
    multiColumnDetected: extracted.multiColumnDetected,
    tablesDetected: extracted.tablesDetected,
    extractedLinksCount: extracted.extractedLinks.length,
    preservedCustomSections: parsedData.customSections.length,
    confidence:
      !hasStandardSections || incompleteExperience || !parsedData.name
        ? parsedData.customSections.length > 0 && !hasStandardSections
          ? "low"
          : "medium"
        : "high",
  };

  return { parsedData, parseWarnings, parseMeta };
}
