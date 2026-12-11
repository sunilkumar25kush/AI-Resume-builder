import { useState } from "react";
import { AlertTriangle, Check, Info, RefreshCw, Sparkles, X } from "lucide-react";
import { toast } from "@/lib/toast";

import { getApiErrorMessage } from "@/api/client";
import {
  ASSIST_ACTION_LABELS,
  aiApi,
  type AssistAction,
  type AssistSection,
} from "@/api/ai";
import { Ring, TextDots } from "@/components/loading-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface AiAssistMenuProps {
  section: AssistSection;
  /** Returns the current content of the section (string, string[], or entry object). */
  getContent: () => unknown;
  /** Called with the AI result ONLY after the user reviews and accepts it. */
  onResult: (result: unknown) => void;
  label?: string;
  align?: "start" | "end";
  compact?: boolean;
}

interface PendingReview {
  action: AssistAction;
  originalRaw: unknown;
  originalDisplay: string;
  suggestedRaw: unknown;
  editedText: string;
  warnings: string[];
  missingInfoPrompt: string;
}

function toDisplayString(section: AssistSection, value: unknown): string {
  if (typeof value === "string") return value;
  if (section === "skills" && Array.isArray(value)) {
    return value.join(", ");
  }
  if (value && typeof value === "object" && "description" in value) {
    return String((value as { description?: string }).description ?? "");
  }
  return "";
}

function buildAcceptedResult(section: AssistSection, originalRaw: unknown, suggestedRaw: unknown, editedText: string): unknown {
  if (section === "summary") {
    return editedText.trim() || (typeof suggestedRaw === "string" ? suggestedRaw : "");
  }
  if (section === "skills") {
    const tokens = editedText
      .split(/,|\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    return tokens.length > 0 ? tokens : suggestedRaw;
  }
  const base =
    suggestedRaw && typeof suggestedRaw === "object"
      ? { ...(suggestedRaw as Record<string, unknown>) }
      : originalRaw && typeof originalRaw === "object"
        ? { ...(originalRaw as Record<string, unknown>) }
        : {};
  return {
    ...base,
    description: editedText.trim() || toDisplayString(section, suggestedRaw),
  };
}

/**
 * Per-section AI assist menu with mandatory Before/After review:
 * AI suggests improvements side-by-side so users can Accept, Reject, Edit,
 * or Regenerate before any text in their resume changes.
 */
export function AiAssistMenu({
  section,
  getContent,
  onResult,
  label = "AI assist",
  align = "end",
  compact = false,
}: AiAssistMenuProps) {
  const [busy, setBusy] = useState<AssistAction | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [review, setReview] = useState<PendingReview | null>(null);

  const run = async (action: AssistAction, isRegenerate = false) => {
    const current = isRegenerate && review ? review.originalRaw : getContent();
    if (isRegenerate) setRegenerating(true);
    else setBusy(action);

    try {
      const { result, warnings, missingInfoPrompt } = await aiApi.assistWithReview(section, action, current);
      setReview({
        action,
        originalRaw: current,
        originalDisplay: toDisplayString(section, current),
        suggestedRaw: result,
        editedText: toDisplayString(section, result),
        warnings,
        missingInfoPrompt,
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(null);
      setRegenerating(false);
    }
  };

  const handleAccept = () => {
    if (!review) return;
    const acceptedPayload = buildAcceptedResult(
      section,
      review.originalRaw,
      review.suggestedRaw,
      review.editedText,
    );
    onResult(acceptedPayload);
    toast.success(`${ASSIST_ACTION_LABELS[review.action]} accepted — live preview updated`);
    setReview(null);
  };

  const handleReject = () => {
    setReview(null);
    toast.info("Suggestion discarded — original content kept unchanged");
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5 text-primary"
            aria-label={`AI assist — ${label}`}
          >
            {busy ? <Ring className="h-4 w-4" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
            {busy ? <TextDots>Thinking</TextDots> : !compact ? label : null}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align={align} className="w-52">
          {(Object.keys(ASSIST_ACTION_LABELS) as AssistAction[]).map((action) => (
            <DropdownMenuItem key={action} onSelect={() => void run(action)} disabled={busy !== null}>
              {ASSIST_ACTION_LABELS[action]}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled>
            <span className="text-xs text-muted-foreground">Preview before/after before applying</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={review !== null} onOpenChange={(open) => !open && setReview(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {review ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 text-primary" aria-hidden />
                  <span>Review AI Suggestion</span>
                  <Badge variant="secondary">{ASSIST_ACTION_LABELS[review.action]}</Badge>
                </DialogTitle>
                <DialogDescription>
                  Compare original vs. suggested text for this section only. Names, companies, titles, and dates are preserved untouched.
                </DialogDescription>
              </DialogHeader>

              {review.warnings.length > 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/[0.08] p-3 text-xs"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
                  <ul className="space-y-1 text-foreground">
                    {review.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {review.missingInfoPrompt && (
                <div className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/[0.04] p-3 text-xs text-muted-foreground">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>{review.missingInfoPrompt}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Before (Original)
                  </Label>
                  <div className="min-h-[140px] rounded-xl border bg-muted/30 p-3 text-xs whitespace-pre-wrap text-muted-foreground leading-relaxed">
                    {review.originalDisplay || "(Empty)"}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ai-assist-edit-after" className="text-xs font-semibold uppercase tracking-wider text-primary">
                    After (Editable AI Suggestion)
                  </Label>
                  <Textarea
                    id="ai-assist-edit-after"
                    rows={7}
                    value={review.editedText}
                    onChange={(e) => setReview({ ...review, editedText: e.target.value })}
                    className="min-h-[140px] text-xs leading-relaxed"
                  />
                </div>
              </div>

              <DialogFooter className="flex-wrap gap-2 sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={regenerating}
                  onClick={() => void run(review.action, true)}
                >
                  <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${regenerating ? "animate-spin" : ""}`} aria-hidden />
                  {regenerating ? "Regenerating…" : "Regenerate Suggestion"}
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={handleReject}>
                    <X className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    Reject &amp; Keep Original
                  </Button>
                  <Button type="button" size="sm" onClick={handleAccept} disabled={!review.editedText.trim()}>
                    <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    Accept &amp; Apply
                  </Button>
                </div>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
