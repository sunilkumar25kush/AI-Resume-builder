import { AlertTriangle, CheckCircle2, FileCheck2, Gauge, Info, Target, XCircle } from "lucide-react";

import type { AtsFactor, AtsReport } from "@/api/ats";
import { ScoreRing } from "@/components/resumes/ScoreRing";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface ScoreBreakdownGridProps {
  report: AtsReport;
  baselineReport?: AtsReport | null;
}

function DeltaBadge({ current, previous }: { current: number | null; previous?: number | null }) {
  if (current === null || previous === null || previous === undefined) return null;
  const diff = current - previous;
  if (diff === 0) return null;
  return (
    <Badge
      variant="outline"
      className={
        diff > 0
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px]"
          : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[11px]"
      }
    >
      {diff > 0 ? `+${diff}` : diff} pts
    </Badge>
  );
}

function FactorList({ factors }: { factors: AtsFactor[] }) {
  return (
    <ul className="space-y-2 pt-2 border-t text-xs">
      {factors.map((factor) => (
        <li key={factor.label} className="flex items-start gap-2">
          {factor.ok ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
          ) : (
            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-foreground">{factor.label}</span>
              {typeof factor.score === "number" && (
                <span className="text-muted-foreground font-mono">{factor.score}%</span>
              )}
            </div>
            <p className="text-muted-foreground">{factor.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ScoreBreakdownGrid({ report, baselineReport }: ScoreBreakdownGridProps) {
  const jobMatchFactors = report.factors?.jobMatch ?? [];
  const qualityFactors = report.factors?.resumeQuality ?? [];
  const parsingFactors = report.factors?.parsingCompatibility ?? [];

  return (
    <div className="flex flex-col gap-5">
      {/* Three Separated Scores */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 1. Job Match Score */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Target className="h-4 w-4 text-primary" aria-hidden />
                Job Match Score
              </CardTitle>
              <DeltaBadge current={report.jobMatchScore} previous={baselineReport?.jobMatchScore} />
            </div>
            <CardDescription className="text-xs">
              Required skills, keyword overlap, and role alignment against the target JD.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-4">
            {report.jobMatchScore !== null ? (
              <>
                <div className="flex items-center gap-4">
                  <ScoreRing score={report.jobMatchScore} />
                  <div className="text-xs space-y-1 text-muted-foreground">
                    <p>
                      Skill match: <strong className="text-foreground">{report.matchPercent ?? 0}%</strong>
                    </p>
                    <p>
                      Keyword density: <strong className="text-foreground">{report.keywordDensity ?? 0}%</strong>
                    </p>
                    {report.sectionRelevance && (
                      <p>
                        Exp alignment: <strong className="text-foreground">{report.sectionRelevance.experience}%</strong>
                      </p>
                    )}
                  </div>
                </div>
                {jobMatchFactors.length > 0 && <FactorList factors={jobMatchFactors} />}
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
                <p className="font-medium text-foreground">No Job Description Added</p>
                <p className="mt-1">Add a job description in Step 2 to compute keyword and role match.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 2. Resume Quality Score */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Gauge className="h-4 w-4 text-primary" aria-hidden />
                Resume Quality Score
              </CardTitle>
              <DeltaBadge current={report.resumeQualityScore} previous={baselineReport?.resumeQualityScore} />
            </div>
            <CardDescription className="text-xs">
              Section completeness, quantified results, action verbs, and length balance.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <ScoreRing score={report.resumeQualityScore} />
              <div className="text-xs space-y-1 text-muted-foreground">
                <p>
                  Checks passed:{" "}
                  <strong className="text-foreground">
                    {qualityFactors.filter((f) => f.ok).length} / {qualityFactors.length}
                  </strong>
                </p>
                <p>
                  Total words: <strong className="text-foreground">{report.totalWords}</strong>
                </p>
              </div>
            </div>
            <div className="max-h-60 overflow-y-auto pr-1">
              <FactorList factors={qualityFactors} />
            </div>
          </CardContent>
        </Card>

        {/* 3. Parsing Compatibility Score */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <FileCheck2 className="h-4 w-4 text-primary" aria-hidden />
                Parsing Compatibility
              </CardTitle>
              <DeltaBadge
                current={report.parsingCompatibilityScore}
                previous={baselineReport?.parsingCompatibilityScore}
              />
            </div>
            <CardDescription className="text-xs">
              Extractability of contact fields, headings, structured dates, and clean text.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <ScoreRing score={report.parsingCompatibilityScore} />
              <div className="text-xs space-y-1 text-muted-foreground">
                <p>
                  Composite guidance:{" "}
                  <strong className="text-foreground">{report.atsScore}/100</strong>
                </p>
                <DeltaBadge current={report.atsScore} previous={baselineReport?.atsScore} />
              </div>
            </div>
            <div className="max-h-60 overflow-y-auto pr-1">
              <FactorList factors={parsingFactors} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section Relevance & Keyword Coverage (when JD provided) */}
      {report.jobMatchScore !== null && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Section Relevance Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {[
                { label: "Professional Summary Relevance", value: report.sectionRelevance?.summary ?? 0 },
                { label: "Work Experience Relevance", value: report.sectionRelevance?.experience ?? 0 },
                { label: "Projects Relevance", value: report.sectionRelevance?.projects ?? 0 },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{row.label}</span>
                    <span className="font-mono text-muted-foreground">{row.value}%</span>
                  </div>
                  <Progress value={row.value} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Keyword & Skill Matching</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <p className="mb-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                  Matched ({report.matchedSkills.length})
                </p>
                {report.matchedSkills.length === 0 ? (
                  <p className="text-muted-foreground">No direct required-skill matches found yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {report.matchedSkills.map((s) => (
                      <Badge
                        key={s}
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="mb-1.5 flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                  Missing Relevant Keywords ({(report.missingKeywords ?? report.missingSkills).length})
                </p>
                {(report.missingKeywords ?? report.missingSkills).length === 0 ? (
                  <p className="text-muted-foreground">Great coverage — no missing keywords detected.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {(report.missingKeywords ?? report.missingSkills).map((s) => (
                      <Badge
                        key={s}
                        variant="outline"
                        className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                      >
                        + {s}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Honest Score Methodology Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border bg-muted/30 p-3.5 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
        <p>
          {report.disclaimer ||
            "Scores measure deterministic keyword overlap, section completeness, and parser readability against a configurable rubric. They are guidance only and do not guarantee ATS pass-through or hiring outcomes."}
        </p>
      </div>
    </div>
  );
}
