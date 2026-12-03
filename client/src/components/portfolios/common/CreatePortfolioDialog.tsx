/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  ExternalLink,
  Eye,
  FileText,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "@/lib/toast";

import { getApiErrorMessage } from "@/api/client";
import { portfoliosApi } from "@/api/portfolios";
import { Ring, TextDots } from "@/components/loading-ui";
import { UploadDropzone } from "@/components/resumes/UploadDropzone";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { PortfolioCreationAnimationModal } from "@/components/portfolios/common/PortfolioCreationAnimationModal";
import { useAuthStore } from "@/stores/auth";
import { usePortfoliosStore } from "@/stores/portfolios";
import { useResumesStore } from "@/stores/resumes";
import type { CreatePortfolioInput, Portfolio, PortfolioDesignSettings } from "@/types";

export const TEMPLATE_OPTIONS: Array<{
  id: PortfolioDesignSettings["template"];
  name: string;
  desc: string;
  badge: string;
  gradient: string;
  previewNote: string;
}> = [
    {
      id: "spotlight",
      name: "Spotlight",
      desc: "Obsidian & crimson aesthetic with avatar halo, dynamic typewriter, connected expertise tree & featured work spotlight",
      badge: "Spotlight ★",
      gradient: "from-rose-600 via-red-600 to-neutral-950",
      previewNote: "Obsidian & Crimson Halo",
    },
    {
      id: "poster",
      name: "Poster Brutalist",
      desc: "High-contrast brutalist monochrome typography, giant watermark, infinite marquee ticker & staggered cards",
      badge: "Brutalist ★",
      gradient: "from-neutral-900 via-neutral-800 to-black",
      previewNote: "Brutalist Monochrome",
    },
    {
      id: "devport",
      name: "DevPort",
      desc: "Cosmic dark theme, orbital avatar, glowing typewriter & floating code card",
      badge: "Featured ★",
      gradient: "from-cyan-500 via-indigo-500 to-pink-500",
      previewNote: "Cosmic Dark & Orbital Badges",
    },
    {
      id: "creative",
      name: "Modern 3D",
      desc: "Midnight indigo theme, 3D avatar halo, electric purple gradient & stats",
      badge: "Popular ★",
      gradient: "from-purple-600 via-indigo-600 to-blue-600",
      previewNote: "Midnight & 3D Avatar Halo",
    },
    {
      id: "developer",
      name: "Tech / Dev",
      desc: "Terminal accents, GitHub repository links, and code highlights",
      badge: "Engineering",
      gradient: "from-emerald-500 via-teal-500 to-cyan-500",
      previewNote: "Terminal & Code Accents",
    },
    {
      id: "minimal",
      name: "Minimalist",
      desc: "Typography-focused editorial elegance with generous whitespace",
      badge: "Editorial",
      gradient: "from-neutral-700 via-neutral-500 to-neutral-400",
      previewNote: "Quiet Editorial Whitespace",
    },
    {
      id: "editorial",
      name: "Crimson Editorial",
      desc: "Magazine presentation deck with crimson linen palette, handwritten script accents, cutout portrait arches & polaroids",
      badge: "Editorial ★",
      gradient: "from-red-800 via-rose-900 to-amber-950",
      previewNote: "Crimson & Linen Deck Spreads",
    },
    {
      id: "doodle",
      name: "Doodle Scrapbook",
      desc: "Handmade notebook atelier with organic ballpoint ink doodles, warm parchment & matte slate contrast, and device mockups",
      badge: "Handmade ★",
      gradient: "from-stone-800 via-indigo-950 to-stone-900",
      previewNote: "Doodle Scribbles & Parchment Deck",
    },
  ];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface CreatePortfolioDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTemplate?: PortfolioDesignSettings["template"];
  onSuccess?: (created: Portfolio) => void;
}

export default function CreatePortfolioDialog({
  open,
  onOpenChange,
  initialTemplate,
  onSuccess,
}: CreatePortfolioDialogProps) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const prepend = usePortfoliosStore((state) => state.prepend);
  const resumes = useResumesStore((state) => state.items);
  const fetchResumes = useResumesStore((state) => state.fetch);

  const [sourceType, setSourceType] = useState<"upload" | "resume" | "scratch">("upload");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [portfolioTitle, setPortfolioTitle] = useState<string>("");
  const [selectedTemplate, setSelectedTemplate] = useState<PortfolioDesignSettings["template"]>(
    initialTemplate || "spotlight",
  );
  const [submitting, setSubmitting] = useState(false);
  const [submittingStatus, setSubmittingStatus] = useState<string>("");

  useEffect(() => {
    if (open && initialTemplate) {
      setSelectedTemplate(initialTemplate);
    }
  }, [open, initialTemplate]);

  useEffect(() => {
    if (open) {
      void fetchResumes();
    }
  }, [open, fetchResumes]);

  // Set default title based on authenticated user name
  useEffect(() => {
    if (user?.name && !portfolioTitle) {
      setPortfolioTitle(`${user.name.split(" ")[0]}'s Portfolio`);
    }
  }, [user, portfolioTitle]);

  // Select first resume by default if available
  useEffect(() => {
    if (resumes.length > 0 && !selectedResumeId) {
      setSelectedResumeId(resumes[0]._id);
    }
  }, [resumes, selectedResumeId]);

  const handleCreateSubmit = async () => {
    if (!portfolioTitle.trim()) {
      toast.error("Please enter a title for your portfolio");
      return;
    }

    if (sourceType === "upload" && !uploadedFile) {
      toast.error("Please select or drop a resume file (PDF or DOCX)");
      return;
    }

    if (sourceType === "resume" && !selectedResumeId) {
      toast.error("Please select an existing resume to import");
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      let created: Portfolio;
      if (sourceType === "upload" && uploadedFile) {
        setSubmittingStatus("Uploading & extracting career data with Gemini AI...");
        created = await portfoliosApi.uploadAndGenerate(
          uploadedFile,
          { template: selectedTemplate, title: portfolioTitle.trim() },
          (pct) => setUploadProgress(pct),
        );
        toast.success("Portfolio generated successfully with Gemini AI!");
      } else if (sourceType === "resume" && selectedResumeId) {
        setSubmittingStatus("Compiling portfolio from selected resume with Gemini AI...");
        created = await portfoliosApi.generateFromResume(selectedResumeId, {
          template: selectedTemplate,
          title: portfolioTitle.trim(),
        });
        toast.success("Portfolio generated successfully from resume!");
      } else {
        setSubmittingStatus("Creating blank portfolio draft...");
        const payload: CreatePortfolioInput = {
          title: portfolioTitle.trim(),
          design: { template: selectedTemplate },
        };
        created = await portfoliosApi.create(payload);
        toast.success("Blank portfolio draft created!");
      }

      prepend(created);
      onSuccess?.(created);
      setSubmittingStatus("Finalizing portfolio theme & assets...");
      // Brief aesthetic pause to showcase the completed AI creation state
      await new Promise((resolve) => setTimeout(resolve, 600));

      onOpenChange(false);
      setUploadedFile(null);
      setUploadProgress(null);
      navigate(`/portfolios/${created._id}/edit`);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
      setSubmittingStatus("");
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-xl max-h-[min(92dvh,820px)] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="p-5 pb-3 border-b shrink-0 bg-background/95">
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" aria-hidden />
              Generate Portfolio Website
            </DialogTitle>
            <DialogDescription>
              Upload a resume or start fresh to create an AI-powered personal portfolio.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 min-h-0">
            {/* Title Input */}
            <div className="space-y-1.5">
              <Label htmlFor="portfolio-title">Portfolio Title</Label>
              <Input
                id="portfolio-title"
                value={portfolioTitle}
                onChange={(e) => setPortfolioTitle(e.target.value)}
                placeholder="e.g. Rahul Sharma — Full Stack Engineer"
                maxLength={100}
                disabled={submitting}
              />
            </div>

            {/* Source Selection */}
            <div className="space-y-1.5">
              <Label>Source Option</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setSourceType("upload")}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors ${sourceType === "upload"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-border hover:bg-accent/40"
                    }`}
                >
                  <div className="flex items-center gap-1.5 font-medium text-xs">
                    <UploadCloud className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden />
                    <span>Upload File</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">PDF or DOCX</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setSourceType("resume")}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors ${sourceType === "resume"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-border hover:bg-accent/40"
                    }`}
                >
                  <div className="flex items-center gap-1.5 font-medium text-xs">
                    <FileText className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden />
                    <span>Saved Resume</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">From account</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setSourceType("scratch")}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors ${sourceType === "scratch"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-border hover:bg-accent/40"
                    }`}
                >
                  <div className="flex items-center gap-1.5 font-medium text-xs">
                    <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden />
                    <span>Start Blank</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">Empty draft</span>
                </button>
              </div>
            </div>

            {/* If Upload source, show file dropzone */}
            {sourceType === "upload" && (
              <div className="space-y-2">
                <Label>Upload Resume (PDF or DOCX)</Label>
                {uploadedFile ? (
                  <div className="flex items-center justify-between rounded-xl border border-primary/40 bg-primary/5 p-3 text-sm">
                    <div className="flex items-center gap-2.5 truncate">
                      <FileText className="h-5 w-5 text-primary shrink-0" aria-hidden />
                      <div className="truncate">
                        <p className="font-medium truncate">{uploadedFile.name}</p>
                        <p className="text-xs text-muted-foreground">{formatBytes(uploadedFile.size)}</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={submitting}
                      onClick={() => setUploadedFile(null)}
                      title="Remove file"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                ) : (
                  <UploadDropzone
                    uploading={submitting}
                    progress={uploadProgress}
                    onFile={(file) => setUploadedFile(file)}
                    copyTitle="Drop resume file here or click to browse"
                    copyHint="PDF or DOCX (max 10 MB)"
                  />
                )}
              </div>
            )}

            {/* If Saved Resume source, select which resume */}
            {sourceType === "resume" && (
              <div className="space-y-1.5">
                <Label htmlFor="resume-select">Select Saved Resume</Label>
                {resumes.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                    No parsed resumes found in your account. You can choose "Upload File" above to parse a new file directly.
                  </p>
                ) : (
                  <select
                    id="resume-select"
                    value={selectedResumeId}
                    disabled={submitting}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {resumes.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.parsedData?.name || r.fileName || "Untitled Resume"} ({r.template || "Standard"})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Template Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Choose Portfolio Template
                </Label>
                <span className="text-[11px] font-mono text-primary font-semibold">
                  {selectedTemplate === "devport" ? "DevPort Cosmic" : selectedTemplate === "creative" ? "Modern 3D" : selectedTemplate}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[240px] overflow-y-auto pr-1">
                {TEMPLATE_OPTIONS.map((tpl) => {
                  const isSelected = selectedTemplate === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => setSelectedTemplate(tpl.id)}
                      className={`group relative flex flex-col items-start rounded-xl border p-3 text-left transition-all overflow-hidden ${isSelected
                        ? "border-primary bg-primary/5 ring-2 ring-primary/30 shadow-xs"
                        : "border-border hover:border-primary/40 hover:bg-accent/40"
                        }`}
                    >
                      {/* Gradient Accent Bar */}
                      <div className={`h-1.5 w-full rounded-full bg-gradient-to-r ${tpl.gradient} mb-2.5 opacity-90 group-hover:opacity-100 transition-opacity`} />

                      <div className="flex w-full items-center justify-between text-xs font-bold gap-2">
                        <span className="truncate">{tpl.name}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0 ${isSelected ? "bg-primary text-primary-foreground font-semibold" : "bg-muted text-muted-foreground"
                          }`}>
                          {tpl.badge}
                        </span>
                      </div>

                      <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                        {tpl.desc}
                      </p>

                      <div className="mt-2.5 w-full flex items-center justify-between text-[11px] gap-2 pt-1.5 border-t border-border/40">
                        <div className="flex items-center gap-1 min-w-0 truncate text-[10px] font-mono text-muted-foreground/80">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary/60 shrink-0" />
                          <span className="truncate">{tpl.previewNote}</span>
                        </div>
                        <a
                          href={`/portfolio-templates/${tpl.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground border border-primary/25 shadow-2xs transition-all duration-150 shrink-0 hover:scale-105 active:scale-95"
                          title={`Live full-screen preview of ${tpl.name} template`}
                        >
                          <Eye className="h-3 w-3" />
                          <span>Live Preview</span>
                          <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                        </a>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Status / Progress Notification when submitting */}
            {submitting && (
              <div className="space-y-2 rounded-xl bg-primary/5 border border-primary/20 p-3">
                <div className="flex items-center gap-2 text-xs font-medium text-primary">
                  <Ring className="h-4 w-4 shrink-0" aria-hidden />
                  <TextDots>{(submittingStatus || "AI is thinking").replace(/\.+$/, "")}</TextDots>
                </div>
                {uploadProgress !== null && uploadProgress > 0 && uploadProgress < 100 && (
                  <Progress value={uploadProgress} className="h-1.5" />
                )}
              </div>
            )}
          </div>

          <DialogFooter className="p-4 border-t bg-muted/40 shrink-0 gap-2 sm:gap-2 flex flex-col sm:flex-row items-center justify-end -mx-0 -mb-0 rounded-b-xl">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button onClick={handleCreateSubmit} disabled={submitting} className="w-full sm:w-auto">
              {submitting ? (
                <>
                  <Ring className="mr-2 h-4 w-4" aria-hidden />
                  <TextDots>Thinking</TextDots>
                </>
              ) : (
                "Generate Portfolio"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Animated Multi-Step AI Portfolio Creation Showcase */}
      {submitting && (
        <PortfolioCreationAnimationModal
          isOpen={submitting}
          statusMessage={submittingStatus}
          uploadProgress={uploadProgress}
          templateName={selectedTemplate === "devport" ? "DevPort" : selectedTemplate}
        />
      )}
    </>
  );
}
