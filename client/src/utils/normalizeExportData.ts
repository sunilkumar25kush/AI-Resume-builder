import type { ParsedResumeData } from "@/types";

export interface NormalizedExportContactItem {
  label: string;
  href?: string;
}

export interface NormalizedExportExperience {
  title: string;
  company: string;
  location: string;
  dates: string;
  bulletsText: string;
  technologies: string;
}

export interface NormalizedExportEducation {
  degree: string;
  institution: string;
  location: string;
  dates: string;
  description: string;
}

export interface NormalizedExportProject {
  name: string;
  technologies: string;
  description: string;
  links: { label: string; url: string }[];
}

export interface NormalizedExportReference {
  name: string;
  role: string;
  contact: string;
}

export interface NormalizedExportResume {
  fullName: string;
  headline: string;
  summary: string;
  contactItems: NormalizedExportContactItem[];
  skills: string[];
  experience: NormalizedExportExperience[];
  education: NormalizedExportEducation[];
  projects: NormalizedExportProject[];
  certifications: string[];
  languages: string[];
  awards: string[];
  coursework: string[];
  customSections: { title: string; content: string }[];
  references: NormalizedExportReference[];
  hiddenSections: string[];
  sectionOrder: string[];
}

export function normalizeExportUrl(raw?: string): string {
  const v = (raw ?? "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v) || /^mailto:|^tel:/i.test(v)) return v;
  return `https://${v.replace(/^www\./i, "")}`;
}

function asText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function formatDateRange(start?: unknown, end?: unknown, dates?: unknown): string {
  const explicit = asText(dates);
  if (explicit) return explicit;
  return [asText(start), asText(end)].filter(Boolean).join(" – ");
}

function formatSkillList(rawSkills: unknown): string[] {
  if (Array.isArray(rawSkills)) {
    return rawSkills
      .map((s) => (typeof s === "string" ? s.trim() : asText((s as Record<string, unknown>)?.name)))
      .filter(Boolean);
  }
  if (rawSkills && typeof rawSkills === "object") {
    const out: string[] = [];
    for (const val of Object.values(rawSkills as Record<string, unknown>)) {
      if (Array.isArray(val)) {
        for (const item of val) {
          const text = asText(item);
          if (text) out.push(text);
        }
      }
    }
    return out;
  }
  return [];
}

function formatCertification(raw: unknown): string {
  if (typeof raw === "string") return raw.trim();
  if (!raw || typeof raw !== "object") return "";
  const obj = raw as Record<string, unknown>;
  return [asText(obj.name || obj.title), asText(obj.issuer), asText(obj.date)].filter(Boolean).join(" — ");
}

function formatLanguage(raw: unknown): string {
  if (typeof raw === "string") return raw.trim();
  if (!raw || typeof raw !== "object") return "";
  const obj = raw as Record<string, unknown>;
  const name = asText(obj.name || obj.language);
  const level = asText(obj.level || obj.proficiency);
  return level ? `${name} (${level})` : name;
}

function formatAward(raw: unknown): string {
  if (typeof raw === "string") return raw.trim();
  if (!raw || typeof raw !== "object") return "";
  const obj = raw as Record<string, unknown>;
  return [asText(obj.title || obj.name), asText(obj.issuer), asText(obj.date), asText(obj.description)]
    .filter(Boolean)
    .join(" — ");
}

/**
 * Normalizes any supported resume payload (flat `ParsedResumeData`, canonical
 * `normalizeResume` output with `personal`, or raw mixed objects) into
 * clean primitives for PDF and DOCX exporters.
 */
export function normalizeExportData(rawInput: ParsedResumeData, fallbackTitle?: string): NormalizedExportResume {
  const raw = (rawInput ?? {}) as unknown as Record<string, unknown>;
  const personal = (raw.personal && typeof raw.personal === "object" ? raw.personal : {}) as Record<string, unknown>;
  const contact = (raw.contact && typeof raw.contact === "object" ? raw.contact : {}) as Record<string, unknown>;

  const fullName =
    asText(personal.fullName) ||
    asText(raw.fullName) ||
    asText(raw.name) ||
    asText(fallbackTitle) ||
    "Your Name";

  const headline = asText(personal.title) || asText(raw.title);
  const summary = asText(raw.summary);

  const email = asText(contact.email || personal.email || raw.email);
  const phone = asText(contact.phone || personal.phone || raw.phone);
  const location = asText(contact.location || personal.location || raw.location);
  const linkedin = asText(contact.linkedin || personal.linkedin || raw.linkedin);
  const linkedinUrl = asText(contact.linkedinUrl || personal.linkedinUrl);
  const github = asText(contact.github || personal.github || raw.github);
  const githubUrl = asText(contact.githubUrl || personal.githubUrl);
  const website = asText(contact.website || personal.website || personal.portfolio || raw.website);
  const websiteUrl = asText(contact.websiteUrl || personal.websiteUrl);
  const customLinksRaw = Array.isArray(contact.customLinks)
    ? contact.customLinks
    : Array.isArray(personal.customLinks)
      ? personal.customLinks
      : Array.isArray(raw.customLinks)
        ? raw.customLinks
        : [];

  const contactItems: NormalizedExportContactItem[] = [];
  if (email) contactItems.push({ label: email, href: `mailto:${email}` });
  if (phone) contactItems.push({ label: phone });
  if (location) contactItems.push({ label: location });
  if (linkedin) {
    contactItems.push({
      label: linkedin,
      href:
        linkedinUrl ||
        normalizeExportUrl(linkedin.includes("linkedin.com") ? linkedin : `https://linkedin.com/in/${linkedin}`),
    });
  }
  if (github) {
    contactItems.push({
      label: github,
      href: githubUrl || normalizeExportUrl(github.includes("github.com") ? github : `https://github.com/${github}`),
    });
  }
  if (website) {
    contactItems.push({ label: website, href: websiteUrl || normalizeExportUrl(website) });
  }
  for (const cl of customLinksRaw) {
    if (cl && typeof cl === "object") {
      const rec = cl as Record<string, unknown>;
      const url = asText(rec.url);
      if (url) contactItems.push({ label: asText(rec.label) || url, href: normalizeExportUrl(url) });
    }
  }

  const experienceRaw = Array.isArray(raw.experience) ? raw.experience : [];
  const experience: NormalizedExportExperience[] = experienceRaw.map((entry) => {
    const e = (entry ?? {}) as Record<string, unknown>;
    const bulletArr = Array.isArray(e.bullets) ? e.bullets.map(asText).filter(Boolean).join("\n") : "";
    const combinedBullets = [bulletArr, asText(e.achievements), asText(e.description)].filter(Boolean).join("\n");
    const tech = Array.isArray(e.technologies) ? e.technologies.map(asText).filter(Boolean).join(", ") : asText(e.technologies);
    return {
      title: asText(e.title || e.role) || "Untitled role",
      company: asText(e.company),
      location: asText(e.location),
      dates: formatDateRange(e.startDate, e.endDate, e.dates),
      bulletsText: combinedBullets,
      technologies: tech,
    };
  });

  const educationRaw = Array.isArray(raw.education) ? raw.education : [];
  const education: NormalizedExportEducation[] = educationRaw.map((entry) => {
    const e = (entry ?? {}) as Record<string, unknown>;
    const gpa = asText(e.gpa);
    const desc = [asText(e.description), gpa ? `GPA: ${gpa}` : ""].filter(Boolean).join("\n");
    return {
      degree: asText(e.degree) || "Untitled degree",
      institution: asText(e.institution),
      location: asText(e.location),
      dates: formatDateRange(e.startDate, e.endDate, e.dates),
      description: desc,
    };
  });

  const projectsRaw = Array.isArray(raw.projects) ? raw.projects : [];
  const projects: NormalizedExportProject[] = projectsRaw.map((entry) => {
    const p = (entry ?? {}) as Record<string, unknown>;
    const techList = Array.isArray(p.techStack)
      ? p.techStack.map(asText).filter(Boolean).join(", ")
      : Array.isArray(p.technologies)
        ? p.technologies.map(asText).filter(Boolean).join(", ")
        : asText(p.technologies);
    const bullets = Array.isArray(p.bullets) ? p.bullets.map(asText).filter(Boolean).join("\n") : "";
    const description = [asText(p.description), bullets].filter(Boolean).join("\n");

    const links: { label: string; url: string }[] = [];
    const seen = new Set<string>();
    const addLink = (label: string, rawUrl: unknown) => {
      const u = asText(rawUrl);
      if (!u || seen.has(u)) return;
      seen.add(u);
      links.push({ label, url: u });
    };
    addLink("Repository", p.link);
    addLink("Live Demo", p.liveDemo);
    addLink("Link", p.url);
    if (Array.isArray(p.links)) {
      for (const l of p.links) {
        if (typeof l === "string") addLink("Link", l);
        else if (l && typeof l === "object") {
          const rec = l as Record<string, unknown>;
          addLink(asText(rec.label) || "Link", rec.url || rec.href);
        }
      }
    }

    return {
      name: asText(p.name) || "Untitled project",
      technologies: techList,
      description,
      links,
    };
  });

  const customRaw = Array.isArray(raw.customSections) ? raw.customSections : [];
  const customSections: { title: string; content: string }[] = [];
  for (const s of customRaw) {
    if (!s || typeof s !== "object") continue;
    const rec = s as Record<string, unknown>;
    const title = asText(rec.title);
    let content = asText(rec.content);
    if (!content && Array.isArray(rec.items)) {
      content = rec.items
        .map((it) => {
          if (typeof it === "string") return it.trim();
          if (!it || typeof it !== "object") return "";
          const item = it as Record<string, unknown>;
          return [asText(item.heading || item.title), asText(item.subheading), asText(item.date), asText(item.description)]
            .filter(Boolean)
            .join(" — ");
        })
        .filter(Boolean)
        .join("\n");
    }
    if (title || content) {
      customSections.push({ title: title || "Additional Section", content });
    }
  }

  const referencesRaw = Array.isArray(raw.references) ? raw.references : [];
  const references: NormalizedExportReference[] = referencesRaw
    .map((r) => {
      if (!r || typeof r !== "object") return null;
      const rec = r as Record<string, unknown>;
      const name = asText(rec.name);
      if (!name) return null;
      const role = asText(rec.position || rec.title);
      const contactStr = asText(rec.contact) || [asText(rec.email), asText(rec.phone)].filter(Boolean).join(" · ");
      return { name, role, contact: contactStr };
    })
    .filter((r): r is NormalizedExportReference => Boolean(r));

  const coursework = Array.isArray(raw.coursework)
    ? raw.coursework.map(asText).filter(Boolean)
    : [];
  const hiddenSections = Array.isArray(raw.hiddenSections)
    ? raw.hiddenSections.map(asText).filter(Boolean)
    : [];
  const defaultOrder = [
    "summary",
    "experience",
    "education",
    "projects",
    "skills",
    "certifications",
    "languages",
    "awards",
    "coursework",
    "customSections",
    "references",
  ];
  const rawOrder = Array.isArray(raw.sectionOrder) ? raw.sectionOrder.map(asText).filter(Boolean) : [];
  const sectionOrder = [...new Set([...rawOrder, ...defaultOrder])];

  return {
    fullName,
    headline,
    summary,
    contactItems,
    skills: formatSkillList(raw.skills),
    experience,
    education,
    projects,
    certifications: (Array.isArray(raw.certifications) ? raw.certifications : []).map(formatCertification).filter(Boolean),
    languages: (Array.isArray(raw.languages) ? raw.languages : []).map(formatLanguage).filter(Boolean),
    awards: (Array.isArray(raw.awards) ? raw.awards : []).map(formatAward).filter(Boolean),
    coursework,
    customSections,
    references,
    hiddenSections,
    sectionOrder,
  };
}
