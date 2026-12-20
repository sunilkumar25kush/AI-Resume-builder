import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertCircle,
  Bell,
  Bug,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  LifeBuoy,
  Lightbulb,
  Lock,
  MailWarning,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  StickyNote,
  UserCheck,
  UserRound,
} from "lucide-react";

import {
  adminApi,
  type AdminSupportListResponse,
  type AdminSupportTicket,
  type SupportCategory,
  type SupportPriority,
  type SupportStatus,
} from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminPageHeader, AdminStatCard } from "@/components/admin/AdminStatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useNotificationsStore } from "@/stores/notifications";

const STATUS_OPTIONS: Array<{ value: SupportStatus; label: string }> = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "waiting_for_user", label: "Waiting for User" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const PRIORITY_OPTIONS: Array<{ value: SupportPriority; label: string }> = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

const CATEGORY_TABS: Array<{ value: "all" | SupportCategory; label: string; icon: typeof LifeBuoy }> = [
  { value: "all", label: "All Tickets", icon: LifeBuoy },
  { value: "support_request", label: "Support Requests", icon: MessageSquare },
  { value: "bug_report", label: "Bug Reports", icon: Bug },
  { value: "feature_request", label: "Feature Requests", icon: Lightbulb },
  { value: "feedback", label: "User Feedback", icon: CheckCircle2 },
];

function statusBadgeClass(status: SupportStatus): string {
  switch (status) {
    case "open":
      return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "in_progress":
      return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300";
    case "waiting_for_user":
      return "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300";
    case "resolved":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "closed":
      return "border-border bg-muted text-muted-foreground";
  }
}

function priorityBadgeClass(priority: SupportPriority): string {
  switch (priority) {
    case "urgent":
      return "border-destructive/40 bg-destructive/15 text-destructive font-semibold";
    case "high":
      return "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-300";
    case "medium":
      return "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300";
    case "low":
      return "border-border bg-muted/60 text-muted-foreground";
  }
}

function formatStatusLabel(status: SupportStatus): string {
  return STATUS_OPTIONS.find((s) => s.value === status)?.label || status;
}

function formatCategoryLabel(category: SupportCategory): string {
  switch (category) {
    case "feedback":
      return "User Feedback";
    case "bug_report":
      return "Bug Report";
    case "feature_request":
      return "Feature Request";
    case "support_request":
      return "Support Request";
  }
}

export default function AdminSupportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const refreshNotifications = useNotificationsStore((s) => s.fetch);

  const [data, setData] = useState<AdminSupportListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | SupportCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | SupportStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | SupportPriority>("all");
  const [assignedToFilter, setAssignedToFilter] = useState<string>("all");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string | null>(() => searchParams.get("ticketId"));
  const [selectedTicket, setSelectedTicket] = useState<AdminSupportTicket | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [savingUpdate, setSavingUpdate] = useState(false);
  const [resolutionSummary, setResolutionSummary] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyNextStatus, setReplyNextStatus] = useState<SupportStatus>("waiting_for_user");
  const [sendingReply, setSendingReply] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listSupport({
        search: search || undefined,
        category,
        status: statusFilter,
        priority: priorityFilter,
        assignedTo: assignedToFilter,
        page,
        limit: 15,
      });
      setData(res);
      setSelectedId((prev) => {
        if (prev && res.tickets.some((t) => t._id === prev)) return prev;
        return res.tickets[0]?._id ?? prev ?? null;
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [search, category, statusFilter, priorityFilter, assignedToFilter, page]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const loadTicketDetail = useCallback(async (ticketId: string | null) => {
    if (!ticketId) {
      setSelectedTicket(null);
      return;
    }
    setLoadingDetail(true);
    try {
      const ticket = await adminApi.getSupportTicket(ticketId);
      setSelectedTicket(ticket);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    void loadTicketDetail(selectedId);
  }, [selectedId, loadTicketDetail]);

  const handleSelectTicket = (id: string) => {
    setSelectedId(id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("ticketId", id);
      return next;
    });
  };

  const handleTicketFieldUpdate = async (
    payload: {
      status?: SupportStatus;
      priority?: SupportPriority;
      assignedTo?: string | null;
      resolutionSummary?: string;
    },
    successMsg: string,
  ) => {
    if (!selectedTicket) return;
    setSavingUpdate(true);
    try {
      const updated = await adminApi.updateSupport(selectedTicket._id, payload);
      setSelectedTicket(updated);
      setResolutionSummary("");
      toast.success(successMsg);
      await Promise.all([loadList(), refreshNotifications()]);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || noteBody.trim().length < 2) return;
    setAddingNote(true);
    try {
      const updated = await adminApi.addSupportNote(selectedTicket._id, noteBody.trim());
      setSelectedTicket(updated);
      setNoteBody("");
      toast.success("Internal note added and logged in audit trail");
      await loadList();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setAddingNote(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || replyMessage.trim().length < 2) return;
    setSendingReply(true);
    try {
      const updated = await adminApi.replySupportTicket(selectedTicket._id, {
        message: replyMessage.trim(),
        nextStatus: replyNextStatus,
      });
      setSelectedTicket(updated);
      setReplyMessage("");
      toast.success(
        updated.associatedUser
          ? "Reply saved to ticket & sent via in-app notification"
          : "Reply saved to ticket timeline",
      );
      await Promise.all([loadList(), refreshNotifications()]);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSendingReply(false);
    }
  };

  const stats = data?.stats;
  const tickets = data?.tickets ?? [];
  const admins = data?.admins ?? [];
  const pagination = data?.pagination;
  const emailIntegration = data?.emailIntegration;

  return (
    <div className="space-y-6 pb-8">
      <AdminPageHeader
        title="Support & Feedback"
        description="Triage support tickets, bug reports, feature requests, and user feedback with full audit logging."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {stats && stats.unreadSupportNotifications > 0 && (
              <Badge className="gap-1.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                <Bell className="h-3 w-3" aria-hidden />
                {stats.unreadSupportNotifications} new request notification
                {stats.unreadSupportNotifications === 1 ? "" : "s"}
              </Badge>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                void loadList();
                if (selectedId) void loadTicketDetail(selectedId);
                void refreshNotifications();
              }}
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Refresh Queue
            </Button>
          </div>
        }
      />

      {/* Ticket Statistics KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Open Tickets"
          value={stats?.open ?? 0}
          icon={AlertCircle}
          tone="amber"
          sublabel={`${stats?.unassignedActive ?? 0} active unassigned`}
          loading={loading && !data}
        />
        <AdminStatCard
          label="In Progress / Waiting"
          value={(stats?.inProgress ?? 0) + (stats?.waitingForUser ?? 0)}
          icon={Clock}
          tone="blue"
          sublabel={`${stats?.inProgress ?? 0} active · ${stats?.waitingForUser ?? 0} awaiting user`}
          loading={loading && !data}
        />
        <AdminStatCard
          label="High & Urgent Priority"
          value={stats?.urgentOrHigh ?? 0}
          icon={ShieldAlert}
          tone="violet"
          sublabel={`${stats?.priorityCounts?.urgent ?? 0} urgent · ${stats?.priorityCounts?.high ?? 0} high`}
          loading={loading && !data}
        />
        <AdminStatCard
          label="Resolved & Closed"
          value={(stats?.resolved ?? 0) + (stats?.closed ?? 0)}
          icon={CheckCircle2}
          tone="emerald"
          sublabel={`${stats?.total ?? 0} total submissions`}
          loading={loading && !data}
        />
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b pb-3">
        {CATEGORY_TABS.map((tab) => {
          const count =
            tab.value === "all" ? stats?.total ?? 0 : stats?.categoryCounts?.[tab.value] ?? 0;
          const active = category === tab.value;
          const Icon = tab.icon;
          return (
            <Button
              key={tab.value}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              onClick={() => {
                setCategory(tab.value);
                setPage(1);
              }}
              className="h-8 gap-1.5 text-xs"
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                  active ? "bg-background/20 text-background" : "bg-muted text-muted-foreground",
                )}
              >
                {count}
              </span>
            </Button>
          );
        })}
      </div>

      {/* Search & Filter Toolbar */}
      <Card className="border-border/75 shadow-2xs">
        <CardContent className="p-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
            <Input
              aria-label="Search tickets by subject, user, or email"
              placeholder="Search subject, email, name, or ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="h-9 pl-8 text-xs"
            />
          </div>

          <select
            aria-label="Filter tickets by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "all" | SupportStatus);
              setPage(1);
            }}
            className="h-9 rounded-md border bg-background px-2.5 text-xs"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter tickets by priority"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value as "all" | SupportPriority);
              setPage(1);
            }}
            className="h-9 rounded-md border bg-background px-2.5 text-xs"
          >
            <option value="all">All Priorities</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label} Priority
              </option>
            ))}
          </select>

          <select
            aria-label="Filter tickets by assignee"
            value={assignedToFilter}
            onChange={(e) => {
              setAssignedToFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border bg-background px-2.5 text-xs"
          >
            <option value="all">All Assignees</option>
            <option value="unassigned">Unassigned Only</option>
            <option value="me">Assigned to Me</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.role})
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {/* Queue + Ticket Inspector Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Queue */}
        <Card className="lg:col-span-5 border-border/75 shadow-2xs">
          <CardHeader className="pb-2.5">
            <CardTitle className="text-sm font-semibold">
              Ticket Queue ({pagination?.total ?? tickets.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Select a submission to inspect user details, assign, add notes, or reply.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {loading && !data ? (
              <div className="space-y-2.5">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            ) : tickets.length === 0 ? (
              <EmptyState
                icon={LifeBuoy}
                title="No matching submissions"
                description="Try clearing search filters or wait for incoming support and feedback inquiries."
              />
            ) : (
              <>
                <div className="space-y-2">
                  {tickets.map((t) => {
                    const isSelected = selectedId === t._id;
                    return (
                      <button
                        key={t._id}
                        type="button"
                        onClick={() => handleSelectTicket(t._id)}
                        className={cn(
                          "w-full text-left rounded-xl border p-3.5 transition-colors space-y-2",
                          isSelected
                            ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                            : "border-border/80 hover:bg-muted/40",
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[11px] font-mono text-muted-foreground">
                            #{t.referenceId}
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            <Badge variant="outline" className={cn("text-[10px] capitalize", priorityBadgeClass(t.priority))}>
                              {t.priority}
                            </Badge>
                            <Badge variant="outline" className={cn("text-[10px]", statusBadgeClass(t.status))}>
                              {formatStatusLabel(t.status)}
                            </Badge>
                          </div>
                        </div>

                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-foreground line-clamp-1">
                            {t.subject}
                          </p>
                          <p className="text-xs text-muted-foreground line-clamp-2">{t.message}</p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                          <span className="truncate max-w-[60%]">
                            {t.name} ({t.email})
                          </span>
                          <Badge variant="secondary" className="text-[10px] font-normal">
                            {formatCategoryLabel(t.category)}
                          </Badge>
                        </div>

                        {t.assignedTo && (
                          <div className="flex items-center gap-1 text-[11px] text-primary">
                            <UserCheck className="h-3 w-3 shrink-0" aria-hidden />
                            <span className="truncate">Assigned: {t.assignedTo.name}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {pagination && pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2 border-t text-xs">
                    <span className="text-muted-foreground">
                      Page {pagination.page} of {pagination.totalPages}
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
                        Prev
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
              </>
            )}
          </CardContent>
        </Card>

        {/* Right Detail Inspector */}
        <Card className="lg:col-span-7 border-border/75 shadow-2xs">
          {!selectedId ? (
            <CardContent className="p-8">
              <EmptyState
                icon={LifeBuoy}
                title="Select a ticket"
                description="Choose any feedback, bug report, feature request, or support inquiry from the queue to manage status, assignment, internal notes, and replies."
              />
            </CardContent>
          ) : loadingDetail && !selectedTicket ? (
            <CardContent className="p-6 space-y-4">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-36 w-full" />
            </CardContent>
          ) : selectedTicket ? (
            <div className="divide-y divide-border/70">
              {/* Ticket Header & Submitter Info */}
              <CardHeader className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="font-mono text-[11px]">
                        #{selectedTicket.referenceId}
                      </Badge>
                      <Badge variant="secondary" className="text-[11px]">
                        {formatCategoryLabel(selectedTicket.category)}
                      </Badge>
                      <Badge variant="outline" className={cn("text-[11px]", statusBadgeClass(selectedTicket.status))}>
                        {formatStatusLabel(selectedTicket.status)}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn("text-[11px] capitalize", priorityBadgeClass(selectedTicket.priority))}
                      >
                        {selectedTicket.priority} priority
                      </Badge>
                    </div>
                    <CardTitle className="text-lg">{selectedTicket.subject}</CardTitle>
                    <CardDescription className="text-xs">
                      Submitted on {new Date(selectedTicket.createdAt).toLocaleString()} · Topic: {selectedTicket.topic} · Source:{" "}
                      {selectedTicket.source === "app_support" ? "In-App Workspace" : "Public Contact Form"}
                    </CardDescription>
                  </div>
                </div>

                {/* Associated User Panel */}
                <div className="rounded-xl border bg-muted/30 p-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <UserRound className="h-4 w-4" aria-hidden />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-foreground">{selectedTicket.name}</span>
                        <span className="text-xs text-muted-foreground">({selectedTicket.email})</span>
                      </div>
                      {selectedTicket.associatedUser ? (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                          <Badge variant="outline" className="text-[10px] uppercase">
                            {selectedTicket.associatedUser.planTier}
                          </Badge>
                          <span>Role: {selectedTicket.associatedUser.role}</span>
                          <span>
                            Status: {selectedTicket.associatedUser.isActive ? "Active" : "Suspended"}
                          </span>
                          {typeof selectedTicket.associatedUser.resumeCount === "number" && (
                            <span>
                              · {selectedTicket.associatedUser.resumeCount} resumes ·{" "}
                              {selectedTicket.associatedUser.portfolioCount ?? 0} portfolios
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-muted-foreground">
                          Public visitor (no matching registered account for this email)
                        </p>
                      )}
                    </div>
                  </div>
                  {selectedTicket.associatedUser && (
                    <Button asChild size="sm" variant="outline" className="h-7 shrink-0 text-xs">
                      <Link to={`/admin/users/${selectedTicket.associatedUser.id}`}>
                        View User <ExternalLink className="ml-1 h-3 w-3" aria-hidden />
                      </Link>
                    </Button>
                  )}
                </div>
              </CardHeader>

              {/* Original Message */}
              <CardContent className="pt-5 space-y-4">
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Submission Message
                  </h3>
                  <div className="rounded-xl border bg-background p-3.5 text-sm leading-relaxed whitespace-pre-wrap">
                    {selectedTicket.message}
                  </div>
                </div>

                {/* Admin Triage Controls */}
                <div className="rounded-xl border bg-muted/20 p-3.5 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Triage &amp; Assignment Controls
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label htmlFor="ticket-status-select" className="text-xs">
                        Ticket Status
                      </Label>
                      <select
                        id="ticket-status-select"
                        disabled={savingUpdate}
                        value={selectedTicket.status}
                        onChange={(e) =>
                          void handleTicketFieldUpdate(
                            {
                              status: e.target.value as SupportStatus,
                              resolutionSummary: resolutionSummary.trim() || undefined,
                            },
                            `Status updated to ${formatStatusLabel(e.target.value as SupportStatus)}`,
                          )
                        }
                        className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="ticket-priority-select" className="text-xs">
                        Priority Level
                      </Label>
                      <select
                        id="ticket-priority-select"
                        disabled={savingUpdate}
                        value={selectedTicket.priority}
                        onChange={(e) =>
                          void handleTicketFieldUpdate(
                            { priority: e.target.value as SupportPriority },
                            `Priority set to ${e.target.value}`,
                          )
                        }
                        className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                      >
                        {PRIORITY_OPTIONS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="ticket-assignee-select" className="text-xs">
                        Assign to Admin
                      </Label>
                      <select
                        id="ticket-assignee-select"
                        disabled={savingUpdate}
                        value={selectedTicket.assignedTo?._id ?? ""}
                        onChange={(e) =>
                          void handleTicketFieldUpdate(
                            { assignedTo: e.target.value ? e.target.value : null },
                            e.target.value ? "Ticket assigned" : "Ticket unassigned",
                          )
                        }
                        className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                      >
                        <option value="">Unassigned</option>
                        {admins.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} ({a.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      aria-label="Resolution summary note"
                      placeholder="Optional resolution / action summary note for audit & history..."
                      value={resolutionSummary}
                      onChange={(e) => setResolutionSummary(e.target.value)}
                      className="h-8 text-xs flex-1"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={savingUpdate || selectedTicket.status === "resolved"}
                      onClick={() =>
                        void handleTicketFieldUpdate(
                          {
                            status: "resolved",
                            resolutionSummary: resolutionSummary.trim() || "Marked as resolved",
                          },
                          "Ticket resolved and recorded in history",
                        )
                      }
                      className="h-8 text-xs shrink-0"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      Mark Resolved
                    </Button>
                  </div>
                </div>
              </CardContent>

              {/* Reply to User */}
              <CardContent className="pt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Send className="h-3.5 w-3.5" aria-hidden />
                    Reply to Submitter ({selectedTicket.replies.length})
                  </h3>
                </div>

                {emailIntegration && !emailIntegration.configured && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-300">
                    <MailWarning className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
                    <span>{emailIntegration.note}</span>
                  </div>
                )}

                {selectedTicket.replies.length > 0 && (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {selectedTicket.replies.map((r) => (
                      <div key={r._id} className="rounded-lg border bg-primary/5 p-3 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-foreground">
                            {r.authorName} ({r.authorEmail})
                          </span>
                          <span className="text-muted-foreground">
                            {new Date(r.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-foreground whitespace-pre-wrap">{r.message}</p>
                        {r.deliveryDetail && (
                          <p className="text-[10px] text-muted-foreground">{r.deliveryDetail}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={(e) => void handleSendReply(e)} className="space-y-2.5">
                  <Textarea
                    aria-label="Reply to user message"
                    rows={3}
                    placeholder="Write a clear response for the user..."
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    className="text-xs"
                    maxLength={3000}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="reply-next-status" className="text-xs text-muted-foreground">
                        Set status after reply:
                      </Label>
                      <select
                        id="reply-next-status"
                        value={replyNextStatus}
                        onChange={(e) => setReplyNextStatus(e.target.value as SupportStatus)}
                        className="h-8 rounded-md border bg-background px-2 text-xs"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button type="submit" size="sm" disabled={sendingReply || replyMessage.trim().length < 2}>
                      <Send className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      {sendingReply ? "Sending..." : "Post Reply"}
                    </Button>
                  </div>
                </form>
              </CardContent>

              {/* Staff Internal Notes */}
              <CardContent className="pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Lock className="h-3.5 w-3.5" aria-hidden />
                    Internal Staff Notes ({selectedTicket.internalNotes.length})
                  </h3>
                  <Badge variant="outline" className="text-[10px]">
                    Private · Never visible to users
                  </Badge>
                </div>

                {selectedTicket.internalNotes.length > 0 && (
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {selectedTicket.internalNotes.map((n) => (
                      <div key={n._id} className="rounded-lg border border-dashed bg-muted/40 p-2.5 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {n.authorName} · {n.authorRole}
                          </span>
                          <span>{new Date(n.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-xs text-foreground whitespace-pre-wrap">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={(e) => void handleAddInternalNote(e)} className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    aria-label="Add internal note"
                    placeholder="Add staff-only triage or investigation note..."
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    className="h-9 text-xs flex-1"
                    maxLength={2000}
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={addingNote || noteBody.trim().length < 2}
                    className="h-9 shrink-0"
                  >
                    <StickyNote className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    {addingNote ? "Saving..." : "Add Internal Note"}
                  </Button>
                </form>
              </CardContent>

              {/* Resolution & Activity History */}
              <CardContent className="pt-5 space-y-3">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <History className="h-3.5 w-3.5" aria-hidden />
                  Resolution &amp; Activity History ({selectedTicket.resolutionHistory.length})
                </h3>
                {selectedTicket.resolutionHistory.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No resolution actions recorded yet.</p>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {[...selectedTicket.resolutionHistory].reverse().map((h) => (
                      <div key={h._id} className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-xs">
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-medium text-foreground">{h.summary}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {h.action} · by {h.actorEmail || h.actorRole || "system"}
                          </p>
                        </div>
                        <span className="text-[11px] text-muted-foreground shrink-0">
                          {new Date(h.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
