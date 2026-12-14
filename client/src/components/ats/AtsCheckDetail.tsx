import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  XCircle,
} from "lucide-react";

import type { RwAffectedLine, RwCheck, RwReport } from "@/api/ats";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AtsCheckDetailProps {
  rwReport: RwReport;
  check: RwCheck;
  onBack: () => void;
  onSelectCheck: (checkId: string) => void;
  onRewriteLine: (line: RwAffectedLine, targetCheckId: string) => void;
}

export function AtsCheckDetail({
  rwReport,
  check,
  onBack,
  onSelectCheck,
  onRewriteLine,
}: AtsCheckDetailProps) {
  const orderedChecks = [...rwReport.whatToFix, ...rwReport.whatsWorking];
  const currentIndex = orderedChecks.findIndex((c) => c.id === check.id);
  const prevCheck = currentIndex > 0 ? orderedChecks[currentIndex - 1] : null;
  const nextCheck =
    currentIndex >= 0 && currentIndex < orderedChecks.length - 1
      ? orderedChecks[currentIndex + 1]
      : null;

  const [lineIndex, setLineIndex] = useState(0);
  const [faqOpen, setFaqOpen] = useState(false);

  useEffect(() => {
    setLineIndex(0);
    setFaqOpen(false);
  }, [check.id]);

  const affectedLines = check.affectedLines ?? [];
  const activeLine = affectedLines[lineIndex] ?? null;

  const scoreColor =
    check.score === 10
      ? "text-[#177245]"
      : check.score <= 4
        ? "text-[#C44424]"
        : "text-[#9A6700]";

  return (
    <div className="flex flex-col gap-6">
      {/* Sub-header navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F3B51] transition-colors hover:text-[#1B1C1F]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          All checks
        </button>

        <div className="flex items-center gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-lg border-[#D6D9EA] bg-white px-3 text-xs font-medium text-[#1B1C1F] shadow-none"
              >
                Check {currentIndex + 1} of {orderedChecks.length}
                <ChevronDown className="h-3.5 w-3.5 text-[#565D7A]" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-80 w-72 overflow-y-auto">
              <DropdownMenuItem onClick={onBack} className="text-xs font-semibold">
                Overview
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {orderedChecks.map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  onClick={() => onSelectCheck(item.id)}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate">{item.title}</span>
                  <span className="shrink-0 font-semibold">{item.score}/10</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={!prevCheck}
            onClick={() => prevCheck && onSelectCheck(prevCheck.id)}
            aria-label="Previous check"
            className="h-8 w-8 rounded-lg border-[#D6D9EA] bg-white shadow-none"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={!nextCheck}
            onClick={() => nextCheck && onSelectCheck(nextCheck.id)}
            aria-label="Next check"
            className="h-8 w-8 rounded-lg border-[#D6D9EA] bg-white shadow-none"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>

      {/* Title & Score Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center rounded-full border border-[#DBE3EF] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#565D7A]">
            {check.category}
          </span>
          <h2 className="mt-2 text-[22px] font-bold tracking-tight text-[#1B1C1F]">{check.title}</h2>
        </div>

        <div className="text-right">
          <div className="flex items-baseline justify-end gap-0.5">
            <span className={`text-[30px] font-extrabold leading-none tabular-nums ${scoreColor}`}>
              {check.score}
            </span>
            <span className="text-sm font-medium text-[#82858E]">/10</span>
          </div>
          <p className="mt-1 text-[11.5px] text-[#565D7A]">
            {check.pointsGain > 0
              ? `costing you ${check.pointsGain}+ pts of your overall score`
              : "All criteria passed"}
          </p>
        </div>
      </div>

      {/* Serif Lead Question */}
      <p className="font-serif text-[14.5px] leading-[1.6] text-[#2F3B51]">
        {check.detailQuestion}
      </p>

      {/* Benchmark Slider (e.g. Length & Depth) */}
      {check.benchmark ? (
        <div className="rounded-2xl border border-[#DBE3EF] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#1B1C1F]">{check.benchmark.metricLabel}</span>
            <span className="font-medium text-[#565D7A]">
              yours: <strong className="text-[#1B1C1F]">{check.benchmark.yours}</strong> · target:{" "}
              <strong className="text-[#177245]">
                {check.benchmark.idealMin}–{check.benchmark.idealMax}
              </strong>
            </span>
          </div>
          {(() => {
            const maxScale = Math.max(check.benchmark.idealMax * 1.35, check.benchmark.yours + 4, 24);
            const greenLeft = (check.benchmark.idealMin / maxScale) * 100;
            const greenWidth = ((check.benchmark.idealMax - check.benchmark.idealMin) / maxScale) * 100;
            const markerLeft = Math.min(96, Math.max(3, (check.benchmark.yours / maxScale) * 100));
            return (
              <div className="relative mt-4 h-2.5 w-full rounded-full bg-[#EDF1F7]">
                <div
                  className="absolute top-0 h-full rounded-full bg-[#CBEBDA]"
                  style={{ left: `${greenLeft}%`, width: `${greenWidth}%` }}
                />
                <div
                  className="absolute -top-1 h-4.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-white bg-[#1F3A5F] shadow-xs"
                  style={{ left: `${markerLeft}%` }}
                  title={`Yours: ${check.benchmark.yours}`}
                />
              </div>
            );
          })()}
        </div>
      ) : null}

      {/* How is this calculated / What we verified */}
      {check.howCalculated.length > 0 ? (
        <div className="rounded-2xl border border-[#DBE3EF] bg-white p-4 shadow-2xs">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#565D7A]">
            How is this calculated?
          </h3>
          <div className="flex flex-col gap-2.5">
            {check.howCalculated.map((row) => (
              <div key={row.label} className="flex flex-col gap-1 rounded-xl bg-[#F8FAFD] p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#1B1C1F]">
                    {row.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#177245]" aria-hidden />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-[#C44424]" aria-hidden />
                    )}
                    <span>{row.label}:</span>
                    <strong>{row.value}</strong>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-[#565D7A]">
                    ({row.target})
                  </span>
                </div>
                {row.note ? (
                  <p className="pl-6 text-[11px] text-[#565D7A]">{row.note}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {check.whatWeVerified.length > 0 ? (
        <div className="rounded-2xl border border-[#DBE3EF] bg-white p-4 shadow-2xs">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#565D7A]">
            What we verified
          </h3>
          <div className="flex flex-col gap-2.5">
            {check.whatWeVerified.map((item) => (
              <div key={item.label} className="flex items-start gap-2.5 text-xs">
                {item.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#177245]" aria-hidden />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C44424]" aria-hidden />
                )}
                <div>
                  <p className="font-semibold text-[#1B1C1F]">{item.label}</p>
                  <p className="mt-0.5 text-[#565D7A]">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Interactive Affected Lines Carousel */}
      {activeLine ? (
        <div className="rounded-2xl border border-[#DBE3EF] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#565D7A]">
              Line {lineIndex + 1} of {affectedLines.length} flagged
            </span>
            {affectedLines.length > 1 ? (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={lineIndex === 0}
                  onClick={() => setLineIndex((i) => Math.max(0, i - 1))}
                  aria-label="Previous flagged line"
                  className="h-7 w-7 rounded-md border-[#D6D9EA]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={lineIndex >= affectedLines.length - 1}
                  onClick={() => setLineIndex((i) => Math.min(affectedLines.length - 1, i + 1))}
                  aria-label="Next flagged line"
                  className="h-7 w-7 rounded-md border-[#D6D9EA]"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>
            ) : null}
          </div>

          <p className="mt-2 text-[11px] font-medium text-[#82858E]">{activeLine.entryTitle}</p>
          <blockquote className="mt-1.5 border-l-3 border-amber-400 pl-3 font-serif text-[14px] italic leading-relaxed text-[#2F3B51]">
            "{activeLine.text}"
          </blockquote>
          {activeLine.issueNote ? (
            <p className="mt-2 text-xs text-[#565D7A]">{activeLine.issueNote}</p>
          ) : null}

          <div className="mt-3">
            <Button
              type="button"
              size="sm"
              onClick={() => onRewriteLine(activeLine, check.id)}
              className="gap-1.5 rounded-lg bg-[#5346E0] px-3.5 text-xs font-semibold text-white hover:bg-[#4438CA]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              {check.fixActionLabel || "Rewrite this line"}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Common Questions */}
      {check.commonQuestions && check.commonQuestions.length > 0 ? (
        <div className="rounded-2xl border border-[#DBE3EF] bg-white p-4 shadow-2xs">
          <button
            type="button"
            onClick={() => setFaqOpen((v) => !v)}
            className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#1B1C1F]"
          >
            <span>Common questions</span>
            <ChevronDown
              className={`h-4 w-4 text-[#565D7A] transition-transform ${faqOpen ? "rotate-180" : ""}`}
              aria-hidden
            />
          </button>
          {faqOpen ? (
            <div className="mt-3 flex flex-col gap-2.5 border-t border-[#E5E7F2] pt-3">
              {check.commonQuestions.map((item) => (
                <div key={item.q}>
                  <p className="text-xs font-semibold text-[#1B1C1F]">{item.q}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#565D7A]">{item.a}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Bottom Next Fix shortcut */}
      {nextCheck ? (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelectCheck(nextCheck.id)}
            className="gap-1.5 rounded-lg border-[#D6D9EA] bg-white text-xs font-semibold text-[#1B1C1F]"
          >
            Next check: {nextCheck.title}
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
