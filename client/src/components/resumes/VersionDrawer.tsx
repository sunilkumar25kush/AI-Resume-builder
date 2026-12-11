import { useEffect, useState } from "react";
import { ArrowLeft, Copy, GitCompareArrows, History, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";

import { getApiErrorMessage } from "@/api/client";
import { versionsApi } from "@/api/versions";
import { ResumePreview } from "@/components/resumes/ResumePreview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getTemplate } from "@/templates/resumeTemplates";
import type { Resume, ResumeVersion, ResumeVersionSource } from "@/types";

interface VersionDrawerProps {
  resume: Resume;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRestored: (updated: Resume) => void;
}

const SOURCE_LABELS: Record<ResumeVersionSource, string> = {
  initial: "Original",
  manual: "Manual Save",
  "ai-optimization": "AI Optimization",
  "ai-assist": "AI Section Assist",
  restore: "Restored",
};

function formatDate(value: string): string {
  return new Date(value).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function VersionRow({
  version,
  onCompare,
  onRestore,
  onDuplicate,
}: {
  version: ResumeVersion;
  onCompare: () => void;
  onRestore: () => void;
  onDuplicate: () => void;
}) {
  const sourceLabel = version.source ? SOURCE_LABELS[version.source] : "Saved";

  return (
    <li className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border p-3">
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <span className="mt-0.5 shrink-0 rounded-md bg-muted px-2 py-1 text-center text-xs font-semibold text-muted-foreground">
          v{version.version}
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-medium">{getTemplate(version.template).name}</p>
            <Badge
              variant={version.source === "ai-optimization" ? "default" : "outline"}
              className="text-[10px] px-1.5 py-0"
            >
              {sourceLabel}
            </Badge>
          </div>
          {version.note ? <p className="truncate text-xs text-foreground/80">{version.note}</p> : null}
          <p className="truncate text-xs text-muted-foreground">{formatDate(version.createdAt)}</p>
        </div>
      </div>
      <div className="flex items-center gap-1 sm:gap-1.5 self-end sm:self-auto shrink-0 flex-wrap">
        <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={onCompare} aria-label={`Compare version ${version.version}`}>
          <GitCompareArrows className="mr-1 h-3.5 w-3.5" aria-hidden />
          <span>Compare</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-xs text-primary" onClick={onRestore} aria-label={`Restore version ${version.version}`}>
          <RotateCcw className="mr-1 h-3.5 w-3.5" aria-hidden />
          <span>Restore</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-xs text-muted-foreground" onClick={onDuplicate} aria-label={`Duplicate version ${version.version}`}>
          <Copy className="mr-1 h-3.5 w-3.5" aria-hidden />
          <span>Duplicate</span>
        </Button>
      </div>
    </li>
  );
}

function RevisionTextDiff({ current, version }: { current: Resume["parsedData"]; version: ResumeVersion }) {
  const oldData = version.parsedData;
  const curSkills = new Set((current.skills || []).map((s) => s.toLowerCase()));
  const oldSkills = new Set((oldData.skills || []).map((s) => s.toLowerCase()));
  const addedSkills = (current.skills || []).filter((s) => !oldSkills.has(s.toLowerCase()));
  const removedSkills = (oldData.skills || []).filter((s) => !curSkills.has(s.toLowerCase()));

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-lg border p-3 space-y-2">
        <p className="font-semibold text-foreground">Summary Changes</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded bg-muted/40 p-2.5">
            <p className="mb-1 text-[10px] font-semibold uppercase text-muted-foreground">v{version.version} (Selected)</p>
            <p className="whitespace-pre-wrap text-muted-foreground">{oldData.summary || "(Empty)"}</p>
          </div>
          <div className="rounded border border-primary/20 bg-primary/[0.03] p-2.5">
            <p className="mb-1 text-[10px] font-semibold uppercase text-primary">Current Saved</p>
            <p className="whitespace-pre-wrap text-foreground">{current.summary || "(Empty)"}</p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border p-3 space-y-2">
        <p className="font-semibold text-foreground">Skills Diff</p>
        {addedSkills.length === 0 && removedSkills.length === 0 ? (
          <p className="text-muted-foreground">No skill changes between v{version.version} and current version.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {addedSkills.map((s) => (
              <Badge key={`add-${s}`} className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                + {s}
              </Badge>
            ))}
            {removedSkills.map((s) => (
              <Badge key={`rem-${s}`} variant="outline" className="text-destructive border-destructive/30">
                - {s}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-lg border p-3 space-y-2">
        <p className="font-semibold text-foreground">Experience &amp; Projects Count</p>
        <p className="text-muted-foreground">
          v{version.version}: {oldData.experience?.length ?? 0} experience, {oldData.projects?.length ?? 0} projects · Current:{" "}
          {current.experience?.length ?? 0} experience, {current.projects?.length ?? 0} projects
        </p>
      </div>
    </div>
  );
}

/** History drawer: version list, text & visual compare, restore original/prior revisions. */
export function VersionDrawer({ resume, open, onOpenChange, onRestored }: VersionDrawerProps) {
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [compare, setCompare] = useState<ResumeVersion | null>(null);
  const [compareMode, setCompareMode] = useState<"diff" | "visual">("diff");
  const [restoreTarget, setRestoreTarget] = useState<ResumeVersion | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setCompare(null);
    versionsApi
      .list(resume._id)
      .then((data) => {
        if (!cancelled) setVersions(data);
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, resume._id]);

  const onRestore = async () => {
    if (!restoreTarget) return;
    setRestoring(true);
    try {
      const updated = await versionsApi.restore(resume._id, restoreTarget._id);
      onRestored(updated);
      toast.success(`Restored v${restoreTarget.version}`);
      setRestoreTarget(null);
      setCompare(null);
      const data = await versionsApi.list(resume._id);
      setVersions(data);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setRestoring(false);
    }
  };

  const onDuplicate = async (version: ResumeVersion) => {
    try {
      await versionsApi.duplicate(resume._id, version._id);
      toast.success(`Duplicated v${version.version} as a new version`);
      const data = await versionsApi.list(resume._id);
      setVersions(data);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const title = resume.fileName.replace(/\.[^.]+$/, "");
  const initialVersion = versions.find((v) => v.source === "initial") ?? versions[versions.length - 1];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full max-w-full sm:max-w-2xl flex-col gap-4 p-4 sm:p-6">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" aria-hidden />
            {compare ? `Comparing v${compare.version}` : "Version & Optimization History"}
          </SheetTitle>
          <SheetDescription>
            {compare
              ? "Compare revisions side-by-side or restore to revert any accepted AI suggestions."
              : "Every manual edit and AI optimization creates a recoverable snapshot."}
          </SheetDescription>
        </SheetHeader>

        {compare ? (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setCompare(null)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden />
                Back to versions
              </Button>
              <div className="flex items-center gap-1 rounded-lg bg-muted p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setCompareMode("diff")}
                  className={`rounded-md px-2.5 py-1 font-medium ${compareMode === "diff" ? "bg-background shadow-xs" : "text-muted-foreground"}`}
                >
                  Text Diff
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode("visual")}
                  className={`rounded-md px-2.5 py-1 font-medium ${compareMode === "visual" ? "bg-background shadow-xs" : "text-muted-foreground"}`}
                >
                  Visual Preview
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-1">
              {compareMode === "diff" ? (
                <RevisionTextDiff current={resume.parsedData} version={compare} />
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Current — saved</p>
                    <div className="overflow-hidden rounded-sm border bg-white shadow-sm">
                      <ResumePreview data={resume.parsedData} template={resume.template} title={title} className="min-h-[480px]" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      v{compare.version} — {formatDate(compare.createdAt)}
                    </p>
                    <div className="overflow-hidden rounded-sm border bg-white shadow-sm">
                      <ResumePreview data={compare.parsedData} template={compare.template} title={title} className="min-h-[480px]" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : loading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : versions.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Trash2 className="h-4 w-4" aria-hidden />
            No versions yet — save the resume once to create the first snapshot.
          </p>
        ) : (
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
            {initialVersion && versions.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                <span className="text-muted-foreground">
                  Want to undo all AI &amp; manual edits back to your original content?
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setRestoreTarget(initialVersion)}
                >
                  <RotateCcw className="mr-1 h-3 w-3" aria-hidden />
                  Restore Original (v{initialVersion.version})
                </Button>
              </div>
            )}

            <ul className="flex flex-col gap-2">
              {versions.map((version) => (
                <VersionRow
                  key={version._id}
                  version={version}
                  onCompare={() => setCompare(version)}
                  onRestore={() => setRestoreTarget(version)}
                  onDuplicate={() => void onDuplicate(version)}
                />
              ))}
            </ul>
          </div>
        )}
      </SheetContent>

      <Dialog open={restoreTarget !== null} onOpenChange={(openNow) => !openNow && setRestoreTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restore v{restoreTarget?.version}?</DialogTitle>
            <DialogDescription>
              This replaces the current resume content with the snapshot from {restoreTarget ? formatDate(restoreTarget.createdAt) : ""}. A restore snapshot is saved so you can always revert back.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRestoreTarget(null)} disabled={restoring}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void onRestore()} disabled={restoring}>
              {restoring ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <RotateCcw className="mr-2 h-4 w-4" aria-hidden />}
              {restoring ? "Restoring…" : "Restore"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}
