import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Brain,
  Briefcase,
  CheckCircle2,
  FileText,
  Gauge,
  Lightbulb,
  Loader2,
  PenLine,
  RefreshCw,
  Sparkles,
  Upload,
} from "lucide-react";

import { atsApi, type AtsReport } from "@/api/ats";
import { getApiErrorMessage } from "@/api/client";
import { jdsApi } from "@/api/jds";
import { optimizationsApi } from "@/api/optimizations";
import { resumesApi } from "@/api/resumes";
import { OperationDisclosure } from "@/components/billing/OperationDisclosure";
import {
  ScoreBreakdownGrid,
} from "@/components/intelligence/ScoreBreakdownGrid";
import {
  applyAcceptedSuggestions,
  type ReviewableSuggestion,
  type SuggestionDecisionStatus,
} from "@/components/intelligence/applySuggestions";
import { SuggestionReviewList } from "@/components/intelligence/SuggestionReviewList";
import { Ring, TextDots } from "@/components/loading-ui";
import { UploadDropzone } from "@/components/resumes/UploadDropzone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useJdsStore } from "@/stores/jds";
import { useOptimizationsStore } from "@/stores/optimizations";
import { useResumesStore } from "@/stores/resumes";
import type { JobDescription, Optimization, ParsedResumeData, Resume } from "@/types";

const STEPS = [
  { id: 0, label: "Select Resume", short: "1. Resume" },
  { id: 1, label: "Job Description", short: "2. Job Desc" },
  { id: 2, label: "ATS Analysis", short: "3. Analysis" },
  { id: 3, label: "AI Optimization", short: "4. Optimize" },
  { id: 4, label: "Apply & Recalculate", short: "5. Apply" },
  { id: 5, label: "Open Editor", short: "6. Editor" },
] as const;

const MIN_JD_CHARS = 20;

export default function ResumeIntelligencePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryResumeId = searchParams.get("resumeId") ?? "";

  const {
    items: resumes,
    loading: loadingResumes,
    fetch: fetchResumes,
    prepend: prependResume,
    update: updateResumeInStore,
  } = useResumesStore();
  const { items: savedJds, fetch: fetchJds, prepend: prependJd } = useJdsStore();
  const { prepend: prependOptimization } = useOptimizationsStore();

  const [step, setStep] = useState(0);

  // Step 1 state
  const [resumeSource, setResumeSource] = useState<"saved" | "upload">("saved");
  const [selectedResumeId, setSelectedResumeId] = useState<string>(queryResumeId);
  const [directResume, setDirectResume] = useState<Resume | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Step 2 state (JD optional)
  const [useJobDescription, setUseJobDescription] = useState<boolean>(true);
  const [jdText, setJdText] = useState<string>("");
  const [parsedJd, setParsedJd] = useState<JobDescription | null>(null);
  const [lastParsedJdText, setLastParsedJdText] = useState<string>("");

  // Step 3 state (ATS Analysis)
  const [analyzingAts, setAnalyzingAts] = useState(false);
  const [atsError, setAtsError] = useState<string | null>(null);
  const [baselineReport, setBaselineReport] = useState<AtsReport | null>(null);
  const [recalculatedReport, setRecalculatedReport] = useState<AtsReport | null>(null);
  const [recalculating, setRecalculating] = useState(false);

  // Step 4 & 5 state (AI Optimization + Review decisions)
  const [runningAi, setRunningAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [optimization, setOptimization] = useState<Optimization | null>(null);
  const [suggestions, setSuggestions] = useState<ReviewableSuggestion[]>([]);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);

  // Step 6 state
  const [savingToResume, setSavingToResume] = useState(false);

  useEffect(() => {
    void fetchResumes();
    void fetchJds();
  }, [fetchResumes, fetchJds]);

  // If linked directly from ResumeEditorPage (`?resumeId=...`), fetch that resume if not yet in list
  useEffect(() => {
    if (!queryResumeId) return;
    setSelectedResumeId(queryResumeId);
    const inList = resumes.find((r) => r._id === queryResumeId);
    if (!inList) {
      void resumesApi
        .get(queryResumeId)
        .then((r) => setDirectResume(r))
        .catch(() => {});
    }
  }, [queryResumeId, resumes]);

  useEffect(() => {
    if (!loadingResumes && resumes.length === 0 && !queryResumeId) {
      setResumeSource("upload");
    }
  }, [loadingResumes, resumes.length, queryResumeId]);

  useEffect(() => {
    if (!selectedResumeId && resumes.length > 0) {
      setSelectedResumeId(resumes[0]._id);
    }
  }, [resumes, selectedResumeId]);

  const activeResume: Resume | null = useMemo(() => {
    if (!selectedResumeId) return null;
    return resumes.find((r) => r._id === selectedResumeId) ?? (directResume?._id === selectedResumeId ? directResume : null);
  }, [resumes, selectedResumeId, directResume]);

  const handleUploadResume = async (file: File) => {
    setUploadError(null);
    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await resumesApi.upload(file, setUploadProgress);
      prependResume(uploaded);
      setSelectedResumeId(uploaded._id);
      setDirectResume(uploaded);
      setResumeSource("saved");
      setBaselineReport(null);
      setRecalculatedReport(null);
      setOptimization(null);
      setSuggestions([]);
      toast.success("Resume parsed — ready for job matching or ATS check");
    } catch (error) {
      const msg = getApiErrorMessage(error);
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleSelectSavedJd = (jdId: string) => {
    const found = savedJds.find((item) => item._id === jdId);
    if (!found) return;
    setUseJobDescription(true);
    setParsedJd(found);
    setJdText(found.text);
    setLastParsedJdText(found.text.trim());
    setBaselineReport(null);
    setRecalculatedReport(null);
    setOptimization(null);
  };

  const resolveOrCreateJd = async (): Promise<JobDescription | null> => {
    if (!useJobDescription) return null;
    const trimmed = jdText.trim();
    if (trimmed.length < MIN_JD_CHARS) {
      throw new Error(`Please paste at least ${MIN_JD_CHARS} characters of the job description (or choose "Analyze without JD").`);
    }
    if (parsedJd && lastParsedJdText === trimmed) {
      return parsedJd;
    }
    const created = await jdsApi.createFromText(trimmed);
    prependJd(created);
    setParsedJd(created);
    setLastParsedJdText(trimmed);
    return created;
  };

  const handleRunStep3Analysis = async () => {
    if (!activeResume) {
      toast.error("Please select or upload a resume first.");
      return;
    }
    setAtsError(null);
    setAnalyzingAts(true);
    try {
      const jd = await resolveOrCreateJd();
      const report = await atsApi.evaluate({
        resumeId: activeResume._id,
        jdId: jd?._id,
      });
      setBaselineReport(report);
      setRecalculatedReport(null);
      setStep(2);
      toast.success("ATS analysis completed");
    } catch (error) {
      const msg = error instanceof Error && !("response" in error) ? error.message : getApiErrorMessage(error);
      setAtsError(msg);
      toast.error(msg);
    } finally {
      setAnalyzingAts(false);
    }
  };

  const buildReviewableSuggestions = (opt: Optimization) => {
    return (opt.result.changes || []).map((change, idx) => ({
      id: `${change.section}-${change.type}-${idx}`,
      change,
      status: "pending" as SuggestionDecisionStatus,
      editedValue: change.value || "",
    }));
  };

  const handleRunStep4Optimization = async (forceRefresh = false) => {
    if (!activeResume) return;
    setAiError(null);
    setRunningAi(true);
    try {
      const jd = await resolveOrCreateJd();
      if (!jd) {
        toast.error("Add a job description in Step 2 to generate job-tailored AI suggestions.");
        setRunningAi(false);
        return;
      }
      const opt = await optimizationsApi.run(activeResume._id, jd._id, forceRefresh);
      prependOptimization(opt);
      setOptimization(opt);
      setSuggestions(buildReviewableSuggestions(opt));
      setStep(3);
      toast.success(
        opt.cached
          ? "Loaded cached AI optimization (resume & JD unchanged)"
          : "AI optimization suggestions generated",
      );
    } catch (error) {
      const msg = getApiErrorMessage(error);
      setAiError(msg);
      toast.error(msg);
    } finally {
      setRunningAi(false);
    }
  };

  const handleUpdateSuggestionStatus = (id: string, status: SuggestionDecisionStatus) => {
    setSuggestions((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    setRecalculatedReport(null);
  };

  const handleUpdateSuggestionValue = (id: string, value: string) => {
    setSuggestions((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, editedValue: value, status: item.status === "rejected" ? "accepted" : item.status }
          : item,
      ),
    );
    setRecalculatedReport(null);
  };

  const handleAcceptAllPending = () => {
    setSuggestions((prev) =>
      prev.map((item) => (item.status === "pending" ? { ...item, status: "accepted" } : item)),
    );
    setRecalculatedReport(null);
  };

  const handleUndoAllAccepted = () => {
    setSuggestions((prev) =>
      prev.map((item) => (item.status === "accepted" ? { ...item, status: "pending" } : item)),
    );
    setRecalculatedReport(null);
    toast.info("Reverted all accepted suggestions back to pending");
  };

  const handleRegenerateSuggestion = async (id: string) => {
    const target = suggestions.find((item) => item.id === id);
    if (!target || !optimization || regeneratingId) return;
    setRegeneratingId(id);
    try {
      const refreshed = await optimizationsApi.regenerateSuggestion(optimization._id, {
        section: target.change.section,
        type: target.change.type,
        targetIndex: target.change.targetIndex,
        original: target.change.original,
        currentValue: target.editedValue,
        reason: target.change.reason,
      });
      setSuggestions((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                change: refreshed,
                editedValue: refreshed.value || item.editedValue,
                status: item.status === "rejected" ? "pending" : item.status,
              }
            : item,
        ),
      );
      setRecalculatedReport(null);
      toast.success("Regenerated suggestion for this section");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setRegeneratingId(null);
    }
  };

  const workingParsedData: ParsedResumeData | null = useMemo(() => {
    if (!activeResume) return null;
    return applyAcceptedSuggestions(activeResume.parsedData, suggestions);
  }, [activeResume, suggestions]);

  const handleRecalculateScore = async () => {
    if (!activeResume || !workingParsedData) return;
    setRecalculating(true);
    try {
      const report = await atsApi.evaluate({
        resumeId: activeResume._id,
        jdId: useJobDescription ? parsedJd?._id : undefined,
        resumeData: workingParsedData,
      });
      setRecalculatedReport(report);
      toast.success("ATS score recalculated with your accepted edits");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setRecalculating(false);
    }
  };

  const handleSaveAndOpenEditor = async (openPreviewOnly = false) => {
    if (!activeResume || !workingParsedData || savingToResume) return;
    const acceptedCount = suggestions.filter((s) => s.status === "accepted").length;
    setSavingToResume(true);
    try {
      if (acceptedCount > 0) {
        const updated = await resumesApi.update(activeResume._id, {
          parsedData: workingParsedData,
          versionSource: "ai-optimization",
          versionNote: `Applied ${acceptedCount} Resume Intelligence edit(s)${parsedJd?.title ? ` for ${parsedJd.title}` : ""}`,
        });
        updateResumeInStore(updated);
        toast.success(`Saved ${acceptedCount} accepted improvement(s) to resume`);
      }
      navigate(openPreviewOnly ? `/resumes/${activeResume._id}` : `/resumes/${activeResume._id}/edit`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSavingToResume(false);
    }
  };

  const acceptedCount = suggestions.filter((s) => s.status === "accepted").length;
  const rejectedCount = suggestions.filter((s) => s.status === "rejected").length;
  const activeReport = recalculatedReport ?? baselineReport;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Brain className="h-3.5 w-3.5" aria-hidden />
            <span>Connected ATS + AI Optimization Studio</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Resume Intelligence</h1>
          <p className="text-sm text-muted-foreground">
            Analyze parsing compatibility, quality, and job keyword alignment, review AI suggestions side by side, and recalculate scores before editing.
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
          <Link to="/dashboard">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Dashboard
          </Link>
        </Button>
      </div>

      {/* 6-Step Progress Bar */}
      <nav aria-label="Resume Intelligence stages" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {STEPS.map((s) => {
          const isCurrent = step === s.id;
          const isReachable =
            s.id === 0 ||
            (s.id === 1 && Boolean(activeResume)) ||
            (s.id === 2 && Boolean(baselineReport)) ||
            ((s.id === 3 || s.id === 4 || s.id === 5) && (Boolean(optimization) || Boolean(baselineReport && !useJobDescription)));

          return (
            <button
              key={s.id}
              type="button"
              disabled={!isReachable}
              onClick={() => isReachable && setStep(s.id)}
              className={cn(
                "flex items-center justify-center rounded-xl border px-3 py-2 text-xs font-medium transition-colors text-center",
                isCurrent
                  ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                  : isReachable
                    ? "border-border bg-card text-foreground hover:border-primary/50"
                    : "border-border/50 bg-muted/30 text-muted-foreground/60 cursor-not-allowed",
              )}
            >
              <span className="truncate">{s.short}</span>
            </button>
          );
        })}
      </nav>

      <OperationDisclosure
        operation={step >= 3 ? "ai_optimization" : "ats_analysis"}
        secondaryOperation="ai_resume_generation"
      />

      {/* STEP 1: Select Resume */}
      {step === 0 && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="h-4 w-4 text-primary" aria-hidden />
                  Step 1 — Select or Upload Resume
                </CardTitle>
                <CardDescription>
                  Choose an existing saved resume, upload a PDF/DOCX file, or continue from your editor session.
                </CardDescription>
              </div>

              <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setResumeSource("saved")}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                    resumeSource === "saved" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground",
                  )}
                >
                  Saved ({resumes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setResumeSource("upload")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium transition-colors",
                    resumeSource === "upload" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground",
                  )}
                >
                  <Upload className="h-3 w-3" aria-hidden />
                  Upload PDF / DOCX
                </button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            {resumeSource === "upload" ? (
              <>
                <UploadDropzone
                  uploading={uploading}
                  progress={uploadProgress}
                  onFile={(file) => void handleUploadResume(file)}
                  copyTitle="Upload resume for ATS & AI analysis"
                  copyHint="PDF or DOCX up to 10 MB — parsed once and reused across ATS, AI Optimization, and Editor"
                />
                {uploadError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <span>{uploadError}</span>
                  </div>
                )}
              </>
            ) : loadingResumes ? (
              <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Loading your resumes…
              </div>
            ) : resumes.length === 0 && !activeResume ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center">
                <p className="text-sm text-muted-foreground">No saved resumes found yet.</p>
                <Button type="button" variant="outline" size="sm" onClick={() => setResumeSource("upload")}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Upload Resume
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Label htmlFor="intel-resume-select">Target Resume</Label>
                <Select
                  value={selectedResumeId}
                  onValueChange={(val) => {
                    setSelectedResumeId(val);
                    setBaselineReport(null);
                    setRecalculatedReport(null);
                    setOptimization(null);
                    setSuggestions([]);
                  }}
                >
                  <SelectTrigger id="intel-resume-select">
                    <SelectValue placeholder="Choose a resume" />
                  </SelectTrigger>
                  <SelectContent>
                    {directResume && !resumes.some((r) => r._id === directResume._id) && (
                      <SelectItem value={directResume._id}>
                        {directResume.fileName} (From Editor)
                      </SelectItem>
                    )}
                    {resumes.map((r) => (
                      <SelectItem key={r._id} value={r._id}>
                        {r.fileName} · {r.parsedData?.skills?.length ?? 0} skills
                        {queryResumeId === r._id ? " (Currently Edited)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {activeResume && (
                  <div className="rounded-xl border bg-muted/20 p-4 text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">
                        {activeResume.parsedData?.name || activeResume.fileName}
                      </span>
                      {queryResumeId === activeResume._id && (
                        <Badge variant="default" className="text-[10px]">
                          Active from Editor
                        </Badge>
                      )}
                      {activeResume.status === "error" && (
                        <Badge variant="destructive" className="text-[10px]">
                          Parse Issue Detected
                        </Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground">
                      {activeResume.parsedData?.experience?.length ?? 0} experience ·{" "}
                      {activeResume.parsedData?.projects?.length ?? 0} projects ·{" "}
                      {activeResume.parsedData?.education?.length ?? 0} education ·{" "}
                      {activeResume.parsedData?.skills?.length ?? 0} skills
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end pt-2 border-t">
              <Button type="button" disabled={!activeResume || uploading} onClick={() => setStep(1)}>
                Next: Job Description <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 2: Add Job Description */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Briefcase className="h-4 w-4 text-primary" aria-hidden />
                  Step 2 — Add Target Job Description (Optional)
                </CardTitle>
                <CardDescription>
                  Paste a job description to extract role requirements & keywords, or evaluate resume quality & parsing compatibility without a JD.
                </CardDescription>
              </div>
              <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setUseJobDescription(true)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                    useJobDescription ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground",
                  )}
                >
                  With Job Description
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUseJobDescription(false);
                    setAtsError(null);
                  }}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                    !useJobDescription ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground",
                  )}
                >
                  Without JD (Quality Audit)
                </button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            {useJobDescription ? (
              <>
                {savedJds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Label htmlFor="intel-saved-jd" className="text-xs text-muted-foreground">
                      Quick-load saved JD:
                    </Label>
                    <Select onValueChange={handleSelectSavedJd}>
                      <SelectTrigger id="intel-saved-jd" className="h-8 w-full sm:w-72 text-xs">
                        <SelectValue placeholder="Choose a previously parsed JD" />
                      </SelectTrigger>
                      <SelectContent>
                        {savedJds.map((item) => (
                          <SelectItem key={item._id} value={item._id}>
                            {item.title || "Untitled Role"}
                            {item.company ? ` — ${item.company}` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="intel-jd-text">Paste Job Description</Label>
                  <Textarea
                    id="intel-jd-text"
                    rows={8}
                    value={jdText}
                    onChange={(e) => {
                      setJdText(e.target.value);
                      setAtsError(null);
                      setBaselineReport(null);
                      setOptimization(null);
                    }}
                    placeholder="Paste job title, required skills, years of experience, responsibilities, and qualifications…"
                    className="resize-y"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>
                      {jdText.trim().length < MIN_JD_CHARS
                        ? `Enter at least ${MIN_JD_CHARS} characters`
                        : "Ready for deterministic extraction & analysis"}
                    </span>
                    <span>{jdText.trim().length} chars</span>
                  </div>
                </div>

                {parsedJd && lastParsedJdText === jdText.trim() && (
                  <div className="rounded-xl border bg-muted/20 p-4 space-y-2 text-xs">
                    <p className="font-semibold text-foreground">Extracted JD Summary</p>
                    <div className="flex flex-wrap gap-2">
                      {parsedJd.title && <Badge variant="secondary">Role: {parsedJd.title}</Badge>}
                      {parsedJd.company && <Badge variant="outline">Company: {parsedJd.company}</Badge>}
                      {parsedJd.experienceRequired && (
                        <Badge variant="outline">Exp: {parsedJd.experienceRequired}</Badge>
                      )}
                    </div>
                    {parsedJd.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {parsedJd.skills.slice(0, 14).map((s) => (
                          <Badge key={s} variant="outline" className="text-[11px] font-normal">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border bg-muted/30 p-5 text-sm text-muted-foreground space-y-2">
                <p className="font-medium text-foreground">Resume Quality & Parsing Compatibility Mode</p>
                <p className="text-xs sm:text-sm">
                  You will receive a full deterministic Resume Quality Score (13 content & formatting checks) and Parsing Compatibility Score without requiring a job description.
                </p>
              </div>
            )}

            {atsError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>{atsError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setStep(0)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden />
                Back
              </Button>
              <Button
                type="button"
                disabled={analyzingAts || (useJobDescription && jdText.trim().length < MIN_JD_CHARS)}
                onClick={() => void handleRunStep3Analysis()}
              >
                {analyzingAts ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                    Analyzing ATS & Keywords…
                  </>
                ) : (
                  <>
                    Run ATS Analysis <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 3: ATS Analysis */}
      {step === 2 && baselineReport && (
        <div className="flex flex-col gap-5">
          {baselineReport.parsedJd && (
            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-foreground">Extracted Target Role:</span>
                  <Badge variant="secondary">{baselineReport.parsedJd.title || "Target Role"}</Badge>
                  {baselineReport.parsedJd.company && (
                    <Badge variant="outline">{baselineReport.parsedJd.company}</Badge>
                  )}
                  {baselineReport.parsedJd.experienceRequired && (
                    <Badge variant="outline">{baselineReport.parsedJd.experienceRequired}</Badge>
                  )}
                </div>
                <span className="text-muted-foreground">
                  {baselineReport.parsedJd.skills.length} required skills · {baselineReport.parsedJd.atsKeywords.length} ATS keywords
                </span>
              </CardContent>
            </Card>
          )}

          <ScoreBreakdownGrid report={baselineReport} />

          {aiError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{aiError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden />
              Back to Job Description
            </Button>

            {useJobDescription ? (
              <Button type="button" disabled={runningAi} onClick={() => void handleRunStep4Optimization(false)}>
                {runningAi ? (
                  <>
                    <Ring className="mr-2 h-4 w-4" aria-hidden />
                    <TextDots>Generating Grounded AI Suggestions</TextDots>
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" aria-hidden />
                    Next: AI Optimization Suggestions
                  </>
                )}
              </Button>
            ) : (
              <Button type="button" onClick={() => void handleSaveAndOpenEditor(false)}>
                <PenLine className="mr-2 h-4 w-4" aria-hidden />
                Continue to Resume Editor
              </Button>
            )}
          </div>
        </div>
      )}

      {/* STEP 4: AI Optimization Insights */}
      {step === 3 && optimization && (
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-primary" aria-hidden />
                    Step 4 — AI Optimization Overview
                  </CardTitle>
                  <CardDescription>
                    Grounded recommendations based solely on your actual resume experience and target job requirements.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {optimization.cached && <Badge variant="secondary">Cached (0 extra AI calls)</Badge>}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={runningAi}
                    onClick={() => void handleRunStep4Optimization(true)}
                  >
                    <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", runningAi && "animate-spin")} aria-hidden />
                    Refresh AI Suggestions
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 text-sm">
              {optimization.result.summary && (
                <p className="rounded-xl bg-muted/40 p-3.5 text-muted-foreground">{optimization.result.summary}</p>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {optimization.result.weakBullets.length > 0 && (
                  <div className="rounded-xl border p-4 space-y-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Lightbulb className="h-3.5 w-3.5 text-amber-500" aria-hidden />
                      Weak Bullets Spotted
                    </h3>
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      {optimization.result.weakBullets.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {(optimization.result.grammarIssues.length > 0 ||
                  optimization.result.formattingSuggestions.length > 0) && (
                  <div className="rounded-xl border p-4 space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Clarity & Formatting Notes
                    </h3>
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      {optimization.result.grammarIssues.map((item, i) => (
                        <li key={`g-${i}`}>• {item}</li>
                      ))}
                      {optimization.result.formattingSuggestions.map((item, i) => (
                        <li key={`f-${i}`}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                <Button type="button" variant="outline" onClick={() => setStep(2)}>
                  <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden />
                  Back to Analysis
                </Button>
                <Button type="button" onClick={() => setStep(4)}>
                  Next: Review & Apply Suggestions ({suggestions.length})
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* STEP 5: Apply Changes & Recalculate */}
      {step === 4 && activeResume && (
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Gauge className="h-4 w-4 text-primary" aria-hidden />
                    Step 5 — Accept, Reject, Edit & Recalculate
                  </CardTitle>
                  <CardDescription>
                    Compare original and improved text. Only accepted suggestions affect your score recalculation and final resume.
                  </CardDescription>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  disabled={recalculating}
                  onClick={() => void handleRecalculateScore()}
                >
                  {recalculating ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
                  )}
                  Recalculate ATS Score
                </Button>
              </div>
            </CardHeader>
          </Card>

          {activeReport && (
            <ScoreBreakdownGrid
              report={activeReport}
              baselineReport={recalculatedReport ? baselineReport : undefined}
            />
          )}

          <SuggestionReviewList
            suggestions={suggestions}
            baseResumeData={activeResume.parsedData}
            regeneratingId={regeneratingId}
            onUpdateStatus={handleUpdateSuggestionStatus}
            onUpdateValue={handleUpdateSuggestionValue}
            onRegenerate={(id) => void handleRegenerateSuggestion(id)}
            onAcceptAllPending={handleAcceptAllPending}
            onUndoAllAccepted={handleUndoAllAccepted}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setStep(3)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden />
              Back to Overview
            </Button>
            <Button type="button" onClick={() => setStep(5)}>
              Next: Finalize & Open Editor <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 6: Continue to Resume Editor */}
      {step === 5 && activeResume && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
              Step 6 — Ready for Resume Editor
            </CardTitle>
            <CardDescription>
              Save your {acceptedCount} accepted improvement(s) directly to{" "}
              <strong>{activeResume.fileName}</strong> and open the unified live editor & export studio.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-sm">
              <div className="rounded-xl border bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Accepted Improvements</p>
                <p className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-400">{acceptedCount}</p>
              </div>
              <div className="rounded-xl border bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Rejected Suggestions</p>
                <p className="mt-1 text-xl font-bold">{rejectedCount}</p>
              </div>
              <div className="rounded-xl border bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Current Composite Score</p>
                <p className="mt-1 text-xl font-bold">
                  {(recalculatedReport ?? baselineReport)?.atsScore ?? "—"} / 100
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setStep(4)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden />
                Review Decisions
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingToResume}
                  onClick={() => void handleSaveAndOpenEditor(true)}
                >
                  Save & Preview
                </Button>
                <Button
                  type="button"
                  size="lg"
                  disabled={savingToResume}
                  onClick={() => void handleSaveAndOpenEditor(false)}
                >
                  {savingToResume ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <PenLine className="mr-2 h-4 w-4" aria-hidden />
                  )}
                  {savingToResume ? "Saving Changes…" : "Continue to Resume Editor"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
