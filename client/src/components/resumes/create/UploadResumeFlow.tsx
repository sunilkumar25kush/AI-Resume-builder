import { useState } from "react";
import { useNavigate } from "react-router";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Palette,
  RefreshCw,
} from "lucide-react";
import type { z } from "zod";

import { getApiErrorMessage } from "@/api/client";
import { resumesApi } from "@/api/resumes";
import { EditorFormCards } from "@/components/resumes/EditorFormCards";
import { TemplatePicker } from "@/components/resumes/TemplatePicker";
import { UploadDropzone } from "@/components/resumes/UploadDropzone";
import {
  editSchema,
  toApiPayload,
  toFormValues,
  type EditFormValues,
} from "@/components/resumes/editorForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/lib/toast";
import { useResumesStore } from "@/stores/resumes";
import type { Resume, ResumeTemplate } from "@/types";

const MAX_RESUME_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = /\.(pdf|docx)$/i;
const ALLOWED_MIME = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function countUrls(resume: Resume): number {
  const c = resume.parsedData?.contact;
  if (!c) return 0;
  let total = 0;
  if (c.linkedin || c.linkedinUrl) total += 1;
  if (c.github || c.githubUrl) total += 1;
  if (c.website || c.websiteUrl) total += 1;
  if (Array.isArray(c.customLinks)) total += c.customLinks.length;
  return total;
}

export function UploadResumeFlow() {
  const navigate = useNavigate();
  const prependResume = useResumesStore((s) => s.prepend);
  const updateResumeInStore = useResumesStore((s) => s.update);

  const [uploadedResume, setUploadedResume] = useState<Resume | null>(null);
  const [resumeTitle, setResumeTitle] = useState("");
  const [template, setTemplate] = useState<ResumeTemplate>("classic-rose-serif");
  const [showTemplates, setShowTemplates] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savingAction, setSavingAction] = useState<"edit" | "preview" | null>(null);
  const [reviewConfirmed, setReviewConfirmed] = useState(true);

  const form = useForm<z.input<typeof editSchema>, unknown, z.output<typeof editSchema>>({
    resolver: zodResolver(editSchema),
    values: uploadedResume ? toFormValues(uploadedResume) : undefined,
  });

  const handleFile = async (file: File) => {
    setUploadError(null);
    if (file.size === 0) {
      const msg = "This file is empty (0 bytes). Please choose a valid PDF or DOCX resume.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }
    if (!ALLOWED_MIME.has(file.type) && !ALLOWED_EXTENSIONS.test(file.name)) {
      const msg = "Please upload a PDF (.pdf) or Word (.docx) resume file.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      const msg = "File exceeds the 10 MB size limit. Please upload a smaller resume.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    setUploading(true);
    setProgress(0);
    try {
      const resume = await resumesApi.upload(file, setProgress);
      prependResume(resume);
      setUploadedResume(resume);
      setResumeTitle(resume.fileName);
      setTemplate((resume.template as ResumeTemplate) || "classic-rose-serif");
      const hasWarnings = (resume.parseWarnings?.length ?? 0) > 0;
      setReviewConfirmed(!hasWarnings);
      if (hasWarnings) {
        toast.warning("Resume imported with review notes — please inspect the highlighted warnings below.");
      } else {
        toast.success("Resume parsed — review and edit extracted sections below");
      }
    } catch (error) {
      const msg = getApiErrorMessage(error);
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      setProgress(null);
    }
  };

  const handleSaveAndContinue = async (destination: "edit" | "preview") => {
    if (!uploadedResume || savingAction) return;
    const isValid = await form.trigger();
    if (!isValid) {
      toast.error("Please fix the highlighted validation fields before continuing.");
      return;
    }

    setSavingAction(destination);
    try {
      const rawValues = form.getValues() as unknown as EditFormValues;
      const payload = toApiPayload(rawValues, template);
      const trimmedTitle = resumeTitle.trim();
      const updated = await resumesApi.update(uploadedResume._id, {
        ...payload,
        ...(trimmedTitle ? { fileName: trimmedTitle } : {}),
      });
      updateResumeInStore(updated);
      toast.success(
        destination === "edit"
          ? "Parsed details saved — opening live resume editor"
          : "Parsed details saved — opening live preview",
      );
      navigate(destination === "edit" ? `/resumes/${updated._id}/edit` : `/resumes/${updated._id}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSavingAction(null);
    }
  };

  if (!uploadedResume) {
    return (
      <div className="flex flex-col gap-5">
        <UploadDropzone
          uploading={uploading}
          progress={progress}
          onFile={(file) => void handleFile(file)}
          copyTitle="Upload your existing PDF or DOCX resume"
          copyHint="Drag & drop or browse (PDF or DOCX up to 10 MB) — automatically parsed into an editable review screen"
        />

        {uploadError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{uploadError}</span>
          </div>
        )}

        <Card className="bg-muted/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">What gets extracted automatically</CardTitle>
            <CardDescription className="text-xs">
              Review and refine every field on the next screen before opening the live editor or exporting.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2 text-xs text-muted-foreground sm:grid-cols-4">
            {[
              "Personal information",
              "Professional summary",
              "Work experience",
              "Education history",
              "Projects & links",
              "Technical skills",
              "Certifications",
              "LinkedIn, GitHub & URLs",
            ].map((item) => (
              <div key={item} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  const skillsCount = uploadedResume.parsedData?.skills?.length ?? 0;
  const expCount = uploadedResume.parsedData?.experience?.length ?? 0;
  const eduCount = uploadedResume.parsedData?.education?.length ?? 0;
  const projCount = uploadedResume.parsedData?.projects?.length ?? 0;
  const certCount = uploadedResume.parsedData?.certifications?.length ?? 0;
  const customCount = uploadedResume.parsedData?.customSections?.length ?? 0;
  const urlCount = countUrls(uploadedResume);
  const parseWarnings = uploadedResume.parseWarnings ?? [];
  const parseMeta = uploadedResume.parseMeta;

  return (
    <div className="flex flex-col gap-6">
      {/* Parsed summary & top actions */}
      <Card className="border-emerald-500/30 bg-emerald-500/[0.04]">
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                <FileText className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="font-semibold text-foreground">
                  Review Extracted Resume Data
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Verify personal info, summary, experience, education, projects, skills, certifications, and URLs. Correct, add, or remove any entries below — nothing was discarded.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit shrink-0"
              onClick={() => {
                setUploadedResume(null);
                setUploadError(null);
              }}
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Upload another file
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {parseMeta ? (
              <Badge variant="outline" className="uppercase">
                {parseMeta.format} · {parseMeta.pageCount} {parseMeta.pageCount === 1 ? "page" : "pages"}
              </Badge>
            ) : null}
            <Badge variant="secondary">{expCount} experience</Badge>
            <Badge variant="secondary">{eduCount} education</Badge>
            <Badge variant="secondary">{projCount} projects</Badge>
            <Badge variant="secondary">{skillsCount} skills</Badge>
            <Badge variant="secondary">{certCount} certifications</Badge>
            {customCount > 0 ? <Badge variant="secondary">{customCount} custom sections</Badge> : null}
            <Badge variant="secondary">{urlCount} URLs</Badge>
          </div>
        </CardContent>
      </Card>

      {parseWarnings.length > 0 && (
        <Card role="alert" className="border-amber-500/40 bg-amber-500/[0.06]">
          <CardContent className="flex items-start gap-3 p-4 sm:p-5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold text-foreground">
                Please review the following parsing notes before confirming
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs sm:text-sm text-muted-foreground">
                {parseWarnings.map((warning, idx) => (
                  <li key={idx}>{warning}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Title & optional template picker */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="review-resume-title">Resume Title</Label>
              <Input
                id="review-resume-title"
                value={resumeTitle}
                onChange={(e) => setResumeTitle(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer Resume"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowTemplates((prev) => !prev)}
              className="shrink-0"
            >
              <Palette className="mr-2 h-4 w-4" aria-hidden />
              {showTemplates ? "Hide Templates" : "Choose Template (10)"}
            </Button>
          </div>

          {showTemplates && (
            <div className="pt-3 border-t">
              <TemplatePicker value={template} onChange={setTemplate} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reused unified editable review form */}
      <FormProvider {...form}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSaveAndContinue("edit");
          }}
          className="flex flex-col gap-6"
        >
          <EditorFormCards />

          <div className="sticky bottom-16 lg:bottom-4 z-20 flex flex-col gap-3 rounded-2xl border bg-background/95 p-4 shadow-lg backdrop-blur">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs sm:text-sm text-foreground">
              <input
                type="checkbox"
                checked={reviewConfirmed}
                onChange={(e) => setReviewConfirmed(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              <span>
                I have reviewed and confirmed the extracted fields above (updates save directly with no duplicate copies).
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={savingAction !== null || !reviewConfirmed}
                onClick={() => void handleSaveAndContinue("preview")}
              >
                {savingAction === "preview" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Eye className="mr-2 h-4 w-4" aria-hidden />
                )}
                Confirm &amp; Preview
              </Button>
              <Button type="submit" disabled={savingAction !== null || !reviewConfirmed}>
                {savingAction === "edit" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <ArrowRight className="mr-2 h-4 w-4" aria-hidden />
                )}
                {savingAction === "edit" ? "Saving…" : "Confirm & Open in Live Editor"}
              </Button>
            </div>
          </div>
        </form>
      </FormProvider>
    </div>
  );
}
