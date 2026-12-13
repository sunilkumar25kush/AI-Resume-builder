import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { CheckCircle2, FileSearch, FileText, Gauge, PenLine, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "@/lib/toast";

import { atsApi, type AtsReport } from "@/api/ats";
import { getApiErrorMessage } from "@/api/client";
import { resumesApi } from "@/api/resumes";
import { Ring, TextDots } from "@/components/loading-ui";
import { ScoreRing } from "@/components/resumes/ScoreRing";
import { UploadDropzone } from "@/components/resumes/UploadDropzone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useResumesStore } from "@/stores/resumes";
import type { Resume } from "@/types";

/**
 * Resume-only ATS Check — upload a resume (or pick a saved one) to get an
 * instant deterministic ATS compatibility score, parsing audit, and checklist
 * without requiring any job description.
 */
export default function AtsCheckPage() {
  const { items: resumes, fetch: fetchResumes, prepend: prependResume } = useResumesStore();

  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [uploadedResume, setUploadedResume] = useState<Resume | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [report, setReport] = useState<AtsReport | null>(null);

  useEffect(() => {
    void fetchResumes();
  }, [fetchResumes]);

  const activeResume = useMemo(
    () => resumes.find((r) => r._id === selectedResumeId) ?? uploadedResume ?? null,
    [resumes, selectedResumeId, uploadedResume],
  );

  const runAtsCheck = async (resumeId: string) => {
    if (!resumeId) return;
    setChecking(true);
    try {
      const result = await atsApi.evaluate({ resumeId });
      setReport(result);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setChecking(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (uploading || checking) return;
    setUploading(true);
    setProgress(0);
    setReport(null);
    try {
      const resume = await resumesApi.upload(file, setProgress);
      prependResume(resume);
      setUploadedResume(resume);
      setSelectedResumeId(resume._id);
      const result = await atsApi.evaluate({ resumeId: resume._id });
      setReport(result);
      toast.success("Resume parsed — ATS score ready");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setUploading(false);
      setProgress(null);
    }
  };

  const handleSelectSavedResume = (resumeId: string) => {
    setSelectedResumeId(resumeId);
    setUploadedResume(null);
    setReport(null);
    if (resumeId) {
      void runAtsCheck(resumeId);
    }
  };

  const passedCount = report?.checklist?.filter((item) => item.ok).length ?? 0;
  const totalChecks = report?.checklist?.length ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
            <FileSearch className="h-7 w-7 text-primary" aria-hidden />
            ATS Check
          </h1>
          <Badge variant="secondary" className="text-xs font-medium">
            No JD Required
          </Badge>
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Upload your resume to get an instant ATS compatibility score, parsing audit, and actionable checklist — no job description needed.
        </p>
      </section>

      {/* Primary Upload + Optional Saved Resume Selector */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">Upload Your Resume for Instant ATS Scan</CardTitle>
          <CardDescription>
            Drop a PDF or DOCX file below and your ATS score will be calculated automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <UploadDropzone
            uploading={uploading}
            progress={progress}
            onFile={(file) => void handleFileUpload(file)}
            copyTitle="Drag & drop your resume here"
            copyHint="or click to browse — PDF or DOCX, up to 10 MB"
            ariaLabel="Upload resume for ATS check"
          />

          {resumes.length > 0 ? (
            <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
              <div className="flex flex-1 flex-col gap-1.5">
                <Label htmlFor="saved-resume-select" className="text-xs font-medium text-muted-foreground">
                  Or check an already saved resume ({resumes.length})
                </Label>
                <Select value={selectedResumeId} onValueChange={handleSelectSavedResume}>
                  <SelectTrigger id="saved-resume-select" className="w-full">
                    <SelectValue placeholder="Choose a saved resume to scan…" />
                  </SelectTrigger>
                  <SelectContent>
                    {resumes.map((resume) => (
                      <SelectItem key={resume._id} value={resume._id}>
                        {resume.parsedData?.name ? `${resume.parsedData.name} (${resume.fileName})` : resume.fileName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {activeResume ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void runAtsCheck(activeResume._id)}
                  disabled={checking || uploading}
                  className="shrink-0"
                >
                  <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden />
                  Re-check Score
                </Button>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {checking ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center" aria-busy="true">
          <Ring className="h-8 w-8 text-primary" aria-hidden />
          <p className="text-sm font-medium">
            <TextDots>Scanning resume structure & ATS readability</TextDots>
          </p>
        </div>
      ) : null}

      {!checking && report && activeResume ? (
        <section className="flex flex-col gap-6" aria-live="polite">
          {/* Result Header */}
          <Card>
            <CardContent className="grid gap-6 p-6 md:grid-cols-[auto_1fr] md:items-center">
              <div className="flex flex-col items-center gap-2 md:pr-4">
                <ScoreRing score={report.atsScore} />
                <span className="text-xs font-medium text-muted-foreground">Overall ATS Score</span>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                      <h2 className="truncate text-lg font-semibold">
                        {activeResume.parsedData?.name || activeResume.fileName}
                      </h2>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {activeResume.fileName} · {report.totalWords} words · {passedCount} of {totalChecks} checks passed
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/resumes/${activeResume._id}/edit`}>
                        <PenLine className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                        Edit Resume
                      </Link>
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5 rounded-lg border bg-muted/30 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Gauge className="h-3.5 w-3.5 text-primary" aria-hidden />
                        Resume Quality
                      </span>
                      <span className="font-semibold">{report.resumeQualityScore}%</span>
                    </div>
                    <Progress value={report.resumeQualityScore} className="h-2" aria-label={`Resume quality ${report.resumeQualityScore}%`} />
                  </div>

                  <div className="flex flex-col gap-1.5 rounded-lg border bg-muted/30 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden />
                        Parsing Compatibility
                      </span>
                      <span className="font-semibold">{report.parsingCompatibilityScore}%</span>
                    </div>
                    <Progress value={report.parsingCompatibilityScore} className="h-2" aria-label={`Parsing compatibility ${report.parsingCompatibilityScore}%`} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Parsing & Structure Checklist */}
          <div className="grid gap-6 lg:grid-cols-2">
            {report.factors?.parsingCompatibility?.length ? (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Parser Readability Audit</CardTitle>
                  <CardDescription>How cleanly automated ATS parsers extract your core sections</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2.5">
                  {report.factors.parsingCompatibility.map((factor) => (
                    <div key={factor.label} className="flex items-start gap-2.5 rounded-lg bg-muted/50 p-3">
                      {factor.ok ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
                      )}
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium">{factor.label}</span>
                        <span className="text-xs text-muted-foreground">{factor.detail}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : null}

            <Card className={report.factors?.parsingCompatibility?.length ? "" : "lg:col-span-2"}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">ATS Readiness Checklist</CardTitle>
                <CardDescription>Actionable formatting and content checks across your resume</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5">
                {report.checklist.map((item) => (
                  <div key={item.label} className="flex items-start gap-2.5 rounded-lg bg-muted/50 p-3">
                    {item.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
                    )}
                    <div className="flex flex-col gap-0.5">
                      <span className={item.ok ? "text-sm font-medium" : "text-sm font-medium text-amber-700 dark:text-amber-400"}>
                        {item.label}
                      </span>
                      {!item.ok ? <span className="text-xs text-muted-foreground">{item.hint}</span> : null}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {report.disclaimer ? (
            <p className="text-xs text-muted-foreground">{report.disclaimer}</p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
