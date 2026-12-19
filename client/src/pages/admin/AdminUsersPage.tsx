import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Ban,
  CheckCircle2,
  Eye,
  KeyRound,
  Loader2,
  Pencil,
  Search,
  Trash2,
  Users,
} from "lucide-react";

import { adminApi, type AdminUserRecord, type PaginationMeta } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminPageHeader } from "@/components/admin/AdminStatCard";
import { DeleteUserDialog, EditUserDialog, type EditableUserSnapshot } from "@/components/admin/AdminUserModals";
import { EmptyState } from "@/components/common/EmptyState";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ALL_USER_ROLES,
  hasAdminPermission,
  PLAN_LABELS,
  PLAN_TIERS,
  ROLE_LABELS,
} from "@/constants/roles";
import { toast } from "@/lib/toast";
import { resolveAvatarUrl } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";
import type { UserRole } from "@/types";

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || "U").trim();
  return (
    source
      .split(/\s+/)
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U"
  );
}

function formatDate(value?: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminUsersPage() {
  const currentUser = useAuthStore((state) => state.user);
  const canChangeRole = hasAdminPermission(currentUser?.role, "users:role");
  const canEdit = hasAdminPermission(currentUser?.role, "users:edit");
  const canSuspend = hasAdminPermission(currentUser?.role, "users:suspend");
  const canDelete = hasAdminPermission(currentUser?.role, "users:delete");

  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [editTarget, setEditTarget] = useState<EditableUserSnapshot | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<AdminUserRecord | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [resetTarget, setResetTarget] = useState<AdminUserRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; email: string; name: string } | null>(null);

  const loadUsers = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await adminApi.listUsers({
          search: search || undefined,
          role: roleFilter,
          status: statusFilter,
          plan: planFilter,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          page,
        });
        setUsers(res.users);
        setPagination(res.pagination);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      } finally {
        setLoading(false);
      }
    },
    [search, roleFilter, statusFilter, planFilter, fromDate, toDate],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadUsers(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleRoleChange = async (target: AdminUserRecord, nextRole: UserRole) => {
    if (nextRole === target.role || busyUserId) return;
    setBusyUserId(target.id);
    try {
      await adminApi.updateUserRole(target.id, nextRole);
      toast.success(`Updated ${target.email} role to ${ROLE_LABELS[nextRole]}`);
      await loadUsers(pagination.page);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleToggleStatus = async (target: AdminUserRecord, isActive: boolean, reason = "") => {
    if (busyUserId) return;
    setBusyUserId(target.id);
    try {
      await adminApi.updateUserStatus(target.id, isActive, reason);
      toast.success(isActive ? `Reactivated ${target.email}` : `Suspended ${target.email} & revoked sessions`);
      setSuspendTarget(null);
      setSuspendReason("");
      await loadUsers(pagination.page);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleResetAccess = async (target: AdminUserRecord) => {
    if (busyUserId) return;
    setBusyUserId(target.id);
    try {
      await adminApi.resetUserAccess(target.id, {
        unlockAccount: true,
        revokeSessions: true,
        issuePasswordReset: false,
      });
      toast.success(`Unlocked & revoked active sessions for ${target.email}`);
      setResetTarget(null);
      await loadUsers(pagination.page);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusyUserId(null);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("all");
    setPlanFilter("all");
    setFromDate("");
    setToDate("");
  };

  const hasActiveFilters =
    Boolean(search || fromDate || toDate) ||
    roleFilter !== "all" ||
    statusFilter !== "all" ||
    planFilter !== "all";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Users & Roles"
        description="Search accounts by name, email, or user ID; inspect user activity; edit profiles; manage RBAC roles; or suspend access."
      />

      <Card className="border-border/75 shadow-2xs">
        <CardHeader className="pb-4 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">Registered Users ({pagination.total})</CardTitle>
              <CardDescription className="text-xs">
                {canChangeRole
                  ? "Super Admin permissions active: role updates & suspensions take effect immediately."
                  : "Permissions enforced server-side according to your admin role."}
              </CardDescription>
            </div>
            {hasActiveFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters} className="self-start sm:self-auto text-xs">
                Reset filters
              </Button>
            )}
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
              <Input
                placeholder="Search name, email, or user ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-9 text-xs"
              />
            </div>

            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-xs"
            >
              <option value="all">All roles</option>
              {ALL_USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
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
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>

            <select
              aria-label="Filter by subscription plan"
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-xs"
            >
              <option value="all">All plans</option>
              {PLAN_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {PLAN_LABELS[tier]}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <Input
                type="date"
                aria-label="Registered from date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 text-xs px-2"
                title="Registered from"
              />
              <Input
                type="date"
                aria-label="Registered to date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 text-xs px-2"
                title="Registered to"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No matching user accounts"
              description="Try adjusting your name/email/ID search or date, role, status, and plan filters."
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/75">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-b border-border/75">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">User</th>
                    <th className="py-2.5 px-3 font-medium">Role</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium">Plan</th>
                    <th className="py-2.5 px-3 font-medium text-right">Resumes</th>
                    <th className="py-2.5 px-3 font-medium text-right">Portfolios</th>
                    <th className="py-2.5 px-3 font-medium">Registered</th>
                    <th className="py-2.5 px-3 font-medium">Last Active</th>
                    <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    const avatarSrc = resolveAvatarUrl(u.avatar);
                    return (
                      <tr key={u.id} className="hover:bg-muted/25 transition-colors">
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5 min-w-[200px]">
                            <Avatar className="h-8 w-8 border border-border shrink-0">
                              {avatarSrc ? <AvatarImage src={avatarSrc} alt={u.name} /> : null}
                              <AvatarFallback className="text-[11px] font-medium">
                                {getInitials(u.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <Link
                                to={`/admin/users/${u.id}`}
                                className="font-medium text-foreground hover:text-primary transition-colors block truncate max-w-[180px]"
                              >
                                {u.name}
                              </Link>
                              <span className="text-[11px] text-muted-foreground block truncate max-w-[180px]">
                                {u.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {canChangeRole ? (
                            <select
                              aria-label={`Change role for ${u.email}`}
                              disabled={isSelf || busyUserId === u.id}
                              value={u.role}
                              onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                              className="h-7 rounded border bg-background px-1.5 text-[11px] disabled:opacity-50"
                            >
                              {ALL_USER_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {ROLE_LABELS[r]}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <Badge variant={u.role === "user" ? "secondary" : "default"} className="text-[10px]">
                              {ROLE_LABELS[u.role]}
                            </Badge>
                          )}
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {u.isActive ? (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                            >
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="text-[10px]" title={u.suspendedReason}>
                              Suspended
                            </Badge>
                          )}
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <Badge variant="secondary" className="text-[10px]">
                            {PLAN_LABELS[u.planTier || "free"]}
                          </Badge>
                        </td>

                        <td className="py-2.5 px-3 text-right tabular-nums">{u.counts.resumes}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{u.counts.portfolios}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap tabular-nums text-muted-foreground">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap tabular-nums text-muted-foreground">
                          {formatDate(u.lastActiveAt)}
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <Button asChild variant="ghost" size="icon" className="h-7 w-7" title="View profile details">
                              <Link to={`/admin/users/${u.id}`} aria-label={`Inspect ${u.email}`}>
                                <Eye className="h-3.5 w-3.5" aria-hidden />
                              </Link>
                            </Button>

                            {canEdit && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                title="Edit user details"
                                aria-label={`Edit ${u.email}`}
                                onClick={() =>
                                  setEditTarget({
                                    id: u.id,
                                    name: u.name,
                                    email: u.email,
                                    planTier: u.planTier || "free",
                                  })
                                }
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden />
                              </Button>
                            )}

                            {canSuspend && (
                              <>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  title="Reset access & revoke active sessions"
                                  aria-label={`Reset access for ${u.email}`}
                                  onClick={() => setResetTarget(u)}
                                >
                                  <KeyRound className="h-3.5 w-3.5" aria-hidden />
                                </Button>

                                {u.isActive ? (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    disabled={isSelf || busyUserId === u.id}
                                    className="h-7 w-7 text-amber-600 hover:text-amber-700"
                                    title="Suspend account"
                                    aria-label={`Suspend ${u.email}`}
                                    onClick={() => {
                                      setSuspendTarget(u);
                                      setSuspendReason("");
                                    }}
                                  >
                                    <Ban className="h-3.5 w-3.5" aria-hidden />
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    disabled={busyUserId === u.id}
                                    className="h-7 w-7 text-emerald-600 hover:text-emerald-700"
                                    title="Reactivate account"
                                    aria-label={`Activate ${u.email}`}
                                    onClick={() => void handleToggleStatus(u, true)}
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                                  </Button>
                                )}
                              </>
                            )}

                            {canDelete && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={isSelf || busyUserId === u.id}
                                className="h-7 w-7 text-destructive hover:text-destructive"
                                title="Delete account permanently"
                                aria-label={`Delete ${u.email}`}
                                onClick={() => setDeleteTarget({ id: u.id, email: u.email, name: u.name })}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => void loadUsers(pagination.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => void loadUsers(pagination.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <EditUserDialog
        target={editTarget}
        onOpenChange={(open) => !open && setEditTarget(null)}
        onSaved={() => void loadUsers(pagination.page)}
      />

      {/* Suspend Confirmation Dialog */}
      <Dialog open={suspendTarget !== null} onOpenChange={(open) => !open && setSuspendTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Suspend Account?</DialogTitle>
            <DialogDescription>
              Suspending <strong>{suspendTarget?.email}</strong> immediately revokes active tokens and blocks login.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="suspend-reason">Suspension Reason</Label>
            <Input
              id="suspend-reason"
              placeholder="e.g. Policy violation or requested lock"
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setSuspendTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!suspendTarget || busyUserId === suspendTarget.id}
              onClick={() =>
                suspendTarget && void handleToggleStatus(suspendTarget, false, suspendReason || "Suspended by admin")
              }
            >
              {busyUserId === suspendTarget?.id && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
              Confirm Suspension
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Access & Revoke Sessions Dialog */}
      <Dialog open={resetTarget !== null} onOpenChange={(open) => !open && setResetTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Access &amp; Revoke Sessions?</DialogTitle>
            <DialogDescription>
              Clears any login lockout and invalidates all active tokens for <strong>{resetTarget?.email}</strong>, forcing a fresh sign-in.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!resetTarget || busyUserId === resetTarget.id}
              onClick={() => resetTarget && void handleResetAccess(resetTarget)}
            >
              {busyUserId === resetTarget?.id && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
              Unlock &amp; Revoke Sessions
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteUserDialog
        target={deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onDeleted={() => void loadUsers(pagination.page)}
      />
    </div>
  );
}
