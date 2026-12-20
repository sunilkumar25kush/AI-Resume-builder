import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  Activity,
  ArrowLeft,
  Ban,
  Bot,
  Eye,
  FileText,
  History,
  RotateCcw,
  ShieldAlert,
  User as UserIcon,
} from "lucide-react";

import { adminApi, type AdminResumeDetailsResponse } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminModerationDialog, type ModerateContentTarget } from "@/components/admin/AdminModerationModal";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ResumePreview } from "@/components/resumes/ResumePreview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasAdminPermission, ROLE_LABELS } from "@/constants/roles";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";

function fmtDateTime(value?: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

function formatBytes(bytes: number): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AdminResumeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const currentUser = useAuthStore((s) => s.user);
  const canModerate = hasAdminPermission(currentUser?.role, "resumes:moderate");

  const [details, setDetails] = useState<AdminResumeDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modTarget, setModTarget] = useState<ModerateContentTarget | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getResumeDetails(id);
      setDetails(data);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/resumes">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Back to Resumes
          </Link>
        </Button>
        <EmptyState
          icon={FileText}
          title="Unable to load resume metadata"
          description={error || "The requested resume record could not be found."}
        />
      </div>
    );
  }

  const { metadata, owner, generationHistory, aiTailoringActivity, usageActivity, previewDocument } = details;
  const pdfExportCount = usageActivity.filter((u) => u.operation === "pdf_export" && u.status !== "failed").length;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/resumes">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Back to Resumes
          </Link>
        </Button>
        <span className="font-mono text-[11px] text-muted-foreground">ID: {metadata.id}</span>
      </div>

      {/* Header & Moderation Action Bar */}
      <Card className="border-border/75 shadow-2xs">
        <CardContent className="p-5 sm:p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight truncate">{metadata.title}</h1>
              <Badge variant="secondary" className="text-[11px] font-mono">
                {metadata.template}
              </Badge>
              {metadata.moderation.isRemoved ? (
                <Badge variant="destructive" className="text-[11px]">
                  Removed (Moderated)
                </Badge>
              ) : metadata.status === "error" ? (
                <Badge variant="destructive" className="text-[11px]">
                  Parse / Generation Error
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="text-[11px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                >
                  Parsed
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground truncate">
              File: {metadata.fileName} · Size: {formatBytes(metadata.fileSize)} · Created {fmtDateTime(metadata.createdAt)}
            </p>
            {metadata.moderation.isRemoved && metadata.moderation.reason && (
              <p className="text-xs text-destructive flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Removal reason: {metadata.moderation.reason}
              </p>
            )}
            {metadata.parseError && (
              <p className="text-xs text-destructive">Parse failure detail: {metadata.parseError}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {owner && (
              <Button asChild variant="outline" size="sm">
                <Link to={`/admin/users/${owner.id}`}>
                  <UserIcon className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  View Owner
                </Link>
              </Button>
            )}
            {canModerate &&
              (metadata.moderation.isRemoved ? (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() =>
                    setModTarget({
                      kind: "resume",
                      mode: "restore",
                      id: metadata.id,
                      title: metadata.title,
                      ownerEmail: owner?.email,
                    })
                  }
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Restore Record
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() =>
                    setModTarget({
                      kind: "resume",
                      mode: "remove",
                      id: metadata.id,
                      title: metadata.title,
                      ownerEmail: owner?.email,
                    })
                  }
                >
                  <Ban className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Remove Content
                </Button>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard label="Version Snapshots" value={generationHistory.length} icon={History} tone="blue" />
        <AdminStatCard
          label="AI Optimizations"
          value={aiTailoringActivity.optimizations.length}
          sublabel={`${metadata.aiChangesCount} applied edits`}
          icon={Bot}
          tone="violet"
        />
        <AdminStatCard label="PDF Exports Logged" value={pdfExportCount} icon={FileText} tone="emerald" />
        <AdminStatCard
          label="Visible Sections"
          value={Math.max(0, metadata.sectionCount - metadata.hiddenSectionsCount)}
          sublabel={`${metadata.hiddenSectionsCount} hidden`}
          icon={Activity}
          tone="default"
        />
      </div>

      {/* Live Visual Preview + Metadata & Activity Tabs */}
      <Tabs defaultValue="preview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 h-auto">
          <TabsTrigger value="preview" className="gap-1.5">
            <Eye className="h-3.5 w-3.5" aria-hidden />
            Full Resume Preview
          </TabsTrigger>
          <TabsTrigger value="metadata">Metadata &amp; Owner</TabsTrigger>
          <TabsTrigger value="versions">Version History ({generationHistory.length})</TabsTrigger>
          <TabsTrigger value="ai">AI Tailoring ({aiTailoringActivity.optimizations.length})</TabsTrigger>
          <TabsTrigger value="exports">Exports &amp; Events ({usageActivity.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="preview">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Live Rendered Resume Preview</CardTitle>
                <CardDescription className="text-xs">
                  Exact visual layout using template <span className="font-mono">{metadata.template}</span> and saved user styling.
                </CardDescription>
              </div>
              <Badge variant="outline" className="w-fit text-[11px] font-mono">
                {metadata.template}
              </Badge>
            </CardHeader>
            <CardContent className="bg-muted/30 p-4 sm:p-6 overflow-x-auto flex justify-center rounded-b-xl">
              {previewDocument?.parsedData ? (
                <div className="w-full max-w-[820px] shadow-md rounded-lg overflow-hidden bg-white">
                  <ResumePreview
                    data={previewDocument.parsedData}
                    template={previewDocument.template}
                    customization={previewDocument.customization}
                  />
                </div>
              ) : (
                <EmptyState
                  icon={FileText}
                  title="No parsed resume content available"
                  description="This resume record has no structured content to render."
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metadata" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Resume Record Metadata</CardTitle>
              <CardDescription>Technical properties only — private candidate resume text is redacted.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-4 border-b border-border/50 pb-2">
                <span className="text-muted-foreground">MIME Type</span>
                <span className="font-mono">{metadata.fileType || "—"}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Template</span>
                <span className="font-mono">{metadata.template}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Custom Styling</span>
                <span>{metadata.hasCustomStyling ? "Enabled" : "Default"}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Created At</span>
                <span>{fmtDateTime(metadata.createdAt)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Last Modified</span>
                <span>{fmtDateTime(metadata.updatedAt)}</span>
              </div>
              {metadata.parseWarnings.length > 0 && (
                <div className="pt-2 border-t border-border/60">
                  <span className="text-muted-foreground block mb-1">Parser Warnings</span>
                  <ul className="list-disc pl-4 space-y-0.5 text-amber-600 dark:text-amber-400">
                    {metadata.parseWarnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Associated User & Moderation</CardTitle>
              <CardDescription>Owner link and recovery audit trail.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {owner ? (
                <div className="space-y-2 border-b border-border/60 pb-3">
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Owner Name</span>
                    <Link to={`/admin/users/${owner.id}`} className="font-medium text-primary hover:underline">
                      {owner.name}
                    </Link>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Owner Email</span>
                    <span>{owner.email}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Role / Plan</span>
                    <span>
                      {owner.role ? ROLE_LABELS[owner.role] : "User"} · {owner.planTier || "free"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Owner account no longer exists.</p>
              )}

              <div className="space-y-2">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Moderation State</span>
                  <span>{metadata.moderation.isRemoved ? "Removed" : "Active"}</span>
                </div>
                {metadata.moderation.removedAt && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Removed At</span>
                    <span>{fmtDateTime(metadata.moderation.removedAt)}</span>
                  </div>
                )}
                {metadata.moderation.restoredAt && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Last Restored</span>
                    <span>{fmtDateTime(metadata.moderation.restoredAt)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="versions">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Generation & Version History</CardTitle>
              <CardDescription>Snapshot timeline (document contents excluded for privacy).</CardDescription>
            </CardHeader>
            <CardContent>
              {generationHistory.length === 0 ? (
                <EmptyState icon={History} title="No version snapshots" description="No snapshots were captured for this resume." />
              ) : (
                <ul className="divide-y divide-border/70">
                  {generationHistory.map((v) => (
                    <li key={v.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">v{v.version}</span>
                          <Badge variant="outline" className="text-[10px]">
                            {v.source}
                          </Badge>
                          <span className="font-mono text-[11px] text-muted-foreground">{v.template}</span>
                        </div>
                        {v.note && <p className="text-muted-foreground truncate">{v.note}</p>}
                      </div>
                      <span className="text-muted-foreground shrink-0">{fmtDateTime(v.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">AI Tailoring & ATS Scans</CardTitle>
              <CardDescription>Score outcomes and targeted job roles linked to this resume.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {aiTailoringActivity.optimizations.length === 0 ? (
                <EmptyState icon={Bot} title="No AI tailoring sessions" description="No job-targeted optimizations recorded for this resume." />
              ) : (
                <ul className="divide-y divide-border/70">
                  {aiTailoringActivity.optimizations.map((opt) => (
                    <li key={opt.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium truncate">
                          {opt.jdTitle}
                          {opt.jdCompany ? ` · ${opt.jdCompany}` : ""}
                        </p>
                        <p className="text-muted-foreground">
                          ATS Score: {opt.atsScore ?? "—"} · Match: {opt.matchPercent ?? "—"}%
                        </p>
                      </div>
                      <span className="text-muted-foreground shrink-0">{fmtDateTime(opt.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="exports">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">PDF Exports & Lifecycle Telemetry</CardTitle>
            </CardHeader>
            <CardContent>
              {usageActivity.length === 0 ? (
                <EmptyState icon={Activity} title="No export or generation events" description="No lifecycle events logged against this record." />
              ) : (
                <ul className="divide-y divide-border/70">
                  {usageActivity.map((u) => (
                    <li key={u.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{u.operation}</span>
                          <Badge variant={u.status === "failed" ? "destructive" : "outline"} className="text-[10px]">
                            {u.status}
                          </Badge>
                        </div>
                        {u.description && <p className="text-muted-foreground truncate">{u.description}</p>}
                      </div>
                      <span className="text-muted-foreground shrink-0">{fmtDateTime(u.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AdminModerationDialog
        target={modTarget}
        onOpenChange={(open) => !open && setModTarget(null)}
        onCompleted={() => void loadDetails()}
      />
    </div>
  );
}
