import { useCallback, useEffect, useState } from "react";
import { LifeBuoy } from "lucide-react";

import { adminApi, type AdminSupportTicket } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminPageHeader } from "@/components/admin/AdminStatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/lib/toast";

const TICKET_STATUSES: AdminSupportTicket["status"][] = [
  "new",
  "in_progress",
  "reviewed",
  "resolved",
  "archived",
];

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<AdminSupportTicket[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listSupport({ status: statusFilter });
      setTickets(res.messages);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const handleStatusUpdate = async (id: string, status: AdminSupportTicket["status"]) => {
    setUpdatingId(id);
    try {
      await adminApi.updateSupport(id, { status });
      toast.success(`Ticket marked as ${status}`);
      await loadTickets();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Support & Feedback"
        description="Review and triage user inquiries submitted through the public Contact & Support page."
      />

      <Card className="border-border/75 shadow-2xs">
        <CardHeader className="pb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <LifeBuoy className="h-4 w-4 text-primary" aria-hidden />
              Contact Inquiries ({tickets.length})
            </CardTitle>
            <CardDescription>All status changes are logged in the admin audit trail.</CardDescription>
          </div>

          <select
            aria-label="Filter tickets by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border bg-background px-2.5 text-xs"
          >
            <option value="all">All statuses</option>
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </CardHeader>

        <CardContent>
          {loading ? (
            <Skeleton className="h-28 w-full rounded-xl" />
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={LifeBuoy}
              title="No support inquiries"
              description="Submitted contact messages from users will appear here for review."
            />
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t._id} className="rounded-xl border p-4 space-y-2">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm">{t.subject}</span>
                        <Badge variant="outline" className="text-[11px]">{t.topic}</Badge>
                        <Badge variant={t.status === "new" ? "default" : "secondary"} className="text-[11px]">
                          {t.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        From {t.name} ({t.email}) · {new Date(t.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <select
                      aria-label={`Change status for ${t.subject}`}
                      disabled={updatingId === t._id}
                      value={t.status}
                      onChange={(e) => void handleStatusUpdate(t._id, e.target.value as AdminSupportTicket["status"])}
                      className="h-8 rounded-md border bg-background px-2 text-xs self-start sm:self-auto"
                    >
                      {TICKET_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap">{t.message}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
