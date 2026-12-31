import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
} from "lucide-react";

import { ScoreRing } from "@/components/resumes/ScoreRing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { JobDescription, Optimization, Resume } from "@/types";

interface LiveAtsInsightsCardProps {
  resumes: Resume[];
  jds: JobDescription[];
  optimizations: Optimization[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  className?: string;
}

function formatShortDate(value?: string): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStalenessNote(
  optimization: Optimization,
  resume: Resume | undefined,
  jd: JobDescription | undefined,
): string | null {
  const analyzedMs = new Date(optimization.createdAt).getTime();
  if (!Number.isFinite(analyzedMs)) return null;

  if (resume?.updatedAt) {
    const resumeUpdatedMs = new Date(resume.updatedAt).getTime();
    if (resumeUpdatedMs > analyzedMs + 1500) {
      return "Resume was edited after this analysis — score may be outdated.";
    }
  }
  if (!jd) {
    return "Target job description was removed or modified — run a fresh check.";
  }
  if (jd.updatedAt) {
    const jdUpdatedMs = new Date(jd.updatedAt).getTime();
    if (jdUpdatedMs > analyzedMs + 1500) {
      return "Job description changed after this analysis — score may be outdated.";
    }
  }
  return null;
}

function getImprovementStatus(
  optimization: Optimization,
  resume: Resume | undefined,
  staleNote: string | null,
): { label: string; tone: "emerald" | "amber" | "neutral" } {
  if (staleNote) {
    return { label: "Needs Recalculation", tone: "amber" };
  }
  const missingCount = optimization.result.missingSkills?.length ?? 0;
  const suggestionCount = optimization.result.changes?.length ?? 0;
  const appliedCount = resume?.aiChanges?.length ?? 0;

  if (missingCount === 0 && (optimization.result.weakBullets?.length ?? 0) === 0) {
    return { label: "Strong Match", tone: "emerald" };
  }
  if (appliedCount > 0) {
    return { label: `${appliedCount} Improvements Applied`, tone: "emerald" };
  }
  if (suggestionCount > 0) {
    return { label: `${suggestionCount} Improvements Available`, tone: "amber" };
  }
  return { label: `${missingCount} Missing Skills Found`, tone: "neutral" };
}

export function LiveAtsInsightsCard({
  resumes,
  jds,
  optimizations,
  loading,
  error,
  onRetry,
  className,
}: LiveAtsInsightsCardProps) {
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [showMethodology, setShowMethodology] = useState(false);

  // Deduplicate latest optimization per resumeId so each analyzed resume appears once in switcher
  const latestByResumeId = useMemo(() => {
    const map = new Map<string, Optimization>();
    for (const opt of optimizations) {
      if (!map.has(opt.resumeId)) {
        map.set(opt.resumeId, opt);
      }
    }
    return map;
  }, [optimizations]);

  const analyzedResumeOptions = useMemo(() => {
    return Array.from(latestByResumeId.entries()).map(([resumeId, opt]) => {
      const matchedResume = resumes.find((r) => r._id === resumeId);
      return {
        resumeId,
        label: matchedResume?.parsedData?.name?.trim() || matchedResume?.fileName || opt.resumeTitle || "Saved Resume",
        optimization: opt,
        resume: matchedResume,
      };
    });
  }, [latestByResumeId, resumes]);

  // Default to latest relevant analysis (preferring a resume still in workspace)
  useEffect(() => {
    if (analyzedResumeOptions.length === 0) {
      if (selectedResumeId) setSelectedResumeId("");
      return;
    }
    const stillValid = analyzedResumeOptions.some((o) => o.resumeId === selectedResumeId);
    if (!stillValid) {
      const preferred =
        analyzedResumeOptions.find((o) => Boolean(o.resume)) ?? analyzedResumeOptions[0];
      setSelectedResumeId(preferred.resumeId);
    }
  }, [analyzedResumeOptions, selectedResumeId]);

  const activeEntry = useMemo(
    () =>
      analyzedResumeOptions.find((o) => o.resumeId === selectedResumeId) ??
      analyzedResumeOptions[0] ??
      null,
    [analyzedResumeOptions, selectedResumeId],
  );

  const activeOpt = activeEntry?.optimization ?? null;
  const activeResume = activeEntry?.resume;
  const activeJd = useMemo(
    () => (activeOpt ? jds.find((j) => j._id === activeOpt.jdId) : undefined),
    [activeOpt, jds],
  );

  const staleNote = activeOpt ? getStalenessNote(activeOpt, activeResume, activeJd) : null;
  const improvementStatus = activeOpt
    ? getImprovementStatus(activeOpt, activeResume, staleNote)
    : null;

  const qualityScore = activeOpt?.result.breakdown?.resumeQualityScore ?? null;
  const jobMatchScore = activeOpt?.result.breakdown?.jobMatchScore ?? activeOpt?.result.matchPercent ?? null;
  const intelligenceHref = activeEntry
    ? `/intelligence?resumeId=${activeEntry.resumeId}`
    : "/intelligence";

  return (
    <Card className={className ? `flex flex-col ${className}` : "lg:col-span-5 flex flex-col"}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Brain className="h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span className="truncate">Live ATS Insights</span>
            </CardTitle>
            <CardDescription className="mt-1">
              ATS match score, target role, and keyword gaps from your latest scan.
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 text-muted-foreground"
            onClick={() => setShowMethodology((prev) => !prev)}
            aria-label="Toggle ATS score methodology"
            aria-expanded={showMethodology}
            title="Score methodology"
          >
            <Info className="h-4 w-4" aria-hidden />
          </Button>
        </div>

        {/* Multi-resume switcher when >1 analyzed resume exists */}
        {analyzedResumeOptions.length > 1 && (
          <div className="pt-2">
            <Select value={activeEntry?.resumeId ?? ""} onValueChange={setSelectedResumeId}>
              <SelectTrigger className="h-8 text-xs" aria-label="Select analyzed resume">
                <SelectValue placeholder="Switch analyzed resume" />
              </SelectTrigger>
              <SelectContent>
                {analyzedResumeOptions.map((item) => (
                  <SelectItem key={item.resumeId} value={item.resumeId}>
                    {item.label} — ATS {item.optimization.result.atsScore}/100
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-between gap-4">
        {/* 1. Loading state */}
        {loading && optimizations.length === 0 ? (
          <div className="space-y-3" data-testid="ats-insights-loading">
            <div className="flex items-center gap-4">
              <Skeleton className="h-28 w-28 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-5 w-2/3" />
              </div>
            </div>
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : /* 2. Error state */ error && optimizations.length === 0 ? (
          <div
            role="alert"
            className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-center"
          >
            <AlertCircle className="h-7 w-7 text-destructive" aria-hidden />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Unable to load ATS insights</p>
              <p className="text-xs text-muted-foreground">{error}</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Retry
            </Button>
          </div>
        ) : /* 3. Empty state */ !activeOpt ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center">
            <Brain className="h-7 w-7 text-muted-foreground" aria-hidden />
            <div className="space-y-1">
              <p className="text-sm font-medium">No ATS analysis recorded yet</p>
              <p className="text-xs text-muted-foreground">
                Run Resume Intelligence against a target job description to view real matched keywords, missing skills, and ATS scores.
              </p>
            </div>
          </div>
        ) : (
          /* 4. Success state */
          <div className="space-y-3.5">
            {staleNote && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-300"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{staleNote}</span>
              </div>
            )}

            <div className="flex items-center gap-4">
              <div className="shrink-0 flex flex-col items-center gap-1">
                <ScoreRing score={activeOpt.result.atsScore} />
                <span className="text-[11px] font-medium text-muted-foreground">Est. ATS Match</span>
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="line-clamp-2 text-sm font-semibold text-foreground leading-snug" title={activeOpt.jdTitle}>
                  Target: {activeOpt.jdTitle || activeJd?.title || "Target Role"}
                </p>
                {(activeOpt.jdCompany || activeJd?.company) && (
                  <p className="truncate text-xs text-muted-foreground">
                    {activeOpt.jdCompany || activeJd?.company}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  {jobMatchScore !== null && (
                    <Badge variant="secondary" className="text-[11px]">
                      Job Align: {jobMatchScore}%
                    </Badge>
                  )}
                  {qualityScore !== null ? (
                    <Badge variant="outline" className="text-[11px]">
                      Resume Quality: {qualityScore}/100
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[11px]">
                      Density: {activeOpt.result.keywordDensity}%
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden />
                    {formatShortDate(activeOpt.createdAt)}
                  </span>
                  {improvementStatus && (
                    <Badge
                      variant="outline"
                      className={
                        improvementStatus.tone === "emerald"
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px]"
                          : improvementStatus.tone === "amber"
                            ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px]"
                            : "text-[10px]"
                      }
                    >
                      {improvementStatus.label}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Matched & Missing Keywords */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border p-2.5 space-y-1.5">
                <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  Matched ({activeOpt.result.matchedSkills.length})
                </p>
                {activeOpt.result.matchedSkills.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">None matched yet</p>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {activeOpt.result.matchedSkills.slice(0, 4).map((skill) => (
                      <Badge
                        key={skill}
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px]"
                      >
                        {skill}
                      </Badge>
                    ))}
                    {activeOpt.result.matchedSkills.length > 4 && (
                      <span className="text-[10px] text-muted-foreground self-center">
                        +{activeOpt.result.matchedSkills.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-lg border p-2.5 space-y-1.5">
                <p className="flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  Missing ({activeOpt.result.missingSkills.length})
                </p>
                {activeOpt.result.missingSkills.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">No missing skills detected</p>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {activeOpt.result.missingSkills.slice(0, 4).map((skill) => (
                      <Badge
                        key={skill}
                        variant="outline"
                        className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[10px]"
                      >
                        + {skill}
                      </Badge>
                    ))}
                    {activeOpt.result.missingSkills.length > 4 && (
                      <span className="text-[10px] text-muted-foreground self-center">
                        +{activeOpt.result.missingSkills.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {showMethodology && (
          <div className="rounded-xl border bg-muted/40 p-3 text-[11px] text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Score Methodology:</strong> Estimated ATS Match blends deterministic JD keyword &amp; required-skill alignment (40%), general Resume Quality structure checks (35%), and Parsing Compatibility (25%). Scores are guidance only and never guarantee ATS acceptance.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
          <Button asChild className="flex-1">
            <Link to={intelligenceHref}>
              {staleNote ? "Recalculate Score" : "Open Resume Intelligence"}
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
            </Link>
          </Button>
          {activeOpt && (
            <Button asChild variant="outline">
              <Link to={`/optimize/${activeOpt._id}`}>View Report</Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
