import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { CheckCircle2, Edit3, RotateCcw, Sparkles, X } from "lucide-react";
import { toast } from "@/lib/toast";

import { aiApi, type AiSuggestion } from "@/api/ai";
import { getApiErrorMessage } from "@/api/client";
import { Ring, TextDots } from "@/components/loading-ui";
import { EMPTY_PROJECT, splitSkills, type EditFormValues } from "@/components/resumes/editorForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useJdsStore } from "@/stores/jds";

const TYPE_LABELS: Record<AiSuggestion["type"], string> = {
  "add-skill": "Skill",
  "add-keyword": "Keyword",
  "add-project": "Project",
  "improve-summary": "Summary",
  "add-section": "Section",
};

interface AiSuggestPanelProps {
  resumeId: string;
  /** Called after a suggestion is applied so the editor can green-highlight it. */
  onApplied: (suggestion: AiSuggestion) => void;
}

/**
 * Editor-time "what else should I add?" panel — reads a saved JD (or pasted
 * JD text) and lists concrete additions that would raise the ATS score.
 */
export function AiSuggestPanel({ resumeId, onApplied }: AiSuggestPanelProps) {
  const { getValues, setValue } = useFormContext<EditFormValues>();
  const jds = useJdsStore((state) => state.items);
  const fetchJds = useJdsStore((state) => state.fetch);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"jd" | "paste">("jd");
  const [jdId, setJdId] = useState("");
  const [jdText, setJdText] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<AiSuggestion[] | null>(null);
  const [applied, setApplied] = useState<Map<number, { prevValue: unknown }>>(new Map());
  const [rejected, setRejected] = useState<Set<number>>(new Set());
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editedValues, setEditedValues] = useState<Record<number, string>>({});

  const canRun = mode === "jd" ? jdId.length > 0 : jdText.trim().length >= 20;

  const run = async () => {
    setBusy(true);
    setSuggestions(null);
    setApplied(new Map());
    setRejected(new Set());
    setEditingIndex(null);
    setEditedValues({});
    try {
      const result = await aiApi.suggestions(resumeId, {
        jdId: mode === "jd" ? jdId : undefined,
        jdText: mode === "paste" ? jdText.trim() : undefined,
      });
      if (result.suggestions.length === 0) {
        toast.info("No missing items found — your resume already aligns strongly with this job description");
      }
      setSuggestions(result.suggestions);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const apply = (index: number) => {
    const suggestion = suggestions?.[index];
    if (!suggestion) return;
    const finalValue = (editedValues[index] ?? suggestion.value).trim();
    if (!finalValue) return;
    let prevValue: unknown = null;

    switch (suggestion.type) {
      case "add-skill": {
        const prev = getValues("skillsText");
        prevValue = prev;
        const current = splitSkills(prev);
        if (!current.some((s) => s.toLowerCase() === finalValue.toLowerCase())) {
          setValue("skillsText", [...current, finalValue].join("\n"), { shouldDirty: true });
        }
        break;
      }
      case "add-project": {
        const current = getValues("projects");
        prevValue = [...current];
        setValue(
          "projects",
          [
            ...current,
            {
              ...EMPTY_PROJECT,
              name: finalValue,
              technologies: suggestion.detail.split(",")[0]?.trim() ?? "",
              description: suggestion.detail,
            },
          ],
          { shouldDirty: true },
        );
        break;
      }
      case "improve-summary": {
        prevValue = getValues("summary");
        setValue("summary", finalValue, { shouldDirty: true });
        break;
      }
      case "add-keyword": {
        const summary = getValues("summary");
        prevValue = summary;
        setValue("summary", summary ? `${summary} ${finalValue}` : finalValue, { shouldDirty: true });
        break;
      }
      case "add-section":
        toast.info(`Add section: ${finalValue} — ${suggestion.detail || suggestion.reason}`);
        return;
    }
    setEditingIndex(null);
    setRejected((prev) => {
      const next = new Set(prev);
      next.delete(index);
      return next;
    });
    setApplied((prev) => new Map(prev).set(index, { prevValue }));
    onApplied({ ...suggestion, value: finalValue });
    toast.success(`Accepted: ${finalValue}`);
  };

  const undo = (index: number) => {
    const suggestion = suggestions?.[index];
    const snapshot = applied.get(index);
    if (!suggestion || !snapshot) return;

    if (suggestion.type === "add-skill") {
      setValue("skillsText", String(snapshot.prevValue ?? ""), { shouldDirty: true });
    } else if (suggestion.type === "add-project") {
      setValue("projects", (snapshot.prevValue as EditFormValues["projects"]) ?? [], { shouldDirty: true });
    } else if (suggestion.type === "improve-summary" || suggestion.type === "add-keyword") {
      setValue("summary", String(snapshot.prevValue ?? ""), { shouldDirty: true });
    }
    setApplied((prev) => {
      const next = new Map(prev);
      next.delete(index);
      return next;
    });
    toast.info(`Reverted: ${editedValues[index] ?? suggestion.value}`);
  };

  const loadJds = () => {
    if (jds.length === 0) void fetchJds();
  };

  return (
    <Card className={open ? "border-primary/40" : ""}>
      <CardHeader
        className="cursor-pointer select-none flex-row items-center justify-between gap-2 space-y-0"
        onClick={() => setOpen((value) => !value)}
      >
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            AI Suggest
          </CardTitle>
          <CardDescription>Suggestions from job description to boost your ATS score</CardDescription>
        </div>
        <Button type="button" variant="ghost" size="sm" aria-label={open ? "Collapse AI Suggest" : "Expand AI Suggest"}>
          {open ? "Close" : "Open"}
        </Button>
      </CardHeader>

      {open ? (
        <CardContent className="flex flex-col gap-4">
          <div className="flex gap-1 rounded-lg bg-muted p-1">
            <button
              type="button"
              onClick={() => setMode("jd")}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${mode === "jd" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Saved JD
            </button>
            <button
              type="button"
              onClick={() => setMode("paste")}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${mode === "paste" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Paste JD
            </button>
          </div>

          {mode === "jd" ? (
            <select
              value={jdId}
              onChange={(event) => setJdId(event.target.value)}
              onClick={loadJds}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select a job description…</option>
              {jds.map((jd) => (
                <option key={jd._id} value={jd._id}>
                  {jd.title || jd.text.slice(0, 60)}
                </option>
              ))}
            </select>
          ) : (
            <Textarea
              rows={4}
              placeholder="Paste job description text here…"
              value={jdText}
              onChange={(event) => setJdText(event.target.value)}
            />
          )}

          <Button type="button" onClick={run} disabled={busy || !canRun}>
            {busy ? <Ring className="mr-2 h-4 w-4" aria-hidden /> : null}
            {busy ? <TextDots>Thinking</TextDots> : "Get suggestions"}
          </Button>

          {busy ? (
            <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs text-primary">
              <Ring className="h-4 w-4 shrink-0" aria-hidden />
              <TextDots>AI is thinking and analyzing your resume against the job description</TextDots>
            </div>
          ) : null}

          {suggestions ? (
            <ul className="flex flex-col gap-2">
              {suggestions.map((suggestion, index) => {
                const done = applied.has(index);
                const isRejected = rejected.has(index);
                const isEditing = editingIndex === index;
                const displayVal = editedValues[index] ?? suggestion.value;

                return (
                  <li
                    key={`${suggestion.type}-${suggestion.value}-${index}`}
                    className={`rounded-lg border p-3 ${
                      done
                        ? "border-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20"
                        : isRejected
                          ? "opacity-60 bg-muted/30 border-border"
                          : "border-border bg-background"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                        {TYPE_LABELS[suggestion.type]}
                      </span>
                      <span className="text-xs text-muted-foreground">{suggestion.reason}</span>
                    </div>

                    {suggestion.type === "improve-summary" && getValues("summary") ? (
                      <div className="mt-2 rounded border bg-muted/30 p-2 text-xs text-muted-foreground">
                        <span className="font-semibold uppercase text-[10px]">Before: </span>
                        {getValues("summary")}
                      </div>
                    ) : null}

                    {isEditing ? (
                      <Textarea
                        rows={3}
                        value={displayVal}
                        onChange={(e) => setEditedValues((prev) => ({ ...prev, [index]: e.target.value }))}
                        className="mt-2 text-xs"
                        aria-label={`Edit ${TYPE_LABELS[suggestion.type]} suggestion`}
                      />
                    ) : (
                      <p className={`mt-1.5 text-sm font-medium ${isRejected ? "line-through text-muted-foreground" : ""}`}>
                        {displayVal}
                      </p>
                    )}

                    {suggestion.detail ? (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{suggestion.detail}</p>
                    ) : null}

                    {(suggestion.type === "add-skill" || suggestion.type === "add-project") && !done && !isRejected ? (
                      <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">
                        Confirm you genuinely possess or have built this before adding.
                      </p>
                    ) : null}

                    {suggestion.type === "add-section" ? (
                      <p className="mt-2 text-xs text-muted-foreground">Please add this section manually from the form below.</p>
                    ) : done ? (
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                          Accepted &amp; applied
                        </p>
                        <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => undo(index)}>
                          <RotateCcw className="mr-1 h-3 w-3" aria-hidden />
                          Undo
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Button type="button" variant="outline" size="sm" onClick={() => apply(index)}>
                          Accept &amp; Add
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingIndex(isEditing ? null : index)}
                        >
                          <Edit3 className="mr-1 h-3.5 w-3.5" aria-hidden />
                          {isEditing ? "Done" : "Edit"}
                        </Button>
                        {!isRejected ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => {
                              setEditingIndex(null);
                              setRejected((prev) => new Set(prev).add(index));
                            }}
                          >
                            <X className="mr-1 h-3.5 w-3.5" aria-hidden />
                            Reject
                          </Button>
                        ) : null}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </CardContent>
      ) : null}
    </Card>
  );
}
