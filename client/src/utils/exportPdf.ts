import { createElement, type ReactElement } from "react";
import type * as PdfRendererModule from "@react-pdf/renderer";

import { useTemplatesStore } from "@/stores/templates";
import { resolveExportStyle } from "@/utils/exportStyles";
import { normalizeExportData, normalizeExportUrl } from "@/utils/normalizeExportData";
import type { ParsedResumeData, ResumeCustomization, ResumeTemplate } from "@/types";

interface ResumePdfProps {
  data: ParsedResumeData;
  template: ResumeTemplate;
  title?: string;
  customization?: ResumeCustomization;
  atsMode?: boolean;
}

function bulletLines(text: string | undefined): string[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^[•●▪◦‣–—*-]\s+/, "").trim())
    .filter(Boolean);
}

function parsePt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const num = Number.parseFloat(String(raw).replace(/[^0-9.+-]/g, ""));
  if (!Number.isFinite(num) || num <= 5 || num > 24) return fallback;
  return num;
}

/**
 * Reliable template-aware PDF builder supporting ALL 10 visual templates plus
 * strict single-column ATS-friendly mode (`atsMode: true`).
 * Preserves font family, accents, margins, sectionOrder, bullets, and clickable <Link>s.
 */
export function createResumePdfElement(
  renderer: typeof PdfRendererModule,
  { data, template, title, customization, atsMode = false }: ResumePdfProps,
): ReactElement {
  const { Document, Link, Page, StyleSheet, Text, View } = renderer;
  const h = createElement;

  const resolved = atsMode
    ? { baseRendererId: "classic-ats-executive", defaultTheme: { accentColor: "#000000", fontSize: "13px" } }
    : useTemplatesStore.getState().resolveResumeRenderer(template);
  const canonicalId = atsMode ? "classic-ats-executive" : resolved.baseRendererId;
  const style = resolveExportStyle(
    canonicalId,
    atsMode ? "#000000" : customization?.accentColor || resolved.defaultTheme.accentColor,
  );
  const bodySize = atsMode ? 10 : parsePt(customization?.baseFontSize || customization?.fontSize, style.bodySize);
  const headingSize = Math.max(bodySize + 1, style.headingSize);

  const isLeftNavySidebar = !atsMode && canonicalId === "navy-sidebar-timeline";
  const isRightLightSidebar = !atsMode && canonicalId === "right-sidebar-light";
  const isBanner = !atsMode && canonicalId === "banner-header";
  const isCreative = !atsMode && canonicalId === "creative-blocks";
  const isGoldElegant = !atsMode && canonicalId === "elegant-serif-gold";
  const isSplitTimeline = !atsMode && canonicalId === "photo-header-split-timeline";
  const isSidebar = isLeftNavySidebar || isRightLightSidebar;

  const padH = customization?.leftRightMargin ? Math.min(48, Math.max(20, Math.round(Number.parseFloat(customization.leftRightMargin) * 2.2) || 32)) : 32;
  const padV = customization?.topBottomMargin ? Math.min(44, Math.max(20, Math.round(Number.parseFloat(customization.topBottomMargin) * 2.2) || 30)) : 30;
  const centered = atsMode ? true : customization?.headerLayout === "center" ? true : customization?.headerLayout === "left" ? false : Boolean(style.centered);

  const styles = StyleSheet.create({
    page: {
      paddingTop: isSidebar || isBanner ? 0 : padV,
      paddingBottom: padV,
      paddingHorizontal: isSidebar || isBanner ? 0 : padH,
      fontFamily: atsMode ? "Helvetica" : style.pdfFont,
      fontSize: bodySize,
      color: "#111827",
      lineHeight: 1.35,
    },
    header: {
      marginBottom: 10,
      ...(centered ? { alignItems: "center" as const, textAlign: "center" as const } : {}),
      ...(canonicalId === "classic-ats-executive" ? { borderBottomWidth: 1.5, borderBottomColor: "#111827", paddingBottom: 6 } : {}),
      ...(isGoldElegant ? { borderBottomWidth: 1, borderBottomColor: style.accent, paddingBottom: 8 } : {}),
    },
    bannerHeader: {
      backgroundColor: style.accent,
      paddingHorizontal: 30,
      paddingVertical: 20,
      marginBottom: 12,
    },
    bannerName: { fontSize: headingSize + 9, fontWeight: "bold" as const, color: "#ffffff" },
    bannerTitle: { fontSize: bodySize + 1, color: "#e2e8f0", marginTop: 2 },
    bannerContactRow: { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: 8, marginTop: 6 },
    bannerContactText: { fontSize: bodySize - 1, color: "#f8fafc", textDecoration: "none" as const },
    bodyWrap: { paddingHorizontal: isBanner ? padH : 0 },
    name: {
      fontSize: headingSize + 8,
      fontFamily: atsMode ? "Helvetica" : style.pdfFont,
      fontWeight: "bold" as const,
      color: isCreative || isRightLightSidebar ? style.accent : "#111827",
      ...(canonicalId === "classic-ats-executive" || canonicalId === "dense-analyst-serif" ? { textTransform: "uppercase" as const, letterSpacing: 1 } : {}),
    },
    headline: { marginTop: 2, fontSize: bodySize + 0.5, color: "#4b5563" },
    contactRow: {
      marginTop: 4,
      flexDirection: "row" as const,
      flexWrap: "wrap" as const,
      gap: 6,
      ...(centered ? { justifyContent: "center" as const } : {}),
    },
    contactItem: { fontSize: bodySize - 1, color: "#374151" },
    contactLink: { fontSize: bodySize - 1, color: atsMode ? "#111827" : style.accent, textDecoration: "underline" as const },
    heading: {
      marginTop: 10,
      marginBottom: 4,
      fontSize: headingSize,
      fontWeight: "bold" as const,
      color: atsMode ? "#111827" : isCreative ? "#ffffff" : style.accent,
      ...(isCreative
        ? {
            backgroundColor: style.accent,
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 6,
            alignSelf: "flex-start" as const,
          }
        : {}),
      ...(isBanner
        ? { borderLeftWidth: 3, borderLeftColor: style.accent, paddingLeft: 6 }
        : canonicalId.includes("classic") || isGoldElegant || canonicalId === "dense-analyst-serif" || atsMode
          ? { borderBottomWidth: 0.75, borderBottomColor: atsMode ? "#111827" : style.accent, paddingBottom: 2 }
          : {}),
      textTransform: "uppercase" as const,
      letterSpacing: 0.5,
    },
    row: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "baseline" as const, gap: 6 },
    splitRow: { flexDirection: "row" as const, gap: 10 },
    splitLeft: { width: "28%" },
    splitRight: { flex: 1 },
    title: { fontWeight: "bold" as const, fontSize: bodySize + 0.5 },
    techInline: { color: "#4b5563", fontSize: bodySize - 0.5 },
    meta: { color: "#4b5563", fontSize: bodySize - 0.5 },
    dates: { color: atsMode ? "#111827" : "#6b7280", fontSize: bodySize - 1 },
    entry: { marginBottom: 6 },
    bulletRow: { flexDirection: "row" as const, marginTop: 1.5 },
    bulletMark: { width: 10, color: atsMode ? "#111827" : style.accent },
    bulletText: { flex: 1, color: atsMode ? "#111827" : "#374151" },
    paragraph: { marginTop: 1.5, color: atsMode ? "#111827" : "#374151" },
    inlineList: { marginTop: 1.5, color: atsMode ? "#111827" : "#374151" },
    link: { color: atsMode ? "#111827" : style.accent, fontSize: bodySize - 1, marginTop: 1.5, textDecoration: "underline" as const },
    /* Sidebar templates */
    sidebarBody: { flexDirection: "row" as const, alignItems: "stretch" as const, minHeight: "100%" },
    navySideCol: { width: "33%", backgroundColor: style.accent, color: "#ffffff", paddingHorizontal: 16, paddingVertical: 22 },
    navyMainCol: { flex: 1, paddingHorizontal: 22, paddingVertical: 22, minWidth: 0 },
    lightMainCol: { width: "68%", paddingHorizontal: 22, paddingVertical: 22, minWidth: 0 },
    lightSideCol: { width: "32%", backgroundColor: "#F3F4F6", paddingHorizontal: 16, paddingVertical: 22 },
    navySideHeading: {
      marginTop: 10,
      marginBottom: 4,
      fontSize: headingSize - 1,
      fontWeight: "bold" as const,
      color: "#ffffff",
      borderBottomWidth: 0.5,
      borderBottomColor: "#94a3b8",
      paddingBottom: 2,
      textTransform: "uppercase" as const,
    },
    navySideText: { color: "#e2e8f0", fontSize: bodySize - 0.8, marginBottom: 2.5 },
    navySideLink: { color: "#ffffff", fontSize: bodySize - 0.8, marginBottom: 2.5, textDecoration: "underline" as const },
    lightSideHeading: {
      marginTop: 10,
      marginBottom: 4,
      fontSize: headingSize - 1,
      fontWeight: "bold" as const,
      color: style.accent,
      borderBottomWidth: 0.75,
      borderBottomColor: style.accent,
      paddingBottom: 2,
      textTransform: "uppercase" as const,
    },
    lightSideText: { color: "#374151", fontSize: bodySize - 0.8, marginBottom: 2.5 },
    lightSideLink: { color: style.accent, fontSize: bodySize - 0.8, marginBottom: 2.5, textDecoration: "underline" as const },
  });

  const norm = normalizeExportData(data, title);
  const hidden = (key: string) => norm.hiddenSections.includes(key);
  const fullName = norm.fullName;
  const contactItems = norm.contactItems;

  const bulletList = (text: string | undefined, keyPrefix: string) =>
    bulletLines(text).map((line, i) =>
      h(View, { key: `${keyPrefix}-b${i}`, style: styles.bulletRow }, [
        h(Text, { key: "m", style: styles.bulletMark }, "•"),
        h(Text, { key: "t", style: styles.bulletText }, line),
      ]),
    );

  const richText = (text: string | undefined, keyPrefix: string) => {
    const items = bulletLines(text);
    if (items.length === 0) return null;
    if (items.length === 1 && !/^[•●▪◦‣–—*-]\s+/.test((text ?? "").trim())) {
      return h(Text, { key: `${keyPrefix}-p`, style: styles.paragraph }, items[0]);
    }
    return bulletList(items.join("\n"), keyPrefix);
  };

  type PdfTextStyle = { fontSize?: number; color?: string; textDecoration?: "underline" | "none"; marginBottom?: number };
  const renderContactItems = (linkStyle: PdfTextStyle, textStyle: PdfTextStyle) =>
    contactItems.map((item, idx) => {
      const node = item.href
        ? h(Link, { key: `c-${idx}`, src: item.href, style: linkStyle }, item.label)
        : h(Text, { key: `c-${idx}`, style: textStyle }, item.label);
      return node;
    });

  const sectionMap: Record<string, ReactElement | null> = {
    summary:
      !hidden("summary") && norm.summary
        ? h(View, { key: "summary", wrap: false }, [
            h(Text, { key: "h", style: styles.heading }, "Summary"),
            h(Text, { key: "b", style: styles.paragraph }, norm.summary),
          ])
        : null,

    skills:
      !hidden("skills") && norm.skills.length > 0
        ? h(View, { key: "skills", wrap: false }, [
            h(Text, { key: "h", style: styles.heading }, "Skills"),
            h(Text, { key: "l", style: styles.inlineList }, norm.skills.join(atsMode ? ", " : " · ")),
          ])
        : null,

    experience:
      !hidden("experience") && norm.experience.length > 0
        ? h(View, { key: "experience" }, [
            h(Text, { key: "h", style: styles.heading }, "Experience"),
            ...norm.experience.map((entry, i) => {
              if (isSplitTimeline) {
                return h(View, { key: i, style: [styles.entry, styles.splitRow], wrap: false }, [
                  h(View, { key: "left", style: styles.splitLeft }, [
                    entry.dates ? h(Text, { key: "d", style: styles.dates }, entry.dates) : null,
                    entry.company ? h(Text, { key: "c", style: styles.meta }, entry.company) : null,
                  ]),
                  h(View, { key: "right", style: styles.splitRight }, [
                    h(Text, { key: "t", style: styles.title }, entry.title),
                    ...bulletList(entry.bulletsText, `exp${i}`),
                    entry.technologies
                      ? h(Text, { key: "tech", style: styles.meta }, `Technologies: ${entry.technologies}`)
                      : null,
                  ]),
                ]);
              }
              return h(View, { key: i, style: styles.entry, wrap: false }, [
                h(View, { key: "row", style: styles.row }, [
                  h(Text, { key: "t", style: styles.title }, entry.title),
                  entry.dates ? h(Text, { key: "d", style: styles.dates }, entry.dates) : null,
                ]),
                [entry.company, entry.location].filter(Boolean).length > 0
                  ? h(Text, { key: "m", style: styles.meta }, [entry.company, entry.location].filter(Boolean).join(" · "))
                  : null,
                ...bulletList(entry.bulletsText, `exp${i}`),
                entry.technologies
                  ? h(Text, { key: "t2", style: styles.meta }, `Technologies: ${entry.technologies}`)
                  : null,
              ]);
            }),
          ])
        : null,

    education:
      !hidden("education") && norm.education.length > 0
        ? h(View, { key: "education" }, [
            h(Text, { key: "h", style: styles.heading }, "Education"),
            ...norm.education.map((entry, i) =>
              h(View, { key: i, style: styles.entry, wrap: false }, [
                h(View, { key: "row", style: styles.row }, [
                  h(Text, { key: "t", style: styles.title }, entry.degree),
                  entry.dates ? h(Text, { key: "d", style: styles.dates }, entry.dates) : null,
                ]),
                [entry.institution, entry.location].filter(Boolean).length > 0
                  ? h(Text, { key: "m", style: styles.meta }, [entry.institution, entry.location].filter(Boolean).join(" · "))
                  : null,
                richText(entry.description, `edu${i}`),
              ]),
            ),
          ])
        : null,

    projects:
      !hidden("projects") && norm.projects.length > 0
        ? h(View, { key: "projects" }, [
            h(Text, { key: "h", style: styles.heading }, "Projects"),
            ...norm.projects.map((entry, i) =>
              h(View, { key: i, style: styles.entry, wrap: false }, [
                h(Text, { key: "t", style: styles.title }, [
                  entry.name,
                  entry.technologies ? ` | ${entry.technologies}` : "",
                ].join("")),
                richText(entry.description, `proj${i}`),
                ...entry.links.map((lk, lIdx) =>
                  h(Link, { key: `pl-${lIdx}`, src: normalizeExportUrl(lk.url), style: styles.link }, `${lk.label}: ${lk.url}`),
                ),
              ]),
            ),
          ])
        : null,

    certifications:
      !hidden("certifications") && norm.certifications.length > 0
        ? h(View, { key: "certifications", wrap: false }, [
            h(Text, { key: "h", style: styles.heading }, "Certifications"),
            ...norm.certifications.map((c, idx) =>
              h(View, { key: `cert-${idx}`, style: styles.bulletRow }, [
                h(Text, { key: "m", style: styles.bulletMark }, "•"),
                h(Text, { key: "t", style: styles.bulletText }, c),
              ]),
            ),
          ])
        : null,

    languages:
      !hidden("languages") && norm.languages.length > 0
        ? h(View, { key: "languages", wrap: false }, [
            h(Text, { key: "h", style: styles.heading }, "Languages"),
            h(Text, { key: "l", style: styles.inlineList }, norm.languages.join(" · ")),
          ])
        : null,

    awards:
      !hidden("awards") && norm.awards.length > 0
        ? h(View, { key: "awards", wrap: false }, [
            h(Text, { key: "h", style: styles.heading }, "Honors & Awards"),
            ...norm.awards.map((a, idx) =>
              h(View, { key: `aw-${idx}`, style: styles.bulletRow }, [
                h(Text, { key: "m", style: styles.bulletMark }, "•"),
                h(Text, { key: "t", style: styles.bulletText }, a),
              ]),
            ),
          ])
        : null,

    coursework:
      !hidden("coursework") && norm.coursework.length > 0
        ? h(View, { key: "coursework", wrap: false }, [
            h(Text, { key: "h", style: styles.heading }, "Relevant Coursework"),
            h(Text, { key: "l", style: styles.inlineList }, norm.coursework.join(", ")),
          ])
        : null,

    customSections:
      !hidden("customSections") && norm.customSections.length > 0
        ? h(View, { key: "customSections" }, [
            ...norm.customSections.map((section, i) =>
              h(View, { key: `custom-${i}`, wrap: false }, [
                h(Text, { key: "h", style: styles.heading }, section.title),
                richText(section.content, `cs-${i}`),
              ]),
            ),
          ])
        : null,

    references:
      !hidden("references") && norm.references.length > 0
        ? h(View, { key: "references", wrap: false }, [
            h(Text, { key: "h", style: styles.heading }, "References"),
            ...norm.references.map((ref, idx) =>
              h(View, { key: `ref-${idx}`, style: styles.entry }, [
                h(Text, { key: "rn", style: styles.title }, ref.name),
                ref.role ? h(Text, { key: "rr", style: styles.meta }, ref.role) : null,
                ref.contact ? h(Text, { key: "rc", style: styles.meta }, ref.contact) : null,
              ]),
            ),
          ])
        : null,
  };

  const orderedKeys = norm.sectionOrder;
  const orderedElements = orderedKeys.map((k) => sectionMap[k]).filter((el): el is ReactElement => el !== null);

  const compact = <T,>(arr: Array<T | null | false | undefined>): T[] =>
    arr.filter((el): el is T => Boolean(el));

  let pageChildren: ReactElement[];

  if (isLeftNavySidebar) {
    const mainKeys = orderedKeys.filter((k) => !["skills", "languages"].includes(k));
    const leftSideEls = compact<ReactElement>([
      h(Text, { key: "name", style: { fontSize: headingSize + 5, fontWeight: "bold", color: "#ffffff" } }, fullName),
      norm.headline ? h(Text, { key: "ttl", style: { fontSize: bodySize - 0.5, color: "#cbd5e1", marginTop: 2 } }, norm.headline) : null,
      h(Text, { key: "ch", style: styles.navySideHeading }, "Contact"),
      ...renderContactItems(styles.navySideLink, styles.navySideText),
      !hidden("skills") && norm.skills.length > 0
        ? h(View, { key: "sk" }, [
            h(Text, { key: "sh", style: styles.navySideHeading }, "Skills"),
            ...norm.skills.map((s, i) => h(Text, { key: i, style: styles.navySideText }, `• ${s}`)),
          ])
        : null,
      !hidden("languages") && norm.languages.length > 0
        ? h(View, { key: "lg" }, [
            h(Text, { key: "lh", style: styles.navySideHeading }, "Languages"),
            h(Text, { key: "lt", style: styles.navySideText }, norm.languages.join(" · ")),
          ])
        : null,
    ]);
    pageChildren = [
      h(View, { key: "sidebarLayout", style: styles.sidebarBody }, [
        h(View, { key: "left", style: styles.navySideCol }, leftSideEls),
        h(View, { key: "main", style: styles.navyMainCol }, compact(mainKeys.map((k) => sectionMap[k]))),
      ]),
    ];
  } else if (isRightLightSidebar) {
    const mainKeys = orderedKeys.filter((k) => !["skills", "education", "certifications", "languages"].includes(k));
    const mainColEls = compact<ReactElement>([
      h(Text, { key: "name", style: styles.name }, fullName),
      norm.headline ? h(Text, { key: "ttl", style: [styles.headline, { color: style.accent }] }, norm.headline) : null,
      ...compact(mainKeys.map((k) => sectionMap[k])),
    ]);
    const rightSideEls = compact<ReactElement>([
      h(Text, { key: "ch", style: styles.lightSideHeading }, "Contact"),
      ...renderContactItems(styles.lightSideLink, styles.lightSideText),
      !hidden("skills") && norm.skills.length > 0
        ? h(View, { key: "sk" }, [
            h(Text, { key: "sh", style: styles.lightSideHeading }, "Skills"),
            h(Text, { key: "st", style: styles.lightSideText }, norm.skills.join(" · ")),
          ])
        : null,
      !hidden("education") && norm.education.length > 0
        ? h(View, { key: "ed" }, [
            h(Text, { key: "eh", style: styles.lightSideHeading }, "Education"),
            ...norm.education.map((edu, i) =>
              h(
                View,
                { key: i, style: { marginBottom: 4 } },
                compact([
                  h(Text, { key: "d", style: { fontWeight: "bold", fontSize: bodySize - 0.5 } }, edu.degree),
                  edu.institution ? h(Text, { key: "in", style: styles.lightSideText }, edu.institution) : null,
                  edu.dates ? h(Text, { key: "dt", style: styles.dates }, edu.dates) : null,
                ]),
              ),
            ),
          ])
        : null,
      !hidden("certifications") && norm.certifications.length > 0
        ? h(View, { key: "ct" }, [
            h(Text, { key: "cth", style: styles.lightSideHeading }, "Certifications"),
            ...norm.certifications.map((c, i) => h(Text, { key: i, style: styles.lightSideText }, `• ${c}`)),
          ])
        : null,
      !hidden("languages") && norm.languages.length > 0
        ? h(View, { key: "lg" }, [
            h(Text, { key: "lh", style: styles.lightSideHeading }, "Languages"),
            h(Text, { key: "lt", style: styles.lightSideText }, norm.languages.join(" · ")),
          ])
        : null,
    ]);
    pageChildren = [
      h(View, { key: "sidebarLayout", style: styles.sidebarBody }, [
        h(View, { key: "main", style: styles.lightMainCol }, mainColEls),
        h(View, { key: "side", style: styles.lightSideCol }, rightSideEls),
      ]),
    ];
  } else if (isBanner) {
    const bannerEls = compact<ReactElement>([
      h(Text, { key: "name", style: styles.bannerName }, fullName),
      norm.headline ? h(Text, { key: "ttl", style: styles.bannerTitle }, norm.headline) : null,
      contactItems.length > 0
        ? h(View, { key: "contact", style: styles.bannerContactRow }, renderContactItems(styles.bannerContactText, styles.bannerContactText))
        : null,
    ]);
    pageChildren = [
      h(View, { key: "banner", style: styles.bannerHeader }, bannerEls),
      h(View, { key: "body", style: styles.bodyWrap }, orderedElements),
    ];
  } else {
    const headerEls = compact<ReactElement>([
      h(Text, { key: "name", style: styles.name }, fullName),
      norm.headline ? h(Text, { key: "ttl", style: styles.headline }, norm.headline) : null,
      contactItems.length > 0
        ? h(View, { key: "contact", style: styles.contactRow }, renderContactItems(styles.contactLink, styles.contactItem))
        : null,
    ]);
    const headerEl = h(View, { key: "header", style: styles.header }, headerEls);
    pageChildren = [headerEl, ...orderedElements];
  }

  return h(
    Document,
    { title: `${fullName} — ${atsMode ? "ATS Clean" : canonicalId}`, author: "AI Resume Builder" },
    h(Page, { size: "A4", style: styles.page }, pageChildren),
  );
}
