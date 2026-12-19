import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  Ban,
  Download,
  ExternalLink,
  Eye,
  Globe,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";

import { adminApi, type AdminContentFailureEvent, type AdminPortfolioListItem, type PaginationMeta } from "@/api/admin";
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

export default function AdminPortfoliosPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canModerate = hasAdminPermission(currentUser?.role, "portfolios:moderate");

  const [items, setItems] = useState<AdminPortfolioListItem[]>([]);
  const [recentFailures, setRecentFailures] = useState<AdminContentFailureEvent[]>([]);
  const [templateOptions, setTemplateOptions] = useState<string[]>([]);
  const [summary, setSummary] = useState({
    totalPortfolios: 0,
    publishedCount: 0,
    draftCount: 0,
    archivedCount: 0,
    removedCount: 0,
    totalGenerations: 0,
    totalExports: 0,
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

  const loadPortfolios = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminApi.listPortfolios({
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
      void loadPortfolios(1);
    }, 240);
    return () => clearTimeout(t);
  }, [loadPortfolios]);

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
        title="Portfolio Management"
        description="Inspect generated portfolio metadata, template adoption, publication status, export activity, and moderation controls."
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <AdminStatCard label="Total Portfolios" value={summary.totalPortfolios} icon={Globe} tone="blue" />
        <AdminStatCard
          label="Published"
          value={summary.publishedCount}
          sublabel={`${summary.draftCount} drafts`}
          icon={Sparkles}
          tone="emerald"
        />
        <AdminStatCard label="AI Generations" value={summary.totalGenerations} icon={Sparkles} tone="violet" />
        <AdminStatCard label="Portfolio Exports" value={summary.totalExports} icon={Download} tone="amber" />
        <AdminStatCard
          label="Failures / Removed"
          displayText={`${summary.failedGenerationsCount} / ${summary.removedCount}`}
          icon={AlertTriangle}
          tone={summary.failedGenerationsCount > 0 ? "amber" : "default"}
        />
      </div>

      <Tabs defaultValue="directory" className="space-y-4">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="directory">Portfolios ({pagination.total})</TabsTrigger>
          <TabsTrigger value="failures">
            Failures Monitor ({summary.failedGenerationsCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="directory" className="mt-0">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">Generated Portfolios ({pagination.total})</CardTitle>
                  <CardDescription>
                    Privacy-safe portfolio metadata. Search by user, title, slug, or record ID.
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
                    placeholder="Search user, title, slug, or ID…"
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
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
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
                  icon={Globe}
                  title="No matching portfolios"
                  description="No portfolio records match your search or template/date filters."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border/75">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground border-b border-border/75">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">Portfolio</th>
                        <th className="py-2.5 px-3 font-medium">Owner</th>
                        <th className="py-2.5 px-3 font-medium">Template</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-3 font-medium text-right">Projects</th>
                        <th className="py-2.5 px-3 font-medium text-right">Generations</th>
                        <th className="py-2.5 px-3 font-medium text-right">Exports</th>
                        <th className="py-2.5 px-3 font-medium">Created</th>
                        <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {items.map((p) => (
                        <tr key={p.id} className="hover:bg-muted/25 transition-colors">
                          <td className="py-2.5 px-3">
                            <div className="min-w-[170px] space-y-0.5">
                              <Link
                                to={`/admin/portfolios/${p.id}`}
                                className="font-medium text-foreground hover:text-primary transition-colors block truncate max-w-[200px]"
                              >
                                {p.title}
                              </Link>
                              <span className="text-[11px] text-muted-foreground font-mono block truncate max-w-[200px]">
                                /p/{p.slug}
                              </span>
                            </div>
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {p.owner ? (
                              <Link
                                to={`/admin/users/${p.owner.id}`}
                                className="text-primary hover:underline truncate block max-w-[160px]"
                              >
                                {p.owner.email}
                              </Link>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <Badge variant="secondary" className="text-[10px] font-mono">
                              {p.template}
                            </Badge>
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {p.moderation.isRemoved ? (
                              <Badge variant="destructive" className="text-[10px]" title={p.moderation.reason}>
                                Removed
                              </Badge>
                            ) : p.status === "published" ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                              >
                                Published
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[10px] capitalize">
                                {p.status}
                              </Badge>
                            )}
                          </td>

                          <td className="py-2.5 px-3 text-right tabular-nums">{p.sectionsCount.projects}</td>
                          <td className="py-2.5 px-3 text-right tabular-nums">{p.generationsCount}</td>
                          <td className="py-2.5 px-3 text-right tabular-nums">{p.exportsCount}</td>
                          <td className="py-2.5 px-3 whitespace-nowrap tabular-nums text-muted-foreground">
                            {formatDate(p.createdAt)}
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              {p.status === "published" && p.isPublic && !p.moderation.isRemoved && (
                                <Button asChild variant="ghost" size="icon" className="h-7 w-7" title="Open live public portfolio">
                                  <a href={`/p/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`Open live ${p.title}`}>
                                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                                  </a>
                                </Button>
                              )}

                              <Button asChild variant="ghost" size="icon" className="h-7 w-7" title="Inspect portfolio metadata">
                                <Link to={`/admin/portfolios/${p.id}`} aria-label={`Inspect portfolio ${p.title}`}>
                                  <Eye className="h-3.5 w-3.5" aria-hidden />
                                </Link>
                              </Button>

                              {canModerate &&
                                (p.moderation.isRemoved ? (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-emerald-600 hover:text-emerald-700"
                                    title="Restore removed portfolio"
                                    aria-label={`Restore ${p.title}`}
                                    onClick={() =>
                                      setModTarget({
                                        kind: "portfolio",
                                        mode: "restore",
                                        id: p.id,
                                        title: p.title,
                                        ownerEmail: p.owner?.email,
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
                                    title="Remove inappropriate portfolio"
                                    aria-label={`Remove ${p.title}`}
                                    onClick={() =>
                                      setModTarget({
                                        kind: "portfolio",
                                        mode: "remove",
                                        id: p.id,
                                        title: p.title,
                                        ownerEmail: p.owner?.email,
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
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total} portfolios)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pagination.page <= 1}
                      onClick={() => void loadPortfolios(pagination.page - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => void loadPortfolios(pagination.page + 1)}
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
              <CardTitle className="text-base">Portfolio Generation & Export Failure Monitor</CardTitle>
              <CardDescription>
                Failed or blocked portfolio AI generation and static/React export jobs.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AdminFailuresList
                failures={recentFailures}
                resourceBasePath="/admin/portfolios"
                emptyTitle="No portfolio generation or export failures"
                emptyDescription="All recent portfolio generations and ZIP exports completed cleanly."
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AdminModerationDialog
        target={modTarget}
        onOpenChange={(open) => !open && setModTarget(null)}
        onCompleted={() => void loadPortfolios(pagination.page)}
      />
    </div>
  );
}
