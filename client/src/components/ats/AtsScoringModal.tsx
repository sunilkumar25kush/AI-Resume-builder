import { CheckCircle2, Info } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PILLARS = [
  {
    name: "Impact (37 pts)",
    detail: "Quantified metrics across 75%+ of bullets, strong action verbs, accomplishment depth, and eliminating vague phrasing.",
  },
  {
    name: "Brevity (21 pts)",
    detail: "Word count and core bullet depth calibrated to your career level, keeping bullets concise (1–2 lines) rather than walls of text.",
  },
  {
    name: "Style (22 pts)",
    detail: "Zero clichés or buzzwords, varied action verbs without repetition, implied third-person phrasing, tense consistency, and no filler sections.",
  },
  {
    name: "Sections & ATS (20 pts)",
    detail: "Clean text extraction, contact fields in document body, standard headings, clear timeline dates, and balanced skills.",
  },
];

export function AtsScoringModal({
  open,
  onOpenChange,
  checksCount = 17,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  checksCount?: number;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg text-[#1B1C1F]">
            <Info className="h-5 w-5 text-[#5346E0]" aria-hidden />
            How your resume score works
          </DialogTitle>
          <DialogDescription className="text-sm text-[#565D7A]">
            Your score (0–100) is calculated deterministically across {checksCount} recruiter and ATS screening checks — weighted by real hiring impact rather than a simple average.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 pt-1">
          {PILLARS.map((pillar) => (
            <div key={pillar.name} className="flex items-start gap-2.5 rounded-xl border border-[#E5E7F2] bg-[#F8FAFD] p-3.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#177245]" aria-hidden />
              <div>
                <p className="text-sm font-semibold text-[#1B1C1F]">{pillar.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#565D7A]">{pillar.detail}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs leading-relaxed text-[#64748B]">
          Each check is scored out of 10. Passing every check yields 100/100; fixing higher-weight checks (like quantified impact and strong verbs) recovers the most points right away.
        </p>
      </DialogContent>
    </Dialog>
  );
}
