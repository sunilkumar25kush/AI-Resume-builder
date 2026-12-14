import { useEffect, useMemo, useRef, useState } from "react";
import { Download, FileText, LayoutTemplate, Loader2, Sparkles, UploadCloud } from "lucide-react";

import type { RwAffectedLine } from "@/api/ats";
import { ResumePreview } from "@/components/resumes/ResumePreview";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Resume, ResumeTemplate } from "@/types";

const ATS_TEMPLATE_OPTIONS: { id: ResumeTemplate; label: string; desc: string }[] = [
  { id: "classic-ats-executive", label: "Classic ATS Executive", desc: "Single-column monochrome serif for maximum ATS safety" },
  { id: "compact-fresher-ats", label: "Compact Fresher ATS", desc: "Clean single-column structure tailored for 1-page scanning" },
  { id: "dense-analyst-serif", label: "Dense Analyst Serif", desc: "Crisp classic hierarchy with structured spacing" },
  { id: "classic-rose-serif", label: "Classic Rose Serif", desc: "Balanced single-column serif layout" },
];

interface AtsResumeViewerProps {
  originalResume: Resume;
  rewrittenResume: Resume | null;
  activeTab: "original" | "rewritten";
  onTabChange: (tab: "original" | "rewritten") => void;
  bullets: RwAffectedLine[];
  highlightedLines: RwAffectedLine[];
  highlightLegend?: string;
  onRewriteLine: (line: RwAffectedLine | null) => void;
  onRunAutoFix: () => void;
  autoFixing: boolean;
  onSwitchTemplate: (template: ResumeTemplate) => void;
  onDownloadPdf: () => void;
  downloadingPdf: boolean;
  onChangeResume: () => void;
}

export function AtsResumeViewer({
  originalResume,
  rewrittenResume,
  activeTab,
  onTabChange,
  bullets,
  highlightedLines,
  highlightLegend,
  onRewriteLine,
  onRunAutoFix,
  autoFixing,
  onSwitchTemplate,
  onDownloadPdf,
  downloadingPdf,
  onChangeResume,
}: AtsResumeViewerProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [hoverChip, setHoverChip] = useState<{
    top: number;
    left: number;
    line: RwAffectedLine;
  } | null>(null);

  const displayedResume =
    activeTab === "rewritten" && rewrittenResume ? rewrittenResume : originalResume;

  const normalizedHighlightSet = useMemo(
    () => highlightedLines.map((l) => l.text.trim().toLowerCase()).filter(Boolean),
    [highlightedLines],
  );

  // Synchronize line highlights and bullet hover chip inside the rendered template sheet.
  useEffect(() => {
    const container = sheetRef.current;
    if (!container) return;

    const elements = Array.from(container.querySelectorAll("li, p")) as HTMLElement[];
    const cleanupFns: (() => void)[] = [];

    elements.forEach((el) => {
      const rawText = (el.textContent ?? "").replace(/^\s*(?:[-•*▪◦·→‣])\s*/, "").trim();
      if (rawText.length < 10) return;

      const lower = rawText.toLowerCase();
      const matchedHighlight = normalizedHighlightSet.some(
        (target) => lower === target || lower.includes(target.slice(0, 48)) || target.includes(lower.slice(0, 48)),
      );

      if (matchedHighlight) {
        el.style.backgroundColor = "rgba(254, 243, 199, 0.75)";
        el.style.outline = "1px solid rgba(245, 158, 11, 0.55)";
        el.style.borderRadius = "4px";
        el.style.cursor = "pointer";
      } else {
        el.style.backgroundColor = "";
        el.style.outline = "";
        el.style.borderRadius = "";
        el.style.cursor = "";
      }

      // Match against editable core bullets for hover "Rewrite this line"
      const matchedBullet = bullets.find(
        (b) => {
          const bLower = b.text.toLowerCase();
          return lower === bLower || lower.includes(bLower.slice(0, 44)) || bLower.includes(lower.slice(0, 44));
        },
      );

      if (matchedBullet && el.tagName === "LI") {
        const onEnter = () => {
          const containerRect = container.getBoundingClientRect();
          const elRect = el.getBoundingClientRect();
          setHoverChip({
            top: Math.max(8, elRect.top - containerRect.top - 10),
            left: Math.max(12, Math.min(containerRect.width - 140, elRect.right - containerRect.left - 135)),
            line: matchedBullet,
          });
        };
        const onClick = (e: MouseEvent) => {
          e.stopPropagation();
          onRewriteLine(matchedBullet);
        };
        el.addEventListener("mouseenter", onEnter);
        el.addEventListener("click", onClick);
        cleanupFns.push(() => {
          el.removeEventListener("mouseenter", onEnter);
          el.removeEventListener("click", onClick);
        });
      }
    });

    const onLeaveContainer = () => setHoverChip(null);
    container.addEventListener("mouseleave", onLeaveContainer);
    cleanupFns.push(() => container.removeEventListener("mouseleave", onLeaveContainer));

    return () => {
      cleanupFns.forEach((fn) => fn());
    };
  }, [bullets, normalizedHighlightSet, displayedResume, onRewriteLine]);

  return (
    <div className="relative flex h-full flex-col bg-[#ECF1F8]">
      {/* Right Pane Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D6D9EA] bg-[#ECF1F8] px-5 py-3">
        <div
          className="inline-flex rounded-full border border-[#D6D9EA] bg-white p-0.5"
          role="tablist"
          aria-label="Resume version toggle"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "original"}
            onClick={() => onTabChange("original")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "original"
                ? "bg-[#1F3A5F] text-white"
                : "text-[#565D7A] hover:text-[#1B1C1F]"
            }`}
          >
            Original
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "rewritten"}
            onClick={() => onTabChange("rewritten")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "rewritten"
                ? "bg-[#1F3A5F] text-white"
                : "text-[#565D7A] hover:text-[#1B1C1F]"
            }`}
          >
            Rewritten
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onChangeResume}
            className="h-8 gap-1.5 rounded-lg border-[#D6D9EA] bg-white text-xs font-medium text-[#2F3B51] shadow-none hover:bg-[#F8FAFD]"
          >
            <UploadCloud className="h-3.5 w-3.5" aria-hidden />
            Upload / Switch
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={downloadingPdf}
            onClick={onDownloadPdf}
            className="h-8 gap-1.5 rounded-lg border-[#D6D9EA] bg-white text-xs font-medium text-[#2F3B51] shadow-none hover:bg-[#F8FAFD]"
          >
            {downloadingPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : (
              <Download className="h-3.5 w-3.5" aria-hidden />
            )}
            Download PDF
          </Button>
        </div>
      </div>

      {/* Scrollable Resume Document Area */}
      <div className="relative flex-1 overflow-y-auto px-4 pb-24 pt-5 sm:px-6">
        {activeTab === "rewritten" && !rewrittenResume ? (
          <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border border-[#DBE3EF] bg-white p-7 text-center shadow-sm">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF1FB] text-[#5346E0]">
              <FileText className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#1B1C1F]">
                Preview your ATS-rewritten resume
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#565D7A]">
                Run AutoFix or apply individual line rewrites to compare the strengthened version against your original resume.
              </p>
            </div>
            <Button
              type="button"
              disabled={autoFixing}
              onClick={onRunAutoFix}
              className="gap-1.5 rounded-lg bg-[#5346E0] px-4 text-xs font-semibold text-white hover:bg-[#4438CA]"
            >
              {autoFixing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                  Applying AutoFix…
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  AutoFix My Resume
                </>
              )}
            </Button>
          </div>
        ) : (
          <div
            ref={sheetRef}
            className="relative mx-auto max-w-[720px] overflow-hidden rounded-lg border border-[#D6D9EA] bg-white shadow-sm"
          >
            <ResumePreview
              data={displayedResume.parsedData}
              template={displayedResume.template || "classic-ats-executive"}
              customization={displayedResume.customization}
            />

            {hoverChip ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRewriteLine(hoverChip.line);
                }}
                style={{ top: hoverChip.top, left: hoverChip.left }}
                className="absolute z-20 inline-flex items-center gap-1 rounded-full bg-[#5346E0] px-3 py-1 text-[11.5px] font-semibold text-white shadow-md transition-transform hover:scale-105"
              >
                <Sparkles className="h-3 w-3" aria-hidden />
                Rewrite this line
              </button>
            ) : null}
          </div>
        )}
      </div>

      {/* Bottom-right Highlight Legend */}
      {highlightLegend && highlightedLines.length > 0 ? (
        <div className="pointer-events-none absolute bottom-16 right-5 z-10 hidden items-center gap-2 rounded-full border border-[#DBE3EF] bg-white/95 px-3 py-1 text-[11px] font-medium text-[#565D7A] shadow-xs sm:inline-flex">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden />
          <span>{highlightLegend}</span>
        </div>
      ) : null}

      {/* Bottom Centered Floating Action Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
        <div className="pointer-events-auto inline-flex items-center rounded-full border border-[#DBE3EF] bg-white px-2 py-1.5 shadow-lg">
          <button
            type="button"
            onClick={() => onRewriteLine(bullets[0] ?? null)}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-[#565D7A] transition-colors hover:bg-[#F3F6FB] hover:text-[#1B1C1F]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#5346E0]" aria-hidden />
            Rewrite a line
          </button>

          <span className="mx-1 h-4 w-px bg-[#E5E7F2]" aria-hidden />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-[#565D7A] transition-colors hover:bg-[#F3F6FB] hover:text-[#1B1C1F]"
              >
                <LayoutTemplate className="h-3.5 w-3.5" aria-hidden />
                Put in ATS template
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" side="top" className="w-72">
              <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-[#565D7A]">
                Choose single-column ATS template
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {ATS_TEMPLATE_OPTIONS.map((tpl) => {
                const active = (displayedResume.template || "classic-ats-executive") === tpl.id;
                return (
                  <DropdownMenuItem
                    key={tpl.id}
                    onClick={() => onSwitchTemplate(tpl.id)}
                    className="flex flex-col items-start gap-0.5 py-2"
                  >
                    <span className="text-xs font-semibold text-[#1B1C1F]">
                      {tpl.label} {active ? " (Active)" : ""}
                    </span>
                    <span className="text-[11px] text-[#565D7A]">{tpl.desc}</span>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
