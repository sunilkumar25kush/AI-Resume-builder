import { useCallback, useEffect, useState } from "react";
import { Search, ShieldAlert } from "lucide-react";

import { adminApi, type AdminAuditLogRecord, type PaginationMeta } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminPageHeader } from "@/components/admin/AdminStatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/lib/toast";

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AdminAuditLogRecord[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [actionFilter, setActionFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const res = await adminApi.listAuditLogs({
        action: actionFilter,
        search: search || undefined,
        page,
      });
      setLogs(res.logs);
      setActions(res.actions);
      setPagination(res.pagination);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [actionFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadLogs(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Security & Audit Logs"
        description="Immutable log of admin logins, logouts, failed password attempts, account lockouts, role assignments, suspensions, and content updates."
      />

      <Card className="border-border/75 shadow-2xs">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldAlert className="h-4 w-4 text-primary" aria-hidden />
                Recorded Events ({pagination.total})
              </CardTitle>
              <CardDescription>Server-generated events with IP and actor snapshots.</CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
                <Input
                  placeholder="Search email or summary…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 h-9"
                />
              </div>

              <select
                aria-label="Filter by audit action"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="h-9 rounded-md border bg-background px-2.5 text-xs"
              >
                <option value="all">All actions</option>
                {actions.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No matching audit logs"
              description="Adjust your action filter or search query to inspect recorded events."
            />
          ) : (
            <ul className="divide-y">
              {logs.map((log) => (
                <li key={log._id} className="py-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant={
                          log.action.includes("failed") || log.action.includes("locked") || log.action.includes("denied") || log.action.includes("suspended")
                            ? "destructive"
                            : "outline"
                        }
                        className="font-mono text-[11px]"
                      >
                        {log.action}
                      </Badge>
                      <span className="font-medium text-foreground">{log.summary}</span>
                    </div>
                    <p className="text-muted-foreground">
                      Actor: {log.actorEmail || "—"} ({log.actorRole}) · Target: {log.targetType}
                      {log.targetId ? `:${log.targetId}` : ""} {log.ip ? `· IP ${log.ip}` : ""}
                    </p>
                  </div>
                  <span className="text-muted-foreground shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => void loadLogs(pagination.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => void loadLogs(pagination.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
