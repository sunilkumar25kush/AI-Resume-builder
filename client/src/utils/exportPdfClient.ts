import { resumesApi } from "@/api/resumes";
import { exportFileName } from "@/utils/exportStyles";
import { downloadBlob } from "@/utils/download";
import type { ParsedResumeData, ResumeCustomization, ResumeTemplate } from "@/types";

/**
 * Render + download the resume as a PDF.
 * Primary: Server Puppeteer endpoint (`/api/resumes/:id/pdf`) visiting `/print/:id`.
 * Fallback: In-browser `@react-pdf/renderer` supporting all 10 templates + ATS single-column mode.
 */
export async function exportResumePdf(
  data: ParsedResumeData,
  _template: ResumeTemplate,
  fileName: string,
  _title?: string,
  resumeId?: string,
  density?: string,
  theme?: { accentColor?: string; fontSize?: string },
  atsMode = false,
  customization?: ResumeCustomization,
): Promise<void> {
  const rawName = (
    (data as unknown as { personal?: { fullName?: string } })?.personal?.fullName ||
    data.name ||
    ""
  ).trim();

  if (!rawName || rawName.toLowerCase() === "your name") {
    throw new Error("Add your full name before downloading");
  }

  const resolvedTheme = atsMode ? { accentColor: "#000000" } : theme;

  // 1. Primary: Server-side Puppeteer export if resumeId exists
  if (resumeId) {
    try {
      const blob = await resumesApi.exportPdf(resumeId, density, resolvedTheme, atsMode);
      downloadBlob(blob, exportFileName(fileName, "pdf", atsMode));
      return;
    } catch (err) {
      console.warn("Server PDF export failed, attempting client-side PDF renderer fallback:", err);
    }
  }

  // 2. Secondary: Client-side @react-pdf/renderer (runs in-browser, supports all 10 templates + ATS mode)
  try {
    const pdfModule = await import("@react-pdf/renderer");
    const { createResumePdfElement } = await import("@/utils/exportPdf");
    const pdfEl = createResumePdfElement(pdfModule, {
      data,
      template: _template,
      title: _title,
      customization,
      atsMode,
    });
    const clientBlob = await pdfModule.pdf(pdfEl as unknown as Parameters<typeof pdfModule.pdf>[0]).toBlob();
    downloadBlob(clientBlob, exportFileName(fileName, "pdf", atsMode));
    return;
  } catch (clientErr) {
    console.warn("Client-side PDF renderer failed, falling back to print-ready view:", clientErr);
  }

  // 3. Tertiary: Dedicated print window or native print
  if (resumeId && typeof window !== "undefined") {
    const atsParam = atsMode ? "&atsMode=true" : "";
    const printUrl = `/print/${resumeId}?autoPrint=true&density=${density || "density-1"}&theme=${encodeURIComponent(JSON.stringify(resolvedTheme || {}))}${atsParam}`;
    const opened = window.open(printUrl, "_blank");
    if (!opened) {
      window.print();
    }
    return;
  }

  if (typeof window !== "undefined") {
    window.print();
  }
}
