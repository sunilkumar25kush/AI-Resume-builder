import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Packer,
  Paragraph,
  TabStopPosition,
  TabStopType,
  TextRun,
  convertInchesToTwip,
} from "docx";

import { useTemplatesStore } from "@/stores/templates";
import { resolveExportStyle, exportFileName } from "@/utils/exportStyles";
import { normalizeExportData, normalizeExportUrl } from "@/utils/normalizeExportData";
import { downloadBlob } from "@/utils/download";
import type { ParsedResumeData, ResumeCustomization, ResumeTemplate } from "@/types";

interface BuildDocxOptions {
  data: ParsedResumeData;
  template: ResumeTemplate;
  title?: string;
  customization?: ResumeCustomization;
  atsMode?: boolean;
}

function splitLinesPreserveBullets(text?: string): { text: string; isBullet: boolean }[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((line) => {
      const stripped = line.replace(/^[•●▪◦‣–—*-]\s+/, "").trim();
      return {
        text: stripped || line,
        isBullet: /^[•●▪◦‣–—*-]\s+/.test(line) || (text ?? "").includes("\n"),
      };
    });
}

function parsePtNumber(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const n = Number.parseFloat(String(raw).replace(/[^0-9.+-]/g, ""));
  if (!Number.isFinite(n) || n <= 5 || n > 24) return fallback;
  return n;
}

/**
 * Build a template-aware (or strict single-column ATS-friendly) DOCX document
 * preserving section ordering, fonts, margins, real bullet paragraphs,
 * clickable hyperlinks, dates, and symbols.
 */
export async function buildResumeDocx({
  data,
  template,
  title,
  customization,
  atsMode = false,
}: BuildDocxOptions): Promise<Blob> {
  const resolved = atsMode
    ? { baseRendererId: "classic-ats-executive", defaultTheme: { accentColor: "#000000" } }
    : useTemplatesStore.getState().resolveResumeRenderer(template);
  const canonicalId = atsMode ? "classic-ats-executive" : resolved.baseRendererId;
  const style = resolveExportStyle(
    canonicalId,
    atsMode ? "#000000" : customization?.accentColor || resolved.defaultTheme.accentColor,
  );
  const accentHex = style.accent.replace(/^#/, "");
  const fontFamily = atsMode
    ? "Arial"
    : customization?.bodyFont && customization.bodyFont !== "same"
      ? customization.bodyFont
      : style.docxFont;
  const bodySize = atsMode
    ? 10.5
    : parsePtNumber(customization?.baseFontSize || customization?.fontSize, style.bodySize);
  const headingSize = Math.max(bodySize + 1, style.headingSize);
  const centeredHeader = atsMode ? true : customization?.headerLayout === "center" ? true : customization?.headerLayout === "left" ? false : Boolean(style.centered);

  const marginXInches = customization?.leftRightMargin ? Math.min(1.1, Math.max(0.4, Number.parseFloat(customization.leftRightMargin) / 25.4 || 0.7)) : 0.7;
  const marginYInches = customization?.topBottomMargin ? Math.min(1.0, Math.max(0.4, Number.parseFloat(customization.topBottomMargin) / 25.4 || 0.6)) : 0.6;

  const heading = (text: string) =>
    new Paragraph({
      keepNext: true,
      spacing: { before: 220, after: 80 },
      border:
        atsMode || canonicalId.includes("classic") || canonicalId === "dense-analyst-serif"
          ? { bottom: { style: BorderStyle.SINGLE, size: 6, color: accentHex } }
          : undefined,
      children: [
        new TextRun({
          text: text.toUpperCase(),
          bold: true,
          size: Math.round(headingSize * 2),
          color: accentHex,
          font: fontFamily,
        }),
      ],
    });

  const makeEntry = (primary: string, secondary: string, dates: string, bodyText?: string, linkPairs?: { label: string; url: string }[]) => {
    const out: Paragraph[] = [
      new Paragraph({
        keepNext: true,
        alignment: AlignmentType.LEFT,
        tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
        spacing: { before: 100, after: 20 },
        children: [
          new TextRun({ text: primary, bold: true, size: Math.round(bodySize * 2), font: fontFamily, color: "111827" }),
          ...(dates
            ? [
                new TextRun({
                  text: `\t${dates}`,
                  size: Math.round(Math.max(8.5, bodySize - 1) * 2),
                  color: atsMode ? "111827" : "6B7280",
                  font: fontFamily,
                }),
              ]
            : []),
        ],
      }),
    ];

    if (secondary) {
      out.push(
        new Paragraph({
          keepNext: true,
          spacing: { after: 40 },
          children: [
            new TextRun({
              text: secondary,
              italics: !atsMode,
              size: Math.round(Math.max(8.5, bodySize - 0.5) * 2),
              color: atsMode ? "111827" : "4B5563",
              font: fontFamily,
            }),
          ],
        }),
      );
    }

    if (linkPairs && linkPairs.length > 0) {
      const linkRuns: (TextRun | ExternalHyperlink)[] = [];
      linkPairs.forEach((lp, idx) => {
        if (idx > 0) {
          linkRuns.push(new TextRun({ text: "  |  ", size: Math.round(Math.max(8, bodySize - 1) * 2), color: "6B7280", font: fontFamily }));
        }
        const safeHref = normalizeExportUrl(lp.url);
        if (safeHref) {
          linkRuns.push(
            new ExternalHyperlink({
              link: safeHref,
              children: [
                new TextRun({
                  text: `${lp.label}: ${lp.url}`,
                  style: "Hyperlink",
                  color: atsMode ? "111827" : accentHex,
                  underline: {},
                  size: Math.round(Math.max(8, bodySize - 1) * 2),
                  font: fontFamily,
                }),
              ],
            }),
          );
        }
      });
      if (linkRuns.length > 0) {
        out.push(new Paragraph({ spacing: { after: 40 }, children: linkRuns }));
      }
    }

    const lines = splitLinesPreserveBullets(bodyText);
    for (const line of lines) {
      out.push(
        new Paragraph({
          ...(line.isBullet ? { bullet: { level: 0 } } : { spacing: { after: 60 } }),
          children: [
            new TextRun({
              text: line.text,
              size: Math.round(bodySize * 2),
              color: atsMode ? "111827" : "374151",
              font: fontFamily,
            }),
          ],
        }),
      );
    }

    return out;
  };

  const norm = normalizeExportData(data, title);
  const contactEntries = norm.contactItems.map((c) => ({ label: c.label, url: c.href }));

  const contactRuns: (TextRun | ExternalHyperlink)[] = [];
  contactEntries.forEach((item, idx) => {
    if (idx > 0) {
      contactRuns.push(
        new TextRun({
          text: atsMode ? "  |  " : "  ·  ",
          size: Math.round(Math.max(8.5, bodySize - 1) * 2),
          color: atsMode ? "111827" : "4B5563",
          font: fontFamily,
        }),
      );
    }
    if (item.url) {
      contactRuns.push(
        new ExternalHyperlink({
          link: item.url,
          children: [
            new TextRun({
              text: item.label,
              size: Math.round(Math.max(8.5, bodySize - 1) * 2),
              color: atsMode ? "111827" : accentHex,
              underline: {},
              font: fontFamily,
            }),
          ],
        }),
      );
    } else {
      contactRuns.push(
        new TextRun({
          text: item.label,
          size: Math.round(Math.max(8.5, bodySize - 1) * 2),
          color: atsMode ? "111827" : "4B5563",
          font: fontFamily,
        }),
      );
    }
  });

  const hidden = (key: string) => norm.hiddenSections.includes(key);
  const candidateName = norm.fullName;

  const children: Paragraph[] = [
    new Paragraph({
      alignment: centeredHeader ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: norm.headline ? 20 : 60 },
      children: [
        new TextRun({
          text: candidateName,
          bold: true,
          size: Math.round((headingSize + 8) * 2),
          color: atsMode ? "111827" : canonicalId.includes("banner") || canonicalId.includes("right-sidebar") ? accentHex : "111827",
          font: fontFamily,
          ...(canonicalId.includes("classic") ? { allCaps: true } : {}),
        }),
      ],
    }),
    ...(norm.headline
      ? [
          new Paragraph({
            alignment: centeredHeader ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: norm.headline,
                italics: !atsMode,
                size: Math.round((bodySize + 1) * 2),
                color: atsMode ? "111827" : "4B5563",
                font: fontFamily,
              }),
            ],
          }),
        ]
      : []),
    ...(contactRuns.length > 0
      ? [
          new Paragraph({
            alignment: centeredHeader ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: { after: 140 },
            children: contactRuns,
          }),
        ]
      : []),
  ];

  const sectionBuilders: Record<string, () => Paragraph[]> = {
    summary: () => {
      if (hidden("summary") || !norm.summary) return [];
      return [
        heading("Summary"),
        ...splitLinesPreserveBullets(norm.summary).map(
          (line) =>
            new Paragraph({
              ...(line.isBullet && norm.summary.includes("\n") && /^[•●▪◦‣–—*-]\s+/.test(norm.summary.trim()) ? { bullet: { level: 0 } } : { spacing: { after: 100 } }),
              children: [
                new TextRun({ text: line.text, size: Math.round(bodySize * 2), color: atsMode ? "111827" : "374151", font: fontFamily }),
              ],
            }),
        ),
      ];
    },
    skills: () => {
      if (hidden("skills") || !norm.skills.length) return [];
      return [
        heading("Skills"),
        new Paragraph({
          spacing: { after: 120 },
          children: [
            new TextRun({
              text: norm.skills.join(atsMode ? ", " : "  ·  "),
              size: Math.round(bodySize * 2),
              color: atsMode ? "111827" : "374151",
              font: fontFamily,
            }),
          ],
        }),
      ];
    },
    experience: () => {
      if (hidden("experience") || !norm.experience.length) return [];
      const out = [heading("Experience")];
      for (const entryData of norm.experience) {
        out.push(
          ...makeEntry(
            entryData.title,
            [entryData.company, entryData.location].filter(Boolean).join(" · "),
            entryData.dates,
            [entryData.bulletsText, entryData.technologies ? `Technologies: ${entryData.technologies}` : ""]
              .filter(Boolean)
              .join("\n"),
          ),
        );
      }
      return out;
    },
    education: () => {
      if (hidden("education") || !norm.education.length) return [];
      const out = [heading("Education")];
      for (const entryData of norm.education) {
        out.push(
          ...makeEntry(
            entryData.degree,
            [entryData.institution, entryData.location].filter(Boolean).join(" · "),
            entryData.dates,
            entryData.description,
          ),
        );
      }
      return out;
    },
    projects: () => {
      if (hidden("projects") || !norm.projects.length) return [];
      const out = [heading("Projects")];
      for (const entryData of norm.projects) {
        out.push(
          ...makeEntry(
            entryData.name,
            entryData.technologies ? `Technologies: ${entryData.technologies}` : "",
            "",
            entryData.description,
            entryData.links,
          ),
        );
      }
      return out;
    },
    certifications: () => {
      if (hidden("certifications") || !norm.certifications.length) return [];
      return [
        heading("Certifications"),
        ...norm.certifications.map(
          (cert) =>
            new Paragraph({
              bullet: { level: 0 },
              children: [new TextRun({ text: cert, size: Math.round(bodySize * 2), color: atsMode ? "111827" : "374151", font: fontFamily })],
            }),
        ),
      ];
    },
    languages: () => {
      if (hidden("languages") || !norm.languages.length) return [];
      return [
        heading("Languages"),
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: norm.languages.join("  ·  "), size: Math.round(bodySize * 2), color: atsMode ? "111827" : "374151", font: fontFamily })],
        }),
      ];
    },
    awards: () => {
      if (hidden("awards") || !norm.awards.length) return [];
      return [
        heading("Honors & Awards"),
        ...norm.awards.map(
          (award) =>
            new Paragraph({
              bullet: { level: 0 },
              children: [new TextRun({ text: award, size: Math.round(bodySize * 2), color: atsMode ? "111827" : "374151", font: fontFamily })],
            }),
        ),
      ];
    },
    coursework: () => {
      if (hidden("coursework") || !norm.coursework.length) return [];
      return [
        heading("Relevant Coursework"),
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: norm.coursework.join(", "), size: Math.round(bodySize * 2), color: atsMode ? "111827" : "374151", font: fontFamily })],
        }),
      ];
    },
    customSections: () => {
      if (hidden("customSections") || !norm.customSections.length) return [];
      const out: Paragraph[] = [];
      for (const section of norm.customSections) {
        out.push(heading(section.title));
        for (const line of splitLinesPreserveBullets(section.content)) {
          out.push(
            new Paragraph({
              ...(line.isBullet ? { bullet: { level: 0 } } : { spacing: { after: 100 } }),
              children: [new TextRun({ text: line.text, size: Math.round(bodySize * 2), color: atsMode ? "111827" : "374151", font: fontFamily })],
            }),
          );
        }
      }
      return out;
    },
    references: () => {
      if (hidden("references") || !norm.references.length) return [];
      const out = [heading("References")];
      for (const ref of norm.references) {
        out.push(...makeEntry(ref.name, [ref.role, ref.contact].filter(Boolean).join(" · "), ""));
      }
      return out;
    },
  };

  for (const key of norm.sectionOrder) {
    const builder = sectionBuilders[key];
    if (builder) children.push(...builder());
  }

  const doc = new Document({
    creator: "AI Resume Builder",
    title: `${candidateName} — ${atsMode ? "ATS Clean" : canonicalId}`,
    styles: {
      default: {
        document: { run: { font: fontFamily, size: Math.round(bodySize * 2) } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(marginYInches),
              bottom: convertInchesToTwip(marginYInches),
              left: convertInchesToTwip(marginXInches),
              right: convertInchesToTwip(marginXInches),
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

/** Build + download the resume as DOCX. */
export async function exportResumeDocx(
  data: ParsedResumeData,
  template: ResumeTemplate,
  fileName: string,
  title?: string,
  customization?: ResumeCustomization,
  atsMode = false,
): Promise<void> {
  const blob = await buildResumeDocx({ data, template, title, customization, atsMode });
  downloadBlob(blob, exportFileName(fileName, "docx", atsMode));
}
