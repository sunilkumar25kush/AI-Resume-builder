import type { RwAffectedLine } from "@/api/ats";
import type { ParsedResumeData } from "@/types";

function stripLeadingBullet(line: string): string {
  return line.replace(/^\s*(?:[-•*▪◦·→‣]|\d+[.)])\s+/, "").trim();
}

/**
 * Replace a single targeted line inside `parsedData` while keeping all other
 * bullets, formatting prefixes, and entries intact.
 */
export function applyLineRewriteToParsedData(
  parsedData: ParsedResumeData,
  targetLine: RwAffectedLine,
  newText: string,
): ParsedResumeData {
  const cleanReplacement = stripLeadingBullet(newText);
  if (!cleanReplacement) return parsedData;

  if (targetLine.section === "summary") {
    return {
      ...parsedData,
      summary: cleanReplacement,
    };
  }

  if (targetLine.section === "experience") {
    const experience = (parsedData.experience ?? []).map((entry, idx) => {
      if (idx !== targetLine.entryIndex) return entry;
      const lines = (entry.description ?? "").split(/\r?\n/);
      let matched = false;
      let nonEmptyIdx = 0;
      const nextLines = lines.map((raw) => {
        const prefixMatch = raw.match(/^\s*([-•*▪◦·→‣]|\d+[.)])\s+/);
        const body = stripLeadingBullet(raw);
        if (body.length < 4) return raw;
        const isTarget = !matched && (nonEmptyIdx === targetLine.bulletIndex || body === targetLine.text);
        nonEmptyIdx += 1;
        if (!isTarget) return raw;
        matched = true;
        return prefixMatch ? `${prefixMatch[1]} ${cleanReplacement}` : cleanReplacement;
      });
      return {
        ...entry,
        description: matched ? nextLines.join("\n") : entry.description,
      };
    });
    return { ...parsedData, experience };
  }

  if (targetLine.section === "projects") {
    const projects = (parsedData.projects ?? []).map((proj, idx) => {
      if (idx !== targetLine.entryIndex) return proj;
      const lines = (proj.description ?? "").split(/\r?\n/);
      let matched = false;
      let nonEmptyIdx = 0;
      const nextLines = lines.map((raw) => {
        const prefixMatch = raw.match(/^\s*([-•*▪◦·→‣]|\d+[.)])\s+/);
        const body = stripLeadingBullet(raw);
        if (body.length < 4) return raw;
        const isTarget = !matched && (nonEmptyIdx === targetLine.bulletIndex || body === targetLine.text);
        nonEmptyIdx += 1;
        if (!isTarget) return raw;
        matched = true;
        return prefixMatch ? `${prefixMatch[1]} ${cleanReplacement}` : cleanReplacement;
      });
      return {
        ...proj,
        description: matched ? nextLines.join("\n") : proj.description,
      };
    });
    return { ...parsedData, projects };
  }

  return parsedData;
}
