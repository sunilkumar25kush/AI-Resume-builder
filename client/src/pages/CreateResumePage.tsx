import { Link, useSearchParams } from "react-router";
import { ArrowLeft, CloudUpload, FilePlus2, Sparkles, Wand2 } from "lucide-react";

import { ScratchResumeFlow } from "@/components/resumes/create/ScratchResumeFlow";
import { TailorResumeFlow } from "@/components/resumes/create/TailorResumeFlow";
import { UploadResumeFlow } from "@/components/resumes/create/UploadResumeFlow";
import type { ResumeCreationMode } from "@/components/resumes/CreateResumeDialog";
import { OperationDisclosure } from "@/components/billing/OperationDisclosure";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { findResumeTemplateBySlug } from "@/templates";
import type { ResumeTemplate } from "@/types";

const MODE_TABS: {
  id: ResumeCreationMode;
  label: string;
  subtitle: string;
  icon: typeof CloudUpload;
}[] = [
  {
    id: "upload",
    label: "Upload Existing Resume",
    subtitle: "Parse PDF/DOCX into editable review",
    icon: CloudUpload,
  },
  {
    id: "scratch",
    label: "Start From Scratch",
    subtitle: "Pick from 10 templates & edit",
    icon: FilePlus2,
  },
  {
    id: "tailor",
    label: "Tailor Resume to a Job",
    subtitle: "Analyze JD, ATS score & AI rewrite",
    icon: Wand2,
  },
];

function parseMode(raw: string | null): ResumeCreationMode {
  if (raw === "scratch" || raw === "tailor" || raw === "upload") return raw;
  return "upload";
}

export default function CreateResumePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = parseMode(searchParams.get("mode"));
  const matchedTemplate = findResumeTemplateBySlug(searchParams.get("template") || undefined);
  const initialTemplate = matchedTemplate ? (matchedTemplate.id as ResumeTemplate) : undefined;

  const setMode = (nextMode: ResumeCreationMode) => {
    setSearchParams(
      initialTemplate ? { mode: nextMode, template: initialTemplate } : { mode: nextMode },
      { replace: true },
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            <span>Unified Resume Creation</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Create New Resume</h1>
          <p className="text-sm text-muted-foreground">
            Upload an existing resume, start from scratch across all 10 templates, or tailor directly to a job posting.
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
          <Link to="/resumes">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Saved Resumes
          </Link>
        </Button>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="tablist" aria-label="Resume creation options">
        {MODE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(tab.id)}
              className={cn(
                "flex items-center gap-3 rounded-2xl border p-4 text-left transition-all",
                active
                  ? "border-primary bg-primary/5 ring-1 ring-primary/25 shadow-2xs"
                  : "border-border bg-card hover:border-primary/40 hover:bg-muted/30",
              )}
            >
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-foreground">{tab.label}</span>
                <span className="block truncate text-xs text-muted-foreground">{tab.subtitle}</span>
              </span>
            </button>
          );
        })}
      </div>

      <OperationDisclosure
        operation={
          mode === "upload"
            ? "resume_upload_parse"
            : mode === "tailor"
              ? "ai_optimization"
              : "resume_creation"
        }
        secondaryOperation="pdf_export"
      />

      {/* Active Mode Content */}
      {mode === "upload" && <UploadResumeFlow />}
      {mode === "scratch" && <ScratchResumeFlow initialTemplate={initialTemplate} />}
      {mode === "tailor" && <TailorResumeFlow />}
    </div>
  );
}
