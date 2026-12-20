import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Eye,
  FileJson,
  Lock,
  Search,
  ShieldAlert,
  ShieldX,
  XCircle,
} from "lucide-react";

import { adminApi, type AdminAuditLogRecord, type AuditStatus, type PaginationMeta } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminPageHeader, AdminStatCard } from "@/components/admin/AdminStatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

function statusBadge(status: AuditStatus) {
  switch (status) {
    case "success":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "denied":
      return "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "failure":
      return "border-destructive/40 bg-destructive/15 text-destructive";
  }
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AdminAuditLogRecord[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [targetTypes, setTargetTypes] = useState<string[]>([]);
  const [stats, setStats] = useState({ totalAll: 0, successCount: 0, failureCount: 0, deniedCount: 0 });
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 25, total: 0, totalPages: 1 });

  const [actionFilter, setActionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | AuditStatus>("all");
  const [targetTypeFilter, setTargetTypeFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [inspectLog, setInspectLog] = useState<AdminAuditLogRecord | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listAuditLogs({
        action: actionFilter,
        status: statusFilter,
        targetType: targetTypeFilter,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        search: search || undefined,
        page,
        limit: 25,
      });
      setLogs(res.logs);
      setActions(res.actions);
      setTargetTypes(res.targetTypes || []);
      if (res.stats) setStats(res.stats);
      setPagination(res.pagination);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [actionFilter, statusFilter, targetTypeFilter, fromDate, toDate, search, page]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleExport = async (format: "csv" | "json") => {
    setExporting(true);
    try {
      const blob = await adminApi.exportAuditLogs({
        action: actionFilter,
        status: statusFilter,
        targetType: targetTypeFilter,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        search: search || undefined,
        format,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `resumebuddy-audit-logs-${new Date().toISOString().slice(0, 10)}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${format.toUpperCase()} audit log export`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <AdminPageHeader
        title="Security & Audit Logs"
        description="Server-generated, append-only audit trail covering admin auth, user governance, templates, pricing, AI controls, CMS, and system configuration."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1.5 text-[11px]">
              <Lock className="h-3 w-3 text-emerald-600" aria-hidden />
              Immutable · Append-Only
            </Badge>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={exporting}
              onClick={() => void handleExport("csv")}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={exporting}
              onClick={() => void handleExport("json")}
            >
              <FileJson className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              JSON
            </Button>
          </div>
        }
      />

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Total Recorded Events"
          value={stats.totalAll}
          icon={ShieldAlert}
          tone="default"
          loading={loading && logs.length === 0}
        />
        <AdminStatCard
          label="Succeeded Actions"
          value={stats.successCount}
          icon={CheckCircle2}
          tone="emerald"
          loading={loading && logs.length === 0}
        />
        <AdminStatCard
          label="Denied / Locked"
          value={stats.deniedCount}
          icon={ShieldX}
          tone="amber"
          loading={loading && logs.length === 0}
        />
        <AdminStatCard
          label="Failed Attempts"
          value={stats.failureCount}
          icon={XCircle}
          tone="violet"
          loading={loading && logs.length === 0}
        />
      </div>

      {/* Filters */}
      <Card className="border-border/75 shadow-2xs">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="h-4 w-4 text-primary" aria-hidden />
            Recorded Events ({pagination.total})
          </CardTitle>
          <CardDescription>
            Every record is created server-side; no admin can edit or delete audit entries. Sensitive credentials and tokens are automatically redacted.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
              <Input
                aria-label="Search audit logs by admin ID, name, email, target, or summary"
                placeholder="Search admin ID, name, email, target..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-9 pl-8 text-xs"
              />
            </div>

            <select
              aria-label="Filter by audit action"
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border bg-background px-2 text-xs"
            >
              <option value="all">All Actions</option>
              {actions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by action status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | AuditStatus);
                setPage(1);
              }}
              className="h-9 rounded-md border bg-background px-2 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="success">Success</option>
              <option value="denied">Denied / Locked</option>
              <option value="failure">Failure</option>
            </select>

            <select
              aria-label="Filter by target resource type"
              value={targetTypeFilter}
              onChange={(e) => {
                setTargetTypeFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border bg-background px-2 text-xs"
            >
              <option value="all">All Targets</option>
              {targetTypes.map((tt) => (
                <option key={tt} value={tt}>
                  {tt}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <Input
                type="date"
                aria-label="Audit logs start date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 text-xs"
              />
              <Input
                type="date"
                aria-label="Audit logs end date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No matching audit logs"
              description="Adjust your filters or search query to inspect recorded events."
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-b">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Timestamp</th>
                    <th className="px-3 py-2.5 font-medium">Admin</th>
                    <th className="px-3 py-2.5 font-medium">Action &amp; Summary</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 font-medium">Target Resource</th>
                    <th className="px-3 py-2.5 font-medium">IP</th>
                    <th className="px-3 py-2.5 font-medium text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-muted/20">
                      <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-foreground truncate max-w-[170px]">
                          {log.actorName || log.actorEmail || "System"}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono truncate max-w-[170px]">
                          {log.adminId ? `ID:${log.adminId.slice(-8)}` : "No ID"} · {log.actorRole}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 max-w-md">
                        <Badge
                          variant={
                            log.action.includes("failed") ||
                            log.action.includes("locked") ||
                            log.action.includes("denied") ||
                            log.action.includes("suspended") ||
                            log.action.includes("deleted")
                              ? "destructive"
                              : "outline"
                          }
                          className="font-mono text-[10px] mb-1"
                        >
                          {log.action}
                        </Badge>
                        <p className="text-foreground line-clamp-2">{log.summary}</p>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <Badge variant="outline" className={cn("text-[10px] capitalize", statusBadge(log.status))}>
                          {log.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-[11px]">
                        <span>{log.targetType}</span>
                        {log.targetId ? <span className="text-muted-foreground">:{log.targetId.slice(-12)}</span> : null}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                        {log.ip || "—"}
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setInspectLog(log)}
                          className="h-7 px-2 text-xs"
                        >
                          <Eye className="mr-1 h-3.5 w-3.5" aria-hidden />
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t text-xs">
              <span className="text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
              </span>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-7 px-2.5 text-xs"
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-7 px-2.5 text-xs"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Metadata & Full Audit Event Inspector */}
      <Dialog open={Boolean(inspectLog)} onOpenChange={(open) => !open && setInspectLog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">{inspectLog?.action}</DialogTitle>
            <DialogDescription className="text-xs">
              {inspectLog ? new Date(inspectLog.createdAt).toLocaleString() : ""}
            </DialogDescription>
          </DialogHeader>
          {inspectLog && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/30 p-3">
                <div>
                  <span className="text-muted-foreground block">Admin ID</span>
                  <span className="font-mono">{inspectLog.adminId || "—"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Admin Name &amp; Role</span>
                  <span>
                    {inspectLog.actorName || "—"} ({inspectLog.actorRole})
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Target Resource</span>
                  <span className="font-mono">
                    {inspectLog.targetType}:{inspectLog.targetId || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Status &amp; IP</span>
                  <span className="capitalize">
                    {inspectLog.status} · {inspectLog.ip || "Unknown IP"}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-muted-foreground block mb-1">Summary</span>
                <p className="rounded-lg border p-2.5 text-foreground">{inspectLog.summary}</p>
              </div>

              <div>
                <span className="text-muted-foreground block mb-1">Sanitized Metadata</span>
                <pre className="max-h-56 overflow-auto rounded-lg border bg-muted/40 p-2.5 text-[11px] font-mono">
                  {inspectLog.metadata ? JSON.stringify(inspectLog.metadata, null, 2) : "No metadata attached"}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
