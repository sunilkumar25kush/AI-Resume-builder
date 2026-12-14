import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, FileSearch, FileText, Gauge } from "lucide-react";
import { toast } from "@/lib/toast";

import {
  atsApi,
  type AtsReport,
  type CareerLevel,
  type RwAffectedLine,
} from "@/api/ats";
import { getApiErrorMessage } from "@/api/client";
import { resumesApi } from "@/api/resumes";
import { AtsCheckDetail } from "@/components/ats/AtsCheckDetail";
import { AtsResumeViewer } from "@/components/ats/AtsResumeViewer";
import { AtsRewriteModal } from "@/components/ats/AtsRewriteModal";
import { AtsScoreOverview } from "@/components/ats/AtsScoreOverview";
import { AtsScoringModal } from "@/components/ats/AtsScoringModal";
import { applyLineRewriteToParsedData } from "@/components/ats/resumeLinePatch";
import { Ring, TextDots } from "@/components/loading-ui";
import { UploadDropzone } from "@/components/resumes/UploadDropzone";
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
import { useJdsStore } from "@/stores/jds";
import { useResumesStore } from "@/stores/resumes";
import type { Resume, ResumeTemplate } from "@/types";
import { exportResumePdf } from "@/utils/exportPdfClient";

/**
 * Resume-only ATS Check modeled on ResumeWorded's recruiter & ATS screening rubric
 * (Impact, Brevity, Style, Sections & ATS) with live line-by-line rewriting,
 * whole-resume AutoFix, and Original vs. Rewritten side-by-side preview.
 */
export default function AtsCheckPage() {
  const {
    items: resumes,
    fetch: fetchResumes,
    prepend: prependResume,
    update: updateResumeInStore,
  } = useResumesStore();
  const { items: savedJds, fetch: fetchJds } = useJdsStore();

  const [careerLevel, setCareerLevel] = useState<CareerLevel>("entry");
  const [originalResume, setOriginalResume] = useState<Resume | null>(null);
  const [rewrittenResume, setRewrittenResume] = useState<Resume | null>(null);
  const [viewerTab, setViewerTab] = useState<"original" | "rewritten">("original");
  const [report, setReport] = useState<AtsReport | null>(null);
  const [scoreHistory, setScoreHistory] = useState<number[]>([]);
  const [activeCheckId, setActiveCheckId] = useState<string | null>(null);
  const [showUploader, setShowUploader] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [autoFixing, setAutoFixing] = useState(false);
  const [targetingBusy, setTargetingBusy] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const [selectedJdId, setSelectedJdId] = useState("");
  const [customJdText, setCustomJdText] = useState("");
  const [scoringModalOpen, setScoringModalOpen] = useState(false);

  const [rewriteModalOpen, setRewriteModalOpen] = useState(false);
  const [rewriteTargetLine, setRewriteTargetLine] = useState<RwAffectedLine | null>(null);
  const [rewriteTargetCheckId, setRewriteTargetCheckId] = useState("");

  useEffect(() => {
    void fetchResumes();
    void fetchJds();
  }, [fetchResumes, fetchJds]);

  const currentEvaluatedResume = rewrittenResume ?? originalResume;

  const activeCheck = useMemo(
    () => report?.rwReport?.allChecks?.find((c) => c.id === activeCheckId) ?? null,
    [report, activeCheckId],
  );

  const evaluateResume = async (
    targetResume: Resume,
    opts?: {
      level?: CareerLevel;
      jdId?: string;
      jdText?: string;
      resetHistory?: boolean;
      isInitialSelection?: boolean;
    },
  ) => {
    const level = opts?.level ?? careerLevel;
    if (opts?.isInitialSelection) {
      setOriginalResume(targetResume);
      setRewrittenResume(null);
      setViewerTab("original");
      setActiveCheckId(null);
      setSelectedJdId("");
      setCustomJdText("");
    }

    setChecking(true);
    try {
      const nextReport = await atsApi.evaluate({
        resumeId: targetResume._id,
        careerLevel: level,
        resumeData: targetResume.parsedData,
        ...(opts?.jdId ? { jdId: opts.jdId } : {}),
        ...(opts?.jdText ? { jdText: opts.jdText } : {}),
      });
      setReport(nextReport);
      setShowUploader(false);
      setScoreHistory((prev) => {
        const nextScore = nextReport.rwReport?.overallScore ?? nextReport.atsScore;
        if (opts?.resetHistory) return [nextScore];
        return [...prev, nextScore];
      });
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
    try {
      const uploaded = await resumesApi.upload(file, setProgress);
      prependResume(uploaded);
      await evaluateResume(uploaded, { resetHistory: true, isInitialSelection: true });
      toast.success("Resume parsed — ATS score ready");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setUploading(false);
      setProgress(null);
    }
  };

  const handleSelectSavedResume = (resumeId: string) => {
    const found = resumes.find((r) => r._id === resumeId);
    if (!found) return;
    void evaluateResume(found, { resetHistory: true, isInitialSelection: true });
  };

  const handleChangeCareerLevel = (level: CareerLevel) => {
    setCareerLevel(level);
    if (currentEvaluatedResume) {
      void evaluateResume(currentEvaluatedResume, {
        level,
        jdId: selectedJdId || undefined,
        jdText: customJdText || undefined,
      });
    }
  };

  const handleTargetWithJd = async (params: { jdId?: string; jdText?: string }) => {
    if (!currentEvaluatedResume || targetingBusy) return;
    setTargetingBusy(true);
    setSelectedJdId(params.jdId ?? "");
    setCustomJdText(params.jdText ?? "");
    try {
      const nextReport = await atsApi.evaluate({
        resumeId: currentEvaluatedResume._id,
        careerLevel,
        resumeData: currentEvaluatedResume.parsedData,
        ...(params.jdId ? { jdId: params.jdId } : {}),
        ...(params.jdText ? { jdText: params.jdText } : {}),
      });
      setReport(nextReport);
      toast.success("Keyword relevancy updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setTargetingBusy(false);
    }
  };

  const handleApplyLineRewrite = async (line: RwAffectedLine, nextText: string) => {
    const baseResume = rewrittenResume ?? originalResume;
    if (!baseResume) return;
    const nextParsedData = applyLineRewriteToParsedData(baseResume.parsedData, line, nextText);
    const updated = await resumesApi.update(baseResume._id, {
      parsedData: nextParsedData,
      versionSource: "ai-assist",
      versionNote: `ATS line rewrite (${line.entryTitle})`,
    });
    updateResumeInStore(updated);
    setRewrittenResume(updated);
    setViewerTab("rewritten");
    await evaluateResume(updated, {
      jdId: selectedJdId || undefined,
      jdText: customJdText || undefined,
    });
    toast.success("Line updated and ATS score recalculated");
  };

  const handleRunAutoFix = async () => {
    const baseResume = rewrittenResume ?? originalResume;
    if (!baseResume || autoFixing) return;
    setAutoFixing(true);
    try {
      const result = await atsApi.autoFix({
        resumeId: baseResume._id,
        careerLevel,
        targetTemplate: "classic-ats-executive",
      });
      if (!rewrittenResume && result.originalResume) {
        setOriginalResume(result.originalResume);
      }
      setRewrittenResume(result.rewrittenResume);
      updateResumeInStore(result.rewrittenResume);
      setViewerTab("rewritten");
      setReport(result.report);
      const nextScore = result.report.rwReport?.overallScore ?? result.report.atsScore;
      setScoreHistory((prev) => [...prev, nextScore]);
      toast.success(`AutoFix complete — score updated to ${nextScore}/100`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setAutoFixing(false);
    }
  };

  const handleSwitchTemplate = async (template: ResumeTemplate) => {
    const target = rewrittenResume ?? originalResume;
    if (!target) return;
    try {
      const updated = await resumesApi.update(target._id, {
        template,
        versionSource: "manual",
        versionNote: `Switched ATS template to ${template}`,
      });
      updateResumeInStore(updated);
      if (rewrittenResume) {
        setRewrittenResume(updated);
      } else {
        setOriginalResume(updated);
      }
      toast.success("ATS template applied");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleDownloadPdf = async () => {
    const displayed =
      viewerTab === "rewritten" && rewrittenResume ? rewrittenResume : originalResume;
    if (!displayed || downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const title = displayed.fileName.replace(/\.[^.]+$/, "");
      await exportResumePdf(
        displayed.parsedData,
        displayed.template || "classic-ats-executive",
        displayed.fileName,
        title,
        displayed._id,
      );
      toast.success("ATS PDF downloaded");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const openRewriteModal = (line: RwAffectedLine | null, checkId = "") => {
    setRewriteTargetLine(line);
    setRewriteTargetCheckId(checkId);
    setRewriteModalOpen(true);
  };

  // Initial Upload / Resume Switch Screen
  if (!report || !originalResume || showUploader) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#1B1C1F] dark:text-foreground">
              <FileSearch className="h-6 w-6 text-[#5346E0]" aria-hidden />
              ATS Check
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload your resume to get an instant ATS score and line-by-line fixes — no job description required.
            </p>
          </div>
          {report && originalResume ? (
            <Button type="button" variant="outline" size="sm" onClick={() => setShowUploader(false)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden />
              Back to Report
            </Button>
          ) : null}
        </div>

        <Card className="border-[#DBE3EF] bg-white shadow-xs dark:border-border dark:bg-card">
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base font-semibold">Upload Your Resume</CardTitle>
                <CardDescription>
                  Evaluated across 17 recruiter and ATS checks (Impact, Brevity, Style &amp; Parsing).
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="initial-career-level" className="text-xs text-muted-foreground">
                  Career level:
                </Label>
                <Select value={careerLevel} onValueChange={(v) => setCareerLevel(v as CareerLevel)}>
                  <SelectTrigger id="initial-career-level" className="h-8 w-32 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entry">Entry-level</SelectItem>
                    <SelectItem value="mid">Mid-level</SelectItem>
                    <SelectItem value="senior">Senior</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            {checking ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-[#E5E7F2] bg-[#F8FAFD] p-10 text-center" aria-busy="true">
                <Ring className="h-8 w-8 text-[#5346E0]" aria-hidden />
                <p className="text-sm font-medium text-[#1B1C1F]">
                  <TextDots>Running 17 recruiter &amp; ATS screening checks</TextDots>
                </p>
              </div>
            ) : (
              <UploadDropzone
                uploading={uploading}
                progress={progress}
                onFile={(file) => void handleFileUpload(file)}
                copyTitle="Drag & drop your resume here"
                copyHint="or click to browse — PDF or DOCX, up to 10 MB"
                ariaLabel="Upload resume for ATS check"
              />
            )}

            {resumes.length > 0 && !checking ? (
              <div className="flex flex-col gap-2.5 border-t border-[#E5E7F2] pt-4">
                <Label className="text-xs font-medium text-muted-foreground">
                  Or pick one of your saved resumes ({resumes.length})
                </Label>
                <div className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {resumes.map((r) => (
                    <button
                      key={r._id}
                      type="button"
                      onClick={() => handleSelectSavedResume(r._id)}
                      className="flex items-center gap-2.5 rounded-xl border border-[#DBE3EF] bg-[#FAFBFD] px-3.5 py-2.5 text-left transition-colors hover:border-[#5346E0]/60 hover:bg-[#EEF1FB]/40"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-[#5346E0]" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#1B1C1F]">
                          {r.parsedData?.name || r.fileName}
                        </p>
                        <p className="truncate text-[11px] text-[#565D7A]">{r.fileName}</p>
                      </div>
                      <Gauge className="h-3.5 w-3.5 shrink-0 text-[#82858E]" aria-hidden />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Split-Pane ResumeWorded-Style ATS Review Workspace */}
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#D6D9EA] bg-[#ECF1F8] shadow-xs lg:h-[calc(100vh-7.25rem)] lg:grid-cols-2">
        {/* Left Pane: Report Overview OR Check Detail */}
        <aside className="overflow-y-auto border-b border-[#D6D9EA] bg-[#ECF1F8] px-5 py-6 sm:px-8 sm:py-7 lg:border-b-0 lg:border-r">
          {activeCheck && report.rwReport ? (
            <AtsCheckDetail
              rwReport={report.rwReport}
              check={activeCheck}
              onBack={() => setActiveCheckId(null)}
              onSelectCheck={(id) => setActiveCheckId(id)}
              onRewriteLine={(line, checkId) => openRewriteModal(line, checkId)}
            />
          ) : (
            <AtsScoreOverview
              report={report}
              scoreHistory={scoreHistory}
              careerLevel={careerLevel}
              onChangeCareerLevel={handleChangeCareerLevel}
              onSelectCheck={(id) => setActiveCheckId(id)}
              onOpenScoringModal={() => setScoringModalOpen(true)}
              onRunAutoFix={() => void handleRunAutoFix()}
              autoFixing={autoFixing}
              savedJds={savedJds}
              selectedJdId={selectedJdId}
              customJdText={customJdText}
              onTargetWithJd={(params) => void handleTargetWithJd(params)}
              targetingBusy={targetingBusy}
            />
          )}
        </aside>

        {/* Right Pane: Live Original / Rewritten Resume Viewer */}
        <section className="min-h-[540px] overflow-hidden lg:min-h-0">
          <AtsResumeViewer
            originalResume={originalResume}
            rewrittenResume={rewrittenResume}
            activeTab={viewerTab}
            onTabChange={setViewerTab}
            bullets={report.rwReport?.bullets ?? []}
            highlightedLines={activeCheck?.affectedLines ?? []}
            highlightLegend={activeCheck?.highlightLegend}
            onRewriteLine={(line) => openRewriteModal(line, activeCheck?.id ?? "")}
            onRunAutoFix={() => void handleRunAutoFix()}
            autoFixing={autoFixing}
            onSwitchTemplate={(tpl) => void handleSwitchTemplate(tpl)}
            onDownloadPdf={() => void handleDownloadPdf()}
            downloadingPdf={downloadingPdf}
            onChangeResume={() => setShowUploader(true)}
          />
        </section>
      </div>

      {/* Modals */}
      <AtsScoringModal
        open={scoringModalOpen}
        onOpenChange={setScoringModalOpen}
        checksCount={report.rwReport?.checksCount}
      />

      {currentEvaluatedResume ? (
        <AtsRewriteModal
          open={rewriteModalOpen}
          onOpenChange={setRewriteModalOpen}
          resumeId={currentEvaluatedResume._id}
          bullets={report.rwReport?.bullets ?? []}
          initialLine={rewriteTargetLine}
          targetCheckId={rewriteTargetCheckId}
          onApplyLine={handleApplyLineRewrite}
        />
      ) : null}
    </div>
  );
}
