import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Lightbulb,
  Loader2,
  Palette,
  PenLine,
  Sparkles,
  Upload,
  Wand2,
} from "lucide-react";

import { getApiErrorMessage } from "@/api/client";
import { jdsApi } from "@/api/jds";
import { optimizationsApi } from "@/api/optimizations";
import { resumesApi } from "@/api/resumes";
import { Ring, TextDots } from "@/components/loading-ui";
import { ScoreRing } from "@/components/resumes/ScoreRing";
import { TemplatePicker } from "@/components/resumes/TemplatePicker";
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
import { useJdsStore } from "@/stores/jds";
import { useOptimizationsStore } from "@/stores/optimizations";
import { useResumesStore } from "@/stores/resumes";
import type { JobDescription, Optimization, Resume, ResumeTemplate } from "@/types";

const MIN_JD_LENGTH = 30;

export function TailorResumeFlow() {
  const navigate = useNavigate();
  const { items: resumes, loading: loadingResumes, fetch: fetchResumes, prepend: prependResume, update: updateResumeInStore } =
    useResumesStore();
  const { items: savedJds, fetch: fetchJds, prepend: prependJd } = useJdsStore();
  const prependOptimization = useOptimizationsStore((s) => s.prepend);

  const [resumeSourceMode, setResumeSourceMode] = useState<"existing" | "upload">("existing");
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const [jdText, setJdText] = useState("");
  const [parsedJd, setParsedJd] = useState<JobDescription | null>(null);
  const [analyzedJdText, setAnalyzedJdText] = useState<string>("");

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [optimization, setOptimization] = useState<Optimization | null>(null);

  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ResumeTemplate>("classic-rose-serif");
  const [launchingEditor, setLaunchingEditor] = useState<"tailored" | "original" | null>(null);

  useEffect(() => {
    void fetchResumes();
    void fetchJds();
  }, [fetchResumes, fetchJds]);

  useEffect(() => {
    if (!loadingResumes && resumes.length === 0) {
      setResumeSourceMode("upload");
    }
  }, [loadingResumes, resumes.length]);

  useEffect(() => {
    if (!selectedResumeId && resumes.length > 0) {
      setSelectedResumeId(resumes[0]._id);
      setSelectedTemplate((resumes[0].template as ResumeTemplate) || "classic-rose-serif");
    }
  }, [resumes, selectedResumeId]);

  const selectedResume: Resume | undefined = useMemo(
    () => resumes.find((r) => r._id === selectedResumeId),
    [resumes, selectedResumeId],
  );

  const handleSelectResume = (id: string) => {
    setSelectedResumeId(id);
    const match = resumes.find((r) => r._id === id);
    if (match?.template) {
      setSelectedTemplate(match.template as ResumeTemplate);
    }
    setOptimization(null);
    setAnalysisError(null);
  };

  const handleUploadResume = async (file: File) => {
    setAnalysisError(null);
    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await resumesApi.upload(file, setUploadProgress);
      prependResume(uploaded);
      setSelectedResumeId(uploaded._id);
      setSelectedTemplate((uploaded.template as ResumeTemplate) || "classic-rose-serif");
      setResumeSourceMode("existing");
      setOptimization(null);
      toast.success("Resume uploaded — now paste a job description to analyze");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handlePickSavedJd = (jdId: string) => {
    const found = savedJds.find((item) => item._id === jdId);
    if (!found) return;
    setParsedJd(found);
    setJdText(found.text);
    setAnalyzedJdText(found.text.trim());
    setOptimization(null);
    setAnalysisError(null);
  };

  const handleAnalyze = async () => {
    setAnalysisError(null);
    if (!selectedResume) {
      const msg = "Please select an existing resume or upload a PDF/DOCX first.";
      setAnalysisError(msg);
      toast.error(msg);
      return;
    }

    const trimmedJd = jdText.trim();
    if (trimmedJd.length < MIN_JD_LENGTH) {
      const msg = `Please paste a complete job description (at least ${MIN_JD_LENGTH} characters).`;
      setAnalysisError(msg);
      toast.error(msg);
      return;
    }

    setAnalyzing(true);
    try {
      // Reuse already-parsed JD document if text has not changed to avoid duplicate DB records
      let targetJd = parsedJd;
      if (!targetJd || analyzedJdText !== trimmedJd) {
        targetJd = await jdsApi.createFromText(trimmedJd);
        prependJd(targetJd);
        setParsedJd(targetJd);
        setAnalyzedJdText(trimmedJd);
      }

      const result = await optimizationsApi.run(selectedResume._id, targetJd._id);
      prependOptimization(result);
      setOptimization(result);
      toast.success("Job analyzed and initial ATS match score calculated");
    } catch (error) {
      const msg = getApiErrorMessage(error);
      setAnalysisError(msg);
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleContinueTailored = async () => {
    if (!selectedResume || !parsedJd || launchingEditor) return;
    setLaunchingEditor("tailored");
    try {
      let tailored = await resumesApi.generate(selectedResume._id, parsedJd._id);
      if (selectedTemplate && tailored.template !== selectedTemplate) {
        tailored = await resumesApi.update(tailored._id, { template: selectedTemplate });
      }
      prependResume(tailored);
      toast.success("Tailored resume created — review AI improvements in the editor");
      navigate(`/resumes/${tailored._id}/edit`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLaunchingEditor(null);
    }
  };

  const handleOpenOriginalEditor = async () => {
    if (!selectedResume || launchingEditor) return;
    setLaunchingEditor("original");
    try {
      if (selectedTemplate && selectedResume.template !== selectedTemplate) {
        const updated = await resumesApi.update(selectedResume._id, { template: selectedTemplate });
        updateResumeInStore(updated);
      }
      navigate(`/resumes/${selectedResume._id}/edit`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLaunchingEditor(null);
    }
  };

  const requiredKeywords = useMemo(() => {
    if (!parsedJd) return [];
    return [...new Set([...(parsedJd.skills || []), ...(parsedJd.atsKeywords || [])])].slice(0, 24);
  }, [parsedJd]);

  const trimmedLen = jdText.trim().length;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Step 1: Select or Upload Resume */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" aria-hidden />
                1. Choose or Upload Resume
              </CardTitle>
              <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setResumeSourceMode("existing")}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    resumeSourceMode === "existing"
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Saved ({resumes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setResumeSourceMode("upload")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    resumeSourceMode === "upload"
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Upload className="h-3 w-3" aria-hidden />
                  Upload New
                </button>
              </div>
            </div>
            <CardDescription>
              Pick an existing resume from your workspace or upload a fresh PDF/DOCX.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col gap-3">
            {resumeSourceMode === "upload" ? (
              <UploadDropzone
                uploading={uploading}
                progress={uploadProgress}
                onFile={(file) => void handleUploadResume(file)}
                copyTitle="Drop PDF or DOCX resume to tailor"
                copyHint="Parsed automatically and selected for job matching"
              />
            ) : loadingResumes ? (
              <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Loading saved resumes…
              </div>
            ) : resumes.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center">
                <p className="text-sm text-muted-foreground">No saved resumes yet.</p>
                <Button type="button" variant="outline" size="sm" onClick={() => setResumeSourceMode("upload")}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Upload PDF or DOCX
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="tailor-resume-select">Target Resume</Label>
                <Select value={selectedResumeId} onValueChange={handleSelectResume}>
                  <SelectTrigger id="tailor-resume-select">
                    <SelectValue placeholder="Choose a saved resume" />
                  </SelectTrigger>
                  <SelectContent>
                    {resumes.map((r) => (
                      <SelectItem key={r._id} value={r._id}>
                        {r.fileName} ({r.parsedData?.skills?.length ?? 0} skills)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedResume && (
                  <div className="mt-2 rounded-xl border bg-muted/30 p-3 text-xs text-muted-foreground space-y-1">
                    <p className="font-medium text-foreground">
                      {selectedResume.parsedData?.name || selectedResume.fileName}
                      {selectedResume.parsedData?.title ? ` · ${selectedResume.parsedData.title}` : ""}
                    </p>
                    <p>
                      {selectedResume.parsedData?.experience?.length ?? 0} experience ·{" "}
                      {selectedResume.parsedData?.projects?.length ?? 0} projects ·{" "}
                      {selectedResume.parsedData?.skills?.length ?? 0} skills
                    </p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Step 2: Paste Job Description */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wand2 className="h-4 w-4 text-primary" aria-hidden />
                2. Paste Job Description
              </CardTitle>
              {savedJds.length > 0 && (
                <Select onValueChange={handlePickSavedJd}>
                  <SelectTrigger className="h-8 w-auto max-w-[190px] text-xs">
                    <SelectValue placeholder="Load saved JD" />
                  </SelectTrigger>
                  <SelectContent>
                    {savedJds.map((item) => (
                      <SelectItem key={item._id} value={item._id}>
                        {item.title || "Untitled JD"}{item.company ? ` — ${item.company}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <CardDescription>
              Paste the target role requirements so we can extract keywords and compute your initial ATS match score.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col gap-3">
            <div className="flex-1 flex flex-col gap-1.5">
              <Label htmlFor="tailor-jd-textarea" className="sr-only">
                Job Description Text
              </Label>
              <Textarea
                id="tailor-jd-textarea"
                rows={7}
                value={jdText}
                onChange={(e) => {
                  setJdText(e.target.value);
                  if (optimization) setOptimization(null);
                  if (analysisError) setAnalysisError(null);
                }}
                placeholder="Paste the full job posting (role, responsibilities, required skills, qualifications)…"
                className="min-h-[168px] flex-1 resize-y"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {trimmedLen < MIN_JD_LENGTH
                    ? `Enter at least ${MIN_JD_LENGTH} characters (${MIN_JD_LENGTH - trimmedLen} more)`
                    : "Ready to analyze"}
                </span>
                <span>{trimmedLen} chars</span>
              </div>
            </div>

            {analysisError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>{analysisError}</span>
              </div>
            )}

            <Button
              type="button"
              onClick={() => void handleAnalyze()}
              disabled={analyzing || uploading}
              className="w-full sm:w-auto self-end"
            >
              {analyzing ? (
                <>
                  <Ring className="mr-2 h-4 w-4" aria-hidden />
                  <TextDots>Analyzing JD & Calculating Match</TextDots>
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" aria-hidden />
                  {optimization ? "Re-Analyze Job Match" : "Analyze Job & Calculate ATS Match"}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Inline Analysis Results */}
      {optimization && parsedJd && (
        <Card className="border-primary/30 bg-card shadow-sm">
          <CardHeader className="pb-4 border-b">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">Analysis Ready</Badge>
                  {parsedJd.title && <Badge variant="secondary">{parsedJd.title}</Badge>}
                  {parsedJd.company && <Badge variant="outline">{parsedJd.company}</Badge>}
                </div>
                <CardTitle className="text-lg">Initial ATS Match & Improvement Plan</CardTitle>
                <CardDescription>
                  {optimization.result.summary ||
                    "Review extracted skills, missing keywords, and AI suggestions before opening the editor."}
                </CardDescription>
              </div>

              <div className="flex items-center gap-5 shrink-0">
                <div className="flex flex-col items-center gap-1">
                  <ScoreRing score={optimization.result.matchPercent} />
                  <span className="text-xs font-medium text-muted-foreground">JD Match %</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <ScoreRing score={optimization.result.atsScore} />
                  <span className="text-xs font-medium text-muted-foreground">ATS Score</span>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-6 pt-5">
            {/* Extracted Keywords & Skills Match */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border p-4 space-y-2.5">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                  Matched Skills ({optimization.result.matchedSkills.length})
                </h3>
                {optimization.result.matchedSkills.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No direct skill overlaps detected yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {optimization.result.matchedSkills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                      >
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border p-4 space-y-2.5">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400">
                  <AlertCircle className="h-4 w-4" aria-hidden />
                  Missing Skills & Keywords ({optimization.result.missingSkills.length})
                </h3>
                {optimization.result.missingSkills.length === 0 ? (
                  <p className="text-xs text-muted-foreground">All key extracted skills are covered!</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {optimization.result.missingSkills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="outline"
                        className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                      >
                        + {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {requiredKeywords.length > 0 && (
              <div className="rounded-xl border bg-muted/20 p-4 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Extracted Job Keywords & Required Skills
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {requiredKeywords.map((kw) => (
                    <Badge key={kw} variant="outline" className="text-xs font-normal">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Suggestions Preview */}
            {(optimization.result.keywordSuggestions.length > 0 ||
              optimization.result.weakBullets.length > 0 ||
              optimization.result.formattingSuggestions.length > 0) && (
              <div className="rounded-xl border p-4 space-y-3">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Lightbulb className="h-4 w-4 text-primary" aria-hidden />
                  Improvement Suggestions
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                  {optimization.result.keywordSuggestions.slice(0, 4).map((tip, i) => (
                    <li key={`kw-${i}`} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" aria-hidden />
                      <span>{tip}</span>
                    </li>
                  ))}
                  {optimization.result.weakBullets.slice(0, 3).map((tip, i) => (
                    <li key={`wb-${i}`} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden />
                      <span>{tip}</span>
                    </li>
                  ))}
                  {optimization.result.formattingSuggestions.slice(0, 2).map((tip, i) => (
                    <li key={`fmt-${i}`} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" aria-hidden />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Optional Template Override */}
            <div className="rounded-xl border p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Template: <strong className="text-foreground">{selectedTemplate}</strong>
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowTemplatePicker((v) => !v)}
                >
                  <Palette className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  {showTemplatePicker ? "Hide Templates" : "Switch Template (10)"}
                </Button>
              </div>
              {showTemplatePicker && (
                <TemplatePicker value={selectedTemplate} onChange={setSelectedTemplate} />
              )}
            </div>

            {/* Continue to unified editor */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                disabled={launchingEditor !== null}
                onClick={() => void handleOpenOriginalEditor()}
              >
                {launchingEditor === "original" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <PenLine className="mr-2 h-4 w-4" aria-hidden />
                )}
                Edit Original Resume
              </Button>
              <Button
                type="button"
                size="lg"
                disabled={launchingEditor !== null}
                onClick={() => void handleContinueTailored()}
              >
                {launchingEditor === "tailored" ? (
                  <>
                    <Ring className="mr-2 h-4 w-4" aria-hidden />
                    <TextDots>Generating Tailored Resume</TextDots>
                  </>
                ) : (
                  <>
                    <span>Apply AI Tailoring & Continue to Editor</span>
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
