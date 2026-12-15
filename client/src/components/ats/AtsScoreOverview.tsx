import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";

import type { AtsReport, CareerLevel, RwCheck } from "@/api/ats";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { JobDescription } from "@/types";

interface AtsScoreOverviewProps {
  report: AtsReport;
  scoreHistory: number[];
  careerLevel: CareerLevel;
  onChangeCareerLevel: (level: CareerLevel) => void;
  onSelectCheck: (checkId: string) => void;
  onOpenScoringModal: () => void;
  onRunAutoFix: () => void;
  autoFixing: boolean;
  savedJds: JobDescription[];
  selectedJdId: string;
  customJdText: string;
  onTargetWithJd: (params: { jdId?: string; jdText?: string }) => void;
  targetingBusy: boolean;
}

function ScoreSparkline({ scores }: { scores: number[] }) {
  const points = scores.length >= 2 ? scores.slice(-6) : [scores[0] ?? 50, scores[0] ?? 50];
  const min = Math.max(0, Math.min(...points) - 8);
  const max = Math.min(100, Math.max(...points) + 8);
  const span = Math.max(10, max - min);
  const width = 92;
  const height = 24;

  const coords = points.map((val, i) => {
    const x = points.length === 1 ? width / 2 : 6 + (i / (points.length - 1)) * (width - 12);
    const y = height - 4 - ((val - min) / span) * (height - 8);
    return { x, y };
  });

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");

  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
        Your Progress
      </span>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-label="Score history">
        <polyline
          fill="none"
          stroke="#5346E0"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {coords.map((c, idx) => (
          <circle
            key={idx}
            cx={c.x}
            cy={c.y}
            r={idx === coords.length - 1 ? 3 : 2.2}
            fill={idx === coords.length - 1 ? "#5346E0" : "#FFFFFF"}
            stroke="#5346E0"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    </div>
  );
}

function scoreBandInfo(score: number): { label: string; textClass: string; badgeClass: string } {
  if (score >= 90) {
    return {
      label: "Exceptional ATS Ready",
      textClass: "text-[#177245]",
      badgeClass: "border-[#CBEBDA] bg-[#E9F6EF] text-[#177245]",
    };
  }
  if (score >= 80) {
    return {
      label: "Strong Standing",
      textClass: "text-[#2E7D32]",
      badgeClass: "border-[#C8E6C9] bg-[#EDF7ED] text-[#2E7D32]",
    };
  }
  if (score >= 60) {
    return {
      label: "Solid · Room to Improve",
      textClass: "text-[#9A6700]",
      badgeClass: "border-[#F3DFB1] bg-[#FDF5E6] text-[#9A6700]",
    };
  }
  if (score >= 40) {
    return {
      label: "Needs Work",
      textClass: "text-[#C65D21]",
      badgeClass: "border-[#FAD7BE] bg-[#FEF2E8] text-[#C65D21]",
    };
  }
  return {
    label: "Weak ATS Standing",
    textClass: "text-[#C44424]",
    badgeClass: "border-[#F5C6CB] bg-[#FDECE8] text-[#C44424]",
  };
}

function checkBadgeClasses(score: number) {
  if (score <= 4) return "bg-[#FDECE8] text-[#C44424]";
  return "bg-[#FDF5E6] text-[#9A6700]";
}

export function AtsScoreOverview({
  report,
  scoreHistory,
  careerLevel,
  onChangeCareerLevel,
  onSelectCheck,
  onOpenScoringModal,
  onRunAutoFix,
  autoFixing,
  savedJds,
  selectedJdId,
  customJdText,
  onTargetWithJd,
  targetingBusy,
}: AtsScoreOverviewProps) {
  const rw = report.rwReport;
  const [showAllWorking, setShowAllWorking] = useState(false);
  const [showAllFixes, setShowAllFixes] = useState(false);
  const [fixTab, setFixTab] = useState<"core" | "targeting">("core");
  const [draftJdId, setDraftJdId] = useState(selectedJdId);
  const [draftJdText, setDraftJdText] = useState(customJdText);

  if (!rw) return null;

  const visibleWorking = showAllWorking ? rw.whatsWorking : rw.whatsWorking.slice(0, 3);
  const hiddenWorkingCount = Math.max(0, rw.whatsWorking.length - 3);

  const visibleFixes = showAllFixes ? rw.whatToFix : rw.whatToFix.slice(0, 7);
  const hiddenFixesCount = Math.max(0, rw.whatToFix.length - 7);

  const firstFixCheck = rw.whatToFix[0] ?? rw.allChecks[0];

  const handleSelectCheckFromMenu = (check: RwCheck) => {
    onSelectCheck(check.id);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-[22px] font-bold tracking-tight text-[#1B1C1F]">
            Your resume score
          </h2>
          <Select value={careerLevel} onValueChange={(v) => onChangeCareerLevel(v as CareerLevel)}>
            <SelectTrigger
              aria-label="Career level benchmark"
              className="h-7 w-auto gap-1 rounded-full border-[#DBE3EF] bg-white px-2.5 text-[11.5px] font-medium text-[#565D7A] shadow-none"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="entry">Entry-level</SelectItem>
              <SelectItem value="mid">Mid-level</SelectItem>
              <SelectItem value="senior">Senior</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-lg border-[#D6D9EA] bg-white px-3 text-xs font-medium text-[#1B1C1F] shadow-none hover:bg-[#F8FAFD]"
              >
                Overview
                <ChevronDown className="h-3.5 w-3.5 text-[#565D7A]" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-80 w-72 overflow-y-auto">
              <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-[#565D7A]">
                Jump to check
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {rw.whatToFix.map((c) => (
                <DropdownMenuItem
                  key={c.id}
                  onClick={() => handleSelectCheckFromMenu(c)}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate">{c.title}</span>
                  <span className="shrink-0 font-semibold text-[#9A6700]">{c.score}/10</span>
                </DropdownMenuItem>
              ))}
              {rw.whatsWorking.length > 0 ? <DropdownMenuSeparator /> : null}
              {rw.whatsWorking.map((c) => (
                <DropdownMenuItem
                  key={c.id}
                  onClick={() => handleSelectCheckFromMenu(c)}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate">{c.title}</span>
                  <span className="shrink-0 font-semibold text-[#177245]">10/10</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled
            aria-label="Previous check"
            className="h-8 w-8 rounded-lg border-[#D6D9EA] bg-white/70 text-[#82858E] shadow-none"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={!firstFixCheck}
            onClick={() => firstFixCheck && onSelectCheck(firstFixCheck.id)}
            aria-label="Open first check"
            className="h-8 w-8 rounded-lg border-[#D6D9EA] bg-white text-[#1B1C1F] shadow-none hover:bg-[#F8FAFD]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>

      {/* Editorial Narrative */}
      <p className="font-serif text-[14.5px] leading-[1.6] text-[#2F3B51]">
        {rw.narrative}
      </p>

      {/* Score Summary Card */}
      {(() => {
        const band = scoreBandInfo(rw.overallScore);
        const potentialNum = Math.max(rw.overallScore, rw.potentialScore);
        const potentialLabel = potentialNum >= 95 ? "95+" : String(potentialNum);
        const fillWidthPct = Math.max(8, Math.min(100, potentialNum));
        const pinLeftPct = Math.max(2, Math.min(98, rw.overallScore));

        return (
          <div className="rounded-2xl border border-[#DBE3EF] bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="inline-flex items-baseline gap-1">
                  <span className={`text-[24px] font-bold leading-none tracking-tight tabular-nums ${band.textClass}`}>
                    {rw.overallScore}
                  </span>
                  <span className="text-xs font-medium text-[#565D7A]">now</span>
                </span>

                <span className="text-sm font-medium text-[#82858E]" aria-hidden>
                  →
                </span>

                <span className="inline-flex items-baseline gap-1">
                  <span className="text-[32px] font-extrabold leading-none tracking-tight text-[#1B1C1F] tabular-nums">
                    {potentialLabel}
                  </span>
                  <span className="text-sm font-medium text-[#82858E]">/ 100</span>
                </span>

                <span className="text-xs font-bold text-[#177245]">Potential</span>
              </div>

              <ScoreSparkline scores={scoreHistory} />
            </div>

            {/* Standing Banner */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${band.badgeClass}`}>
                {band.label}
              </span>
              {rw.totalPointsGain > 0 ? (
                <span className="text-[11.5px] font-medium text-[#177245]">
                  +{rw.totalPointsGain} pts recoverable with fixes below
                </span>
              ) : (
                <span className="text-[11.5px] font-medium text-[#177245]">
                  Maximum score tier reached
                </span>
              )}
            </div>

            {/* Spectrum Score Scale: Red -> Light Red -> Orange -> Yellow -> Light Green -> Strong Green */}
            <div className="mt-4">
              <div
                className="relative h-3 w-full rounded-full bg-[#E8EEF7]"
                role="progressbar"
                aria-valuenow={rw.overallScore}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`ATS score ${rw.overallScore} out of 100, potential ${potentialLabel}`}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${fillWidthPct}%`,
                    backgroundImage:
                      "linear-gradient(90deg, #D9535F 0%, #E7746B 18%, #EC9750 40%, #E3C152 62%, #A6C853 82%, #479B46 100%)",
                    backgroundSize: `${(100 / fillWidthPct) * 100}% 100%`,
                  }}
                />
                {/* Vertical White Marker Showing Exact Current Standing */}
                <div
                  className="absolute top-1/2 h-5 w-[4px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-1 ring-black/20 shadow-xs transition-all duration-500"
                  style={{ left: `${pinLeftPct}%` }}
                  title={`Current score: ${rw.overallScore}/100`}
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[10px] font-medium text-[#82858E]">
                <span>0 · Weak</span>
                <span>45 · Fair</span>
                <span>65 · Solid</span>
                <span>80 · Strong</span>
                <span className="text-[#177245] font-semibold">90+ · Top Tier</span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F4FA] pt-2.5">
              <button
                type="button"
                onClick={onOpenScoringModal}
                className="inline-flex items-center gap-1.5 text-left text-[11.5px] text-[#565D7A] transition-colors hover:text-[#1B1C1F]"
              >
                <span>Based on {rw.checksCount} recruiter and ATS screening checks.</span>
                <Info className="h-3.5 w-3.5 shrink-0 text-[#82858E]" aria-hidden />
              </button>

              <span className="text-[11px] font-medium text-[#565D7A]">
                Marker = where you stand now
              </span>
            </div>
          </div>
        );
      })()}

      {/* What's working */}
      {rw.whatsWorking.length > 0 ? (
        <section className="flex flex-col gap-2.5">
          <div>
            <h3 className="text-[16px] font-bold tracking-tight text-[#1B1C1F]">What's working</h3>
            <p className="text-[12.5px] text-[#565D7A]">
              Your resume passes these recruiter and ATS checks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {visibleWorking.map((check) => (
              <button
                key={check.id}
                type="button"
                onClick={() => onSelectCheck(check.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#CBEBDA] bg-[#E9F6EF] px-3 py-1 text-[12.5px] font-medium text-[#177245] transition-colors hover:bg-[#DCF1E5]"
              >
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{check.title}</span>
                <span className="font-semibold">10/10</span>
                <ChevronRight className="h-3 w-3 opacity-75" aria-hidden />
              </button>
            ))}

            {hiddenWorkingCount > 0 ? (
              <button
                type="button"
                onClick={() => setShowAllWorking((prev) => !prev)}
                className="inline-flex items-center rounded-full border border-[#DBE3EF] bg-white px-3 py-1 text-[12px] font-medium text-[#565D7A] transition-colors hover:bg-[#F8FAFD]"
              >
                {showAllWorking ? "Show fewer" : `+${hiddenWorkingCount} more`}
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* What to fix */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-bold tracking-tight text-[#1B1C1F]">What to fix</h3>
            <p className="text-[12.5px] text-[#565D7A]">
              {fixTab === "core"
                ? "Sorted by impact — start at the top."
                : "Compare your resume against a specific role or job description."}
            </p>
          </div>

          <div className="inline-flex rounded-full border border-[#D6D9EA] bg-white p-0.5" role="tablist" aria-label="Checks mode">
            <button
              type="button"
              role="tab"
              aria-selected={fixTab === "core"}
              onClick={() => setFixTab("core")}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                fixTab === "core"
                  ? "bg-[#1F3A5F] text-white"
                  : "text-[#565D7A] hover:text-[#1B1C1F]"
              }`}
            >
              Core
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={fixTab === "targeting"}
              onClick={() => setFixTab("targeting")}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                fixTab === "targeting"
                  ? "bg-[#1F3A5F] text-white"
                  : "text-[#565D7A] hover:text-[#1B1C1F]"
              }`}
            >
              Targeting
            </button>
          </div>
        </div>

        {fixTab === "core" ? (
          rw.whatToFix.length > 0 ? (
            <div className="overflow-hidden rounded-2xl border border-[#DBE3EF] bg-white shadow-2xs">
              {visibleFixes.map((check) => (
                <button
                  key={check.id}
                  type="button"
                  onClick={() => onSelectCheck(check.id)}
                  className="flex w-full items-center gap-3.5 border-b border-[#E5E7F2] px-4 py-3.5 text-left transition-colors last:border-b-0 hover:bg-[#F8FAFD]"
                >
                  <span
                    className={`flex h-9 w-11 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold tabular-nums ${checkBadgeClasses(check.score)}`}
                  >
                    {check.score}
                    <span className="text-[10.5px] font-medium opacity-70">/10</span>
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-[#1B1C1F]">{check.title}</p>
                    <p className="mt-0.5 truncate text-[12.5px] text-[#565D7A]">{check.summary}</p>
                  </div>

                  <span className="shrink-0 rounded-full bg-[#EEF1FB] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#4338CA] tabular-nums">
                    +{check.pointsGain} {check.pointsGain === 1 ? "pt" : "pts"}
                  </span>

                  <ChevronRight className="h-4 w-4 shrink-0 text-[#82858E]" aria-hidden />
                </button>
              ))}

              {hiddenFixesCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setShowAllFixes((prev) => !prev)}
                  className="flex w-full items-center justify-center gap-1.5 border-b border-[#E5E7F2] bg-[#FAFBFD] py-3 text-xs font-semibold text-[#2F3B51] transition-colors hover:bg-[#F1F5FB]"
                >
                  <span>{showAllFixes ? "Show fewer checks" : `Show ${hiddenFixesCount} more checks`}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${showAllFixes ? "rotate-180" : ""}`}
                    aria-hidden
                  />
                </button>
              ) : null}

              <div className="bg-[#FAFBFD] px-4 py-2.5 text-center text-[11.5px] text-[#565D7A]">
                At least <span className="font-semibold text-[#1B1C1F]">+{rw.totalPointsGain} points</span> available across these fixes
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-[#CBEBDA] bg-[#E9F6EF] p-4 text-sm font-medium text-[#177245]">
              <Check className="h-5 w-5 shrink-0" aria-hidden />
              All {rw.checksCount} core recruiter and ATS checks passed!
            </div>
          )
        ) : (
          /* Targeting Tab — Optional JD Keyword & Relevancy Check */
          <div className="flex flex-col gap-4 rounded-2xl border border-[#DBE3EF] bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1B1C1F]">
              <Target className="h-4 w-4 text-[#5346E0]" aria-hidden />
              Target Role Keyword Match (Optional)
            </div>

            {savedJds.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="targeting-jd-select" className="text-xs font-medium text-[#565D7A]">
                  Pick a saved job description
                </Label>
                <Select
                  value={draftJdId}
                  onValueChange={(val) => {
                    setDraftJdId(val);
                    setDraftJdText("");
                    onTargetWithJd({ jdId: val });
                  }}
                >
                  <SelectTrigger id="targeting-jd-select" className="h-9 text-xs">
                    <SelectValue placeholder="Choose a saved job description…" />
                  </SelectTrigger>
                  <SelectContent>
                    {savedJds.map((jd) => (
                      <SelectItem key={jd._id} value={jd._id}>
                        {jd.title || jd.fileName || "Saved JD"}
                        {jd.company ? ` — ${jd.company}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="targeting-jd-text" className="text-xs font-medium text-[#565D7A]">
                Or paste target job description text
              </Label>
              <Textarea
                id="targeting-jd-text"
                rows={4}
                value={draftJdText}
                onChange={(e) => {
                  setDraftJdText(e.target.value);
                  setDraftJdId("");
                }}
                placeholder="Paste a job posting (minimum 20 characters) to check required skill overlap…"
                className="text-xs"
              />
              <Button
                type="button"
                size="sm"
                disabled={targetingBusy || draftJdText.trim().length < 20}
                onClick={() => onTargetWithJd({ jdText: draftJdText.trim() })}
                className="self-end bg-[#1F3A5F] text-xs text-white hover:bg-[#172B47]"
              >
                {targetingBusy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
                Check Keyword Match
              </Button>
            </div>

            {report.jobMatchScore !== null ? (
              <div className="flex flex-col gap-3 border-t border-[#E5E7F2] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1B1C1F]">
                    Relevancy Score{report.parsedJd?.title ? ` — ${report.parsedJd.title}` : ""}
                  </span>
                  <span className={`text-sm font-bold ${scoreBandInfo(report.jobMatchScore).textClass}`}>
                    {report.jobMatchScore}/100 ({report.matchPercent ?? 0}% match)
                  </span>
                </div>

                {report.missingSkills.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11.5px] font-semibold text-[#C44424]">
                      Missing keywords from JD ({report.missingSkills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {report.missingSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 rounded-full border border-[#F5C6CB] bg-[#FDECE8] px-2.5 py-0.5 text-[11px] font-medium text-[#C44424]"
                        >
                          <XCircle className="h-3 w-3" aria-hidden />
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {report.matchedSkills.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11.5px] font-semibold text-[#177245]">
                      Matched skills ({report.matchedSkills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {report.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 rounded-full border border-[#CBEBDA] bg-[#E9F6EF] px-2.5 py-0.5 text-[11px] font-medium text-[#177245]"
                        >
                          <Check className="h-3 w-3" aria-hidden />
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </section>

      {/* Bottom Dark Navy AutoFix Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#24365E] p-5 text-white shadow-xs">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
            <Sparkles className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h4 className="text-[14.5px] font-semibold leading-snug text-white">
              Fix your whole resume with AutoFix
            </h4>
            <p className="mt-1 text-[12.5px] leading-relaxed text-slate-200/90">
              AutoFix applies the fixes in this report, rewrites weak bullets into an ATS template, and gives you a stronger version in seconds.
            </p>
          </div>
        </div>

        <Button
          type="button"
          disabled={autoFixing}
          onClick={onRunAutoFix}
          className="shrink-0 rounded-lg bg-[#5346E0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4438CA]"
        >
          {autoFixing ? (
            <>
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
              Fixing…
            </>
          ) : (
            "Run AutoFix"
          )}
        </Button>
      </div>
    </div>
  );
}
