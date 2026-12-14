import { useEffect, useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { toast } from "@/lib/toast";

import { atsApi, type AtsLineSuggestion, type RwAffectedLine } from "@/api/ats";
import { getApiErrorMessage } from "@/api/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface AtsRewriteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resumeId: string;
  bullets: RwAffectedLine[];
  initialLine: RwAffectedLine | null;
  targetCheckId?: string;
  onApplyLine: (line: RwAffectedLine, nextText: string) => Promise<void>;
}

export function AtsRewriteModal({
  open,
  onOpenChange,
  resumeId,
  bullets,
  initialLine,
  targetCheckId = "",
  onApplyLine,
}: AtsRewriteModalProps) {
  const [selectedLine, setSelectedLine] = useState<RwAffectedLine | null>(initialLine);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [suggestions, setSuggestions] = useState<AtsLineSuggestion[]>([]);
  const [draftText, setDraftText] = useState("");

  useEffect(() => {
    if (!open) return;
    const line = initialLine ?? bullets[0] ?? null;
    setSelectedLine(line);
    setDraftText(line?.text ?? "");
    setSuggestions([]);
    if (line) {
      void fetchSuggestions(line);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialLine?.id]);

  const fetchSuggestions = async (line: RwAffectedLine) => {
    setLoading(true);
    try {
      const res = await atsApi.rewriteLine({
        resumeId,
        lineText: line.text,
        section: line.section,
        entryTitle: line.entryTitle,
        targetCheckId,
      });
      setSuggestions(res.suggestions ?? []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectBullet = (line: RwAffectedLine) => {
    setSelectedLine(line);
    setDraftText(line.text);
    setSuggestions([]);
    void fetchSuggestions(line);
  };

  const handleApply = async (textToApply: string) => {
    if (!selectedLine || !textToApply.trim() || applying) return;
    setApplying(true);
    try {
      await onApplyLine(selectedLine, textToApply.trim());
      onOpenChange(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setApplying(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] max-w-[95vw] flex-col overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg text-[#1B1C1F]">
            <Sparkles className="h-4 w-4 text-[#5346E0]" aria-hidden />
            Rewrite a line for ATS impact
          </DialogTitle>
          <DialogDescription className="text-xs text-[#565D7A]">
            Pick any line from your resume or customize an AI rewrite below. Applying updates your resume and recalculates your score immediately.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto pr-1">
          {bullets.length > 1 ? (
            <div className="flex flex-col gap-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#565D7A]">
                Select resume bullet ({bullets.length})
              </p>
              <div className="max-h-32 overflow-y-auto rounded-xl border border-[#E5E7F2] bg-[#F8FAFD] p-1.5">
                {bullets.map((b) => {
                  const active = selectedLine?.id === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleSelectBullet(b)}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? "bg-[#1F3A5F] font-medium text-white"
                          : "text-[#2F3B51] hover:bg-[#ECF1F8]"
                      }`}
                    >
                      <span className="line-clamp-1">{b.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {selectedLine ? (
            <>
              <div className="rounded-xl border-l-4 border-l-amber-400 border border-[#E5E7F2] bg-[#FDFBF5] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#82858E]">
                  Original — {selectedLine.entryTitle}
                </p>
                <p className="mt-1 font-serif text-sm italic text-[#2F3B51]">{selectedLine.text}</p>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#1B1C1F]">AI Rewrite Suggestions</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void fetchSuggestions(selectedLine)}
                    disabled={loading || applying}
                    className="h-7 px-2 text-xs text-[#5346E0]"
                  >
                    Regenerate
                  </Button>
                </div>

                {loading ? (
                  <div className="flex items-center gap-2 rounded-xl border border-[#E5E7F2] bg-[#F8FAFD] p-4 text-xs text-[#565D7A]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#5346E0]" aria-hidden />
                    Generating stronger ATS options…
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {suggestions.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col gap-2 rounded-xl border border-[#DBE3EF] bg-white p-3.5 transition-colors hover:border-[#5346E0]/50"
                      >
                        <p className="text-sm leading-relaxed text-[#1B1C1F]">{item.text}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11.5px] text-[#565D7A]">{item.reason}</span>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-xs"
                              onClick={() => setDraftText(item.text)}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={applying}
                              onClick={() => void handleApply(item.text)}
                              className="h-7 bg-[#5346E0] px-2.5 text-xs text-white hover:bg-[#4438CA]"
                            >
                              <Check className="mr-1 h-3 w-3" aria-hidden />
                              Apply
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2 border-t border-[#E5E7F2] pt-3">
                <p className="text-xs font-semibold text-[#1B1C1F]">Custom Edit</p>
                <Textarea
                  rows={3}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  className="text-sm"
                  aria-label="Custom line edit"
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={applying || !draftText.trim() || draftText.trim() === selectedLine.text}
                    onClick={() => void handleApply(draftText)}
                    className="bg-[#1F3A5F] text-white hover:bg-[#172B47]"
                  >
                    {applying ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
                    Save Custom Line
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <p className="py-6 text-center text-sm text-[#565D7A]">
              No editable experience or project bullets found yet. Add experience or projects in the Resume Editor first.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
