import { useNavigate } from "react-router";
import { ArrowRight, CloudUpload, FilePlus2, Sparkles, Wand2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ResumeCreationMode = "upload" | "scratch" | "tailor";

interface CreateResumeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectMode?: (mode: ResumeCreationMode) => void;
}

const CREATION_OPTIONS: {
  mode: ResumeCreationMode;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
  icon: typeof CloudUpload;
  accentClass: string;
  featured?: boolean;
}[] = [
  {
    mode: "upload",
    badge: "Option A",
    title: "Upload Existing Resume",
    description: "Import a PDF or DOCX resume. We parse every section into an editable review screen before styling.",
    highlights: ["Personal info & URLs", "Experience, projects & skills", "Education & certifications"],
    icon: CloudUpload,
    accentClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  },
  {
    mode: "scratch",
    badge: "Option B",
    title: "Start From Scratch",
    description: "Start clean with a curated layout across all 10 resume templates and craft every detail in the live editor.",
    highlights: ["All 10 ATS & visual templates", "Custom fonts, colors & spacing", "Drag-and-drop section order"],
    icon: FilePlus2,
    accentClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  },
  {
    mode: "tailor",
    badge: "Option C",
    title: "Tailor Resume to a Job",
    description: "Pair any resume with a target job description to analyze skills, calculate ATS match %, and apply AI tailoring.",
    highlights: ["Instant JD keyword extraction", "Initial ATS match score", "AI suggestions & editor handoff"],
    icon: Wand2,
    accentClass: "bg-primary/15 text-primary border-primary/25",
    featured: true,
  },
];

export function CreateResumeDialog({ open, onOpenChange, onSelectMode }: CreateResumeDialogProps) {
  const navigate = useNavigate();

  const handleChoose = (mode: ResumeCreationMode) => {
    onOpenChange(false);
    if (onSelectMode) {
      onSelectMode(mode);
      return;
    }
    navigate(`/resumes/new?mode=${mode}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] sm:max-w-3xl lg:max-w-4xl max-h-[90dvh] overflow-y-auto rounded-2xl p-5 sm:p-6">
        <DialogHeader className="text-left">
          <div className="flex items-center gap-2 text-xs font-medium text-primary mb-1">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            <span>Unified Resume Studio</span>
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight">
            Create New Resume
          </DialogTitle>
          <DialogDescription>
            Choose how you want to start — all paths open in the same live editor, customization studio, and PDF export engine.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CREATION_OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.mode}
                type="button"
                onClick={() => handleChoose(option.mode)}
                className={cn(
                  "group flex flex-col gap-4 rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  option.featured
                    ? "border-primary/40 bg-primary/[0.03] dark:bg-primary/[0.06]"
                    : "border-border bg-card",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("flex h-11 w-11 items-center justify-center rounded-xl border", option.accentClass)}>
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <Badge variant={option.featured ? "default" : "secondary"} className="text-[11px] font-medium">
                    {option.badge}
                  </Badge>
                </div>

                <div className="flex flex-col gap-1.5">
                  <h3 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors">
                    {option.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {option.description}
                  </p>
                </div>

                <ul className="mt-auto flex flex-col gap-1.5 pt-2 border-t border-border/60 text-xs text-muted-foreground">
                  {option.highlights.map((item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary/70 shrink-0" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <span className="flex items-center gap-1.5 text-xs font-semibold text-primary pt-1">
                  Continue <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
