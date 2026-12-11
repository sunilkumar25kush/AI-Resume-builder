import { useMemo, useState } from "react";
import { AlertTriangle, Check, Edit3, HelpCircle, RefreshCw, RotateCcw, Sparkles, X } from "lucide-react";

import type { ReviewableSuggestion, SuggestionDecisionStatus } from "@/components/intelligence/applySuggestions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { AiChange, ParsedResumeData } from "@/types";

const SECTION_LABELS: Record<string, string> = {
  summary: "Professional Summary",
  experience: "Work Experience",
  projects: "Project Descriptions",
  skills: "Technical Skills",
  achievements: "Achievements",
  keywords: "JD Keyword Alignment",
  clarity: "Content Clarity",
};

function getCategoryKey(change: AiChange): string {
  const sec = (change.section || "").toLowerCase();
  if (SECTION_LABELS[sec]) return sec;
  if (change.type === "improve-summary") return "summary";
  if (change.type === "improve-experience") return "experience";
  if (change.type === "improve-project") return "projects";
  if (change.type === "improve-achievements") return "achievements";
  if (change.type === "improve-clarity") return "clarity";
  if (change.type === "add-keyword") return "keywords";
  return "skills";
}

function getCategoryLabel(change: AiChange): string {
  return SECTION_LABELS[getCategoryKey(change)] ?? "Technical Skills";
}

function getOriginalPreview(change: AiChange, resume: ParsedResumeData): string {
  if (change.original && change.original.trim()) return change.original;
  const sec = getCategoryKey(change);
  if (sec === "summary") return resume.summary || "(Empty professional summary)";
  if (sec === "experience") {
    if (typeof change.targetIndex === "number" && resume.experience?.[change.targetIndex]) {
      return resume.experience[change.targetIndex].description || "(No description)";
    }
    return resume.experience?.[0]?.description || "(Experience entry)";
  }
  if (sec === "achievements") {
    if (typeof change.targetIndex === "number" && resume.experience?.[change.targetIndex]) {
      return resume.experience[change.targetIndex].achievements || resume.experience[change.targetIndex].description || "(No achievements listed)";
    }
    return resume.awards?.join("\n") || "(No achievements listed)";
  }
  if (sec === "projects") {
    if (typeof change.targetIndex === "number" && resume.projects?.[change.targetIndex]) {
      return resume.projects[change.targetIndex].description || "(No description)";
    }
    return resume.projects?.[0]?.description || "(Project entry)";
  }
  if (sec === "skills" || sec === "keywords") {
    return "(Not currently listed in resume)";
  }
  return resume.summary || "(Current resume text)";
}

interface SuggestionReviewListProps {
  suggestions: ReviewableSuggestion[];
  baseResumeData: ParsedResumeData;
  regeneratingId?: string | null;
  onUpdateStatus: (id: string, status: SuggestionDecisionStatus) => void;
  onUpdateValue: (id: string, value: string) => void;
  onRegenerate?: (id: string) => void;
  onAcceptAllPending?: () => void;
  onUndoAllAccepted?: () => void;
}

export function SuggestionReviewList({
  suggestions,
  baseResumeData,
  regeneratingId = null,
  onUpdateStatus,
  onUpdateValue,
  onRegenerate,
  onAcceptAllPending,
  onUndoAllAccepted,
}: SuggestionReviewListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const categoriesPresent = useMemo(() => {
    const keys = new Set(suggestions.map((s) => getCategoryKey(s.change)));
    return [...keys];
  }, [suggestions]);

  const filteredSuggestions = useMemo(() => {
    if (categoryFilter === "all") return suggestions;
    return suggestions.filter((s) => getCategoryKey(s.change) === categoryFilter);
  }, [suggestions, categoryFilter]);

  if (suggestions.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-sm text-muted-foreground">
          No specific rewrite suggestions were returned for this pair. You can still review missing skills and continue to the editor.
        </CardContent>
      </Card>
    );
  }

  const pendingCount = suggestions.filter((s) => s.status === "pending").length;
  const acceptedCount = suggestions.filter((s) => s.status === "accepted").length;
  const rejectedCount = suggestions.filter((s) => s.status === "rejected").length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="outline">{pendingCount} pending</Badge>
          <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            {acceptedCount} accepted
          </Badge>
          <Badge variant="secondary">{rejectedCount} rejected</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onUndoAllAccepted && acceptedCount > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={onUndoAllAccepted}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Undo All Accepted
            </Button>
          )}
          {onAcceptAllPending && pendingCount > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={onAcceptAllPending}>
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" aria-hidden />
              Accept All Pending
            </Button>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      {categoriesPresent.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter optimization categories">
          <button
            type="button"
            role="tab"
            aria-selected={categoryFilter === "all"}
            onClick={() => setCategoryFilter("all")}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              categoryFilter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            All ({suggestions.length})
          </button>
          {categoriesPresent.map((key) => {
            const count = suggestions.filter((s) => getCategoryKey(s.change) === key).length;
            const active = categoryFilter === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(key)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {SECTION_LABELS[key] ?? key} ({count})
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {filteredSuggestions.map((item) => {
          const isEditing = editingId === item.id;
          const isRegenerating = regeneratingId === item.id;
          const originalText = getOriginalPreview(item.change, baseResumeData);
          const categoryLabel = getCategoryLabel(item.change);
          const truthFlags = item.change.truthFlags ?? [];
          const missingPrompt = item.change.missingInfoPrompt ?? "";

          return (
            <Card
              key={item.id}
              className={cn(
                "transition-colors",
                item.status === "accepted" && "border-emerald-500/40 bg-emerald-500/[0.03]",
                item.status === "rejected" && "opacity-70 bg-muted/30",
              )}
            >
              <CardContent className="flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Badge variant="secondary" className="text-[11px]">
                      {categoryLabel}
                    </Badge>
                    {item.change.reason && (
                      <span className="text-xs text-muted-foreground">{item.change.reason}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.status !== "accepted" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 border-emerald-500/30 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400"
                        onClick={() => onUpdateStatus(item.id, "accepted")}
                      >
                        <Check className="mr-1 h-3.5 w-3.5" aria-hidden />
                        Accept
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs"
                        onClick={() => onUpdateStatus(item.id, "pending")}
                      >
                        <RotateCcw className="mr-1 h-3 w-3" aria-hidden />
                        Undo
                      </Button>
                    )}

                    {item.status !== "rejected" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8 text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          setEditingId(null);
                          onUpdateStatus(item.id, "rejected");
                        }}
                      >
                        <X className="mr-1 h-3.5 w-3.5" aria-hidden />
                        Reject
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant={isEditing ? "secondary" : "ghost"}
                      className="h-8"
                      onClick={() => setEditingId(isEditing ? null : item.id)}
                    >
                      <Edit3 className="mr-1 h-3.5 w-3.5" aria-hidden />
                      {isEditing ? "Done" : "Edit"}
                    </Button>

                    {onRegenerate && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8"
                        disabled={isRegenerating}
                        onClick={() => onRegenerate(item.id)}
                        aria-label={`Regenerate ${categoryLabel} suggestion`}
                      >
                        <RefreshCw className={cn("mr-1 h-3.5 w-3.5", isRegenerating && "animate-spin")} aria-hidden />
                        {isRegenerating ? "Regenerating…" : "Regenerate"}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Truthfulness Verification & Missing Details Prompts */}
                {truthFlags.length > 0 && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/[0.08] p-2.5 text-xs"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
                    <div className="space-y-0.5">
                      {truthFlags.map((flag, i) => (
                        <p key={i} className="text-foreground">{flag}</p>
                      ))}
                    </div>
                  </div>
                )}

                {missingPrompt && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-primary/[0.04] px-3 py-2 text-xs text-muted-foreground">
                    <span className="flex items-start gap-1.5">
                      <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                      <span>{missingPrompt}</span>
                    </span>
                    {!isEditing && (
                      <Button
                        type="button"
                        size="sm"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={() => setEditingId(item.id)}
                      >
                        Provide Details
                      </Button>
                    )}
                  </div>
                )}

                {/* Original vs Improved Diff */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border bg-muted/30 p-3 text-xs space-y-1">
                    <p className="font-semibold uppercase tracking-wider text-[10px] text-muted-foreground">
                      Original Content
                    </p>
                    <p className="whitespace-pre-wrap text-muted-foreground">{originalText}</p>
                  </div>

                  <div className="rounded-xl border border-primary/20 bg-primary/[0.02] p-3 text-xs space-y-1.5">
                    <p className="font-semibold uppercase tracking-wider text-[10px] text-primary">
                      {item.status === "rejected" ? "Suggested (Rejected)" : "Improved Content"}
                    </p>
                    {isEditing ? (
                      <Textarea
                        value={item.editedValue}
                        rows={3}
                        onChange={(e) => onUpdateValue(item.id, e.target.value)}
                        className="text-xs bg-background"
                        aria-label={`Edit suggestion for ${categoryLabel}`}
                      />
                    ) : (
                      <p
                        className={cn(
                          "whitespace-pre-wrap font-medium text-foreground",
                          item.status === "rejected" && "line-through text-muted-foreground",
                        )}
                      >
                        {item.editedValue}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
