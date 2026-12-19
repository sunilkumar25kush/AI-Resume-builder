import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  Ban,
  Bot,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Layers,
  RotateCcw,
  Search,
} from "lucide-react";

import { adminApi, type AdminContentFailureEvent, type AdminResumeListItem, type PaginationMeta } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminFailuresList } from "@/components/admin/AdminFailuresList";
import { AdminModerationDialog, type ModerateContentTarget } from "@/components/admin/AdminModerationModal";
import { AdminPageHeader, AdminStatCard } from "@/components/admin/AdminStatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasAdminPermission } from "@/constants/roles";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";

function formatDate(value?: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatBytes(bytes: number): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AdminResumesPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canModerate = hasAdminPermission(currentUser?.role, "resumes:moderate");

  const [items, setItems] = useState<AdminResumeListItem[]>([]);
  const [recentFailures, setRecentFailures] = useState<AdminContentFailureEvent[]>([]);
  const [templateOptions, setTemplateOptions] = useState<string[]>([]);
  const [summary, setSummary] = useState({
    totalResumes: 0,
    successfulResumes: 0,
    failedResumes: 0,
    removedResumes: 0,
    totalVersions: 0,
    totalAiOptimizations: 0,
    totalPdfExports: 0,
    failedGenerationsCount: 0,
  });
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });

  const [search, setSearch] = useState("");
  const [templateFilter, setTemplateFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modTarget, setModTarget] = useState<ModerateContentTarget | null>(null);

  const loadResumes = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminApi.listResumes({
          search: search.trim() || undefined,
          template: templateFilter !== "all" ? templateFilter : undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          page,
          limit: 20,
        });
        setItems(res.items);
        setPagination(res.pagination);
        setRecentFailures(res.recentFailures);
        setTemplateOptions(res.summary.templateOptions);
        setSummary(res.summary);
      } catch (err) {
        const msg = getApiErrorMessage(err);
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [search, templateFilter, statusFilter, fromDate, toDate],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void loadResumes(1);
    }, 240);
    return () => clearTimeout(t);
  }, [loadResumes]);

  const resetFilters = () => {
    setSearch("");
    setTemplateFilter("all");
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
  };

  return (
    <div className="space-y-6 pb-8">
      <AdminPageHeader
        title="Resume Management"
        description="Inspect privacy-safe resume metadata, version history, AI tailoring volume, PDF exports, and generation failures."
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <AdminStatCard label="Total Resumes" value={summary.totalResumes} icon={FileText} tone="blue" />
        <AdminStatCard label="Healthy / Parsed" value={summary.successfulResumes} icon={CheckCircle2} tone="emerald" />
        <AdminStatCard label="Version Snapshots" value={summary.totalVersions} icon={Layers} tone="default" />
        <AdminStatCard label="AI Tailoring Runs" value={summary.totalAiOptimizations} icon={Bot} tone="violet" />
        <AdminStatCard
          label="PDF Exports / Failures"
          displayText={`${summary.totalPdfExports} / ${summary.failedGenerationsCount}`}
          sublabel={`${summary.removedResumes} moderated`}
          icon={summary.failedGenerationsCount > 0 ? AlertTriangle : Download}
          tone="amber"
        />
      </div>

      <Tabs defaultValue="directory" className="space-y-4">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="directory">Resumes ({pagination.total})</TabsTrigger>
          <TabsTrigger value="failures">
            Failures Monitor ({summary.failedGenerationsCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="directory" className="mt-0">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">Generated & Uploaded Resumes ({pagination.total})</CardTitle>
                  <CardDescription>
                    Privacy-protected metadata only. Search by user, title, ID, or date (YYYY-MM-DD).
                  </CardDescription>
                </div>
                {(search || templateFilter !== "all" || statusFilter !== "all" || fromDate || toDate) && (
                  <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                    Clear Filters
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
                <div className="relative lg:col-span-2">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
                  <Input
                    placeholder="Search user, title, ID, or YYYY-MM-DD…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 h-9 text-xs"
                  />
                </div>

                <select
                  aria-label="Filter by template"
                  value={templateFilter}
                  onChange={(e) => setTemplateFilter(e.target.value)}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="all">All templates</option>
                  {templateOptions.map((tpl) => (
                    <option key={tpl} value={tpl}>
                      {tpl}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="all">All statuses</option>
                  <option value="parsed">Successful (Parsed)</option>
                  <option value="error">Generation / Parse Error</option>
                  <option value="removed">Moderated (Removed)</option>
                </select>

                <Input
                  type="date"
                  aria-label="From date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-9 text-xs px-2"
                  title="Created from"
                />
                <Input
                  type="date"
                  aria-label="To date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-9 text-xs px-2"
                  title="Created to"
                />
              </div>
            </CardHeader>

            <CardContent>
              {error && (
                <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </div>
              )}

              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                </div>
              ) : items.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No matching resumes"
                  description="No resume records match your search or template/date filters."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border/75">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground border-b border-border/75">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">Resume</th>
                        <th className="py-2.5 px-3 font-medium">Owner</th>
                        <th className="py-2.5 px-3 font-medium">Template</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-3 font-medium text-right">Versions</th>
                        <th className="py-2.5 px-3 font-medium text-right">AI Activity</th>
                        <th className="py-2.5 px-3 font-medium text-right">PDF Exports</th>
                        <th className="py-2.5 px-3 font-medium">Created</th>
                        <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {items.map((r) => (
                        <tr key={r.id} className="hover:bg-muted/25 transition-colors">
                          <td className="py-2.5 px-3">
                            <div className="min-w-[170px] space-y-0.5">
                              <Link
                                to={`/admin/resumes/${r.id}`}
                                className="font-medium text-foreground hover:text-primary transition-colors block truncate max-w-[200px]"
                              >
                                {r.title}
                              </Link>
                              <span className="text-[11px] text-muted-foreground block truncate max-w-[200px]">
                                {r.fileName} · {formatBytes(r.fileSize)}
                              </span>
                            </div>
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {r.owner ? (
                              <Link
                                to={`/admin/users/${r.owner.id}`}
                                className="text-primary hover:underline truncate block max-w-[160px]"
                              >
                                {r.owner.email}
                              </Link>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <Badge variant="secondary" className="text-[10px] font-mono">
                              {r.template}
                            </Badge>
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {r.moderation.isRemoved ? (
                              <Badge variant="destructive" className="text-[10px]" title={r.moderation.reason}>
                                Removed
                              </Badge>
                            ) : r.status === "error" ? (
                              <Badge variant="destructive" className="text-[10px]" title={r.parseError}>
                                Failed
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[10px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                              >
                                Parsed
                              </Badge>
                            )}
                          </td>

                          <td className="py-2.5 px-3 text-right tabular-nums">{r.versionsCount}</td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            {r.aiGenerationsCount + r.optimizationsCount + r.aiChangesCount}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">{r.pdfExportsCount}</td>
                          <td className="py-2.5 px-3 whitespace-nowrap tabular-nums text-muted-foreground">
                            {formatDate(r.createdAt)}
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <Button asChild variant="ghost" size="icon" className="h-7 w-7" title="Inspect resume metadata">
                                <Link to={`/admin/resumes/${r.id}`} aria-label={`Inspect resume ${r.title}`}>
                                  <Eye className="h-3.5 w-3.5" aria-hidden />
                                </Link>
                              </Button>

                              {canModerate &&
                                (r.moderation.isRemoved ? (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-emerald-600 hover:text-emerald-700"
                                    title="Restore removed resume"
                                    aria-label={`Restore ${r.title}`}
                                    onClick={() =>
                                      setModTarget({
                                        kind: "resume",
                                        mode: "restore",
                                        id: r.id,
                                        title: r.title,
                                        ownerEmail: r.owner?.email,
                                      })
                                    }
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-destructive hover:text-destructive"
                                    title="Remove inappropriate content"
                                    aria-label={`Remove ${r.title}`}
                                    onClick={() =>
                                      setModTarget({
                                        kind: "resume",
                                        mode: "remove",
                                        id: r.id,
                                        title: r.title,
                                        ownerEmail: r.owner?.email,
                                      })
                                    }
                                  >
                                    <Ban className="h-3.5 w-3.5" aria-hidden />
                                  </Button>
                                ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {pagination.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total} resumes)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pagination.page <= 1}
                      onClick={() => void loadResumes(pagination.page - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => void loadResumes(pagination.page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="failures" className="mt-0">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Resume Generation & Export Failure Monitor</CardTitle>
              <CardDescription>
                Failed or blocked parsing, AI tailoring, resume generation, and PDF export attempts across the platform.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AdminFailuresList
                failures={recentFailures}
                resourceBasePath="/admin/resumes"
                emptyTitle="No resume generation or export failures"
                emptyDescription="Recent parsing, AI tailoring, and PDF export tasks completed without errors."
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AdminModerationDialog
        target={modTarget}
        onOpenChange={(open) => !open && setModTarget(null)}
        onCompleted={() => void loadResumes(pagination.page)}
      />
    </div>
  );
}
