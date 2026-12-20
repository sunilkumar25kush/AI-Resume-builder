import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  Activity,
  ArrowLeft,
  Ban,
  Bot,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Eye,
  FileCode2,
  FileText,
  Globe,
  KeyRound,
  Loader2,
  Pencil,
  Shield,
  Trash2,
  User as UserIcon,
} from "lucide-react";

import { adminApi, type AdminUserDetailsResponse } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ALL_USER_ROLES, hasAdminPermission, PLAN_LABELS, ROLE_LABELS } from "@/constants/roles";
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

function fmtDateTime(value?: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

export default function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);

  const canChangeRole = hasAdminPermission(currentUser?.role, "users:role");
  const canEdit = hasAdminPermission(currentUser?.role, "users:edit");
  const canSuspend = hasAdminPermission(currentUser?.role, "users:suspend");
  const canDelete = hasAdminPermission(currentUser?.role, "users:delete");

  const [details, setDetails] = useState<AdminUserDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [editTarget, setEditTarget] = useState<EditableUserSnapshot | null>(null);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [issuePasswordReset, setIssuePasswordReset] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getUserDetails(id);
      setDetails(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/users">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Back to Users
          </Link>
        </Button>
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <p className="text-sm font-medium text-destructive">{error || "User not found"}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { personal, account, subscription, resumes, portfolios, aiStats, activityHistory } = details;
  const isSelf = account.id === currentUser?.id;
  const avatarSrc = resolveAvatarUrl(personal.avatar);

  const handleRoleChange = async (nextRole: UserRole) => {
    if (nextRole === account.role || busy) return;
    setBusy(true);
    try {
      await adminApi.updateUserRole(account.id, nextRole);
      toast.success(`Role updated to ${ROLE_LABELS[nextRole]}`);
      await loadDetails();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (isActive: boolean, reason = "") => {
    if (busy) return;
    setBusy(true);
    try {
      await adminApi.updateUserStatus(account.id, isActive, reason);
      toast.success(isActive ? "Account reactivated" : "Account suspended and sessions revoked");
      setSuspendOpen(false);
      setSuspendReason("");
      await loadDetails();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetAccess = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await adminApi.resetUserAccess(account.id, {
        unlockAccount: true,
        revokeSessions: true,
        issuePasswordReset,
      });
      toast.success(
        res.resetIssued
          ? "Unlocked, revoked active sessions, and issued password reset token"
          : "Unlocked account and revoked active sessions",
      );
      setResetOpen(false);
      setIssuePasswordReset(false);
      await loadDetails();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/users">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Back to Users
          </Link>
        </Button>
        <span className="font-mono text-[11px] text-muted-foreground">ID: {account.id}</span>
      </div>

      {/* Profile Header & Admin Action Bar */}
      <Card className="border-border/75 shadow-2xs">
        <CardContent className="p-5 sm:p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <Avatar className="h-14 w-14 border border-border shrink-0">
              {avatarSrc ? <AvatarImage src={avatarSrc} alt={personal.name} /> : null}
              <AvatarFallback className="text-base font-semibold">{getInitials(personal.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight truncate">{personal.name}</h1>
                <Badge variant={account.role === "user" ? "secondary" : "default"} className="text-[11px]">
                  {ROLE_LABELS[account.role]}
                </Badge>
                {account.isActive ? (
                  <Badge variant="outline" className="text-[11px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
                    Active
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="text-[11px]">
                    Suspended
                  </Badge>
                )}
                <Badge variant="secondary" className="text-[11px]">
                  {PLAN_LABELS[subscription.planTier]}
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">{personal.email}</p>
              {!account.isActive && account.suspendedReason && (
                <p className="text-xs text-destructive">Suspension reason: {account.suspendedReason}</p>
              )}
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canChangeRole && (
              <div className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                <select
                  aria-label="Change user role"
                  disabled={isSelf || busy}
                  value={account.role}
                  onChange={(e) => void handleRoleChange(e.target.value as UserRole)}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs disabled:opacity-50"
                >
                  {ALL_USER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {canEdit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setEditTarget({
                    id: personal.id,
                    name: personal.name,
                    email: personal.email,
                    phone: personal.phone,
                    location: personal.location,
                    targetJobTitle: personal.targetJobTitle,
                    planTier: subscription.planTier,
                  })
                }
              >
                <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Edit Details
              </Button>
            )}

            {canSuspend && (
              <>
                <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setResetOpen(true)}>
                  <KeyRound className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Reset Access
                </Button>
                {account.isActive ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={isSelf || busy}
                    onClick={() => {
                      setSuspendReason("");
                      setSuspendOpen(true);
                    }}
                  >
                    <Ban className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    Suspend
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleToggleStatus(true)}
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    Reactivate
                  </Button>
                )}
              </>
            )}

            {canDelete && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isSelf || busy}
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Delete
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Usage Summary KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard label="Generated Resumes" value={resumes.length} icon={FileText} tone="blue" />
        <AdminStatCard label="Generated Portfolios" value={portfolios.length} icon={Globe} tone="violet" />
        <AdminStatCard
          label="AI & ATS Scans"
          value={aiStats.totalOptimizations}
          sublabel={
            aiStats.averageAtsScore !== null
              ? `Avg ATS: ${aiStats.averageAtsScore}/100 · ${aiStats.readmesCount} READMEs`
              : `${aiStats.readmesCount} GitHub READMEs`
          }
          icon={Bot}
          tone="amber"
        />
        <AdminStatCard
          label="Subscription"
          displayText={PLAN_LABELS[subscription.planTier]}
          sublabel={subscription.billingConfigured ? `${subscription.totalCreditsUsed} credits used` : "Free open access"}
          icon={CreditCard}
          tone="emerald"
        />
      </div>

      {/* Personal & Account Information Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-border/75 shadow-2xs">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <UserIcon className="h-4 w-4 text-muted-foreground" aria-hidden />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div><dt className="text-muted-foreground">Full Name</dt><dd className="font-medium mt-0.5">{personal.name || "—"}</dd></div>
              <div><dt className="text-muted-foreground">Email</dt><dd className="font-medium mt-0.5 break-all">{personal.email || "—"}</dd></div>
              <div><dt className="text-muted-foreground">Phone</dt><dd className="font-medium mt-0.5">{personal.phone || "—"}</dd></div>
              <div><dt className="text-muted-foreground">Location</dt><dd className="font-medium mt-0.5">{personal.location || "—"}</dd></div>
              <div><dt className="text-muted-foreground">Target Role</dt><dd className="font-medium mt-0.5">{personal.targetJobTitle || "—"}</dd></div>
              <div><dt className="text-muted-foreground">Links</dt><dd className="font-medium mt-0.5 break-all">{personal.github || personal.linkedin || personal.website || "—"}</dd></div>
            </dl>
          </CardContent>
        </Card>

        <Card className="border-border/75 shadow-2xs">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Shield className="h-4 w-4 text-muted-foreground" aria-hidden />
              Account &amp; Security Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div><dt className="text-muted-foreground">Auth Provider</dt><dd className="font-medium mt-0.5 capitalize">{account.authProvider}</dd></div>
              <div><dt className="text-muted-foreground">Token Version</dt><dd className="font-mono font-medium mt-0.5">v{account.tokenVersion}</dd></div>
              <div><dt className="text-muted-foreground">Registered</dt><dd className="font-medium mt-0.5">{fmtDateTime(account.createdAt)}</dd></div>
              <div><dt className="text-muted-foreground">Last Active</dt><dd className="font-medium mt-0.5">{fmtDateTime(account.lastActiveAt)}</dd></div>
              <div><dt className="text-muted-foreground">Last Login</dt><dd className="font-medium mt-0.5">{fmtDateTime(account.lastLoginAt)}</dd></div>
              <div><dt className="text-muted-foreground">Lockout Status</dt><dd className="font-medium mt-0.5">{account.isLocked ? `Locked until ${fmtDateTime(account.lockUntil)}` : "Not locked"}</dd></div>
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* Resource & Activity Tabs */}
      <Tabs defaultValue="resumes" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="resumes">Resumes ({resumes.length})</TabsTrigger>
          <TabsTrigger value="portfolios">Portfolios ({portfolios.length})</TabsTrigger>
          <TabsTrigger value="readmes">GitHub READMEs ({(details.readmes ?? []).length})</TabsTrigger>
          <TabsTrigger value="ai">AI &amp; Subscription</TabsTrigger>
          <TabsTrigger value="activity">Activity History ({activityHistory.auditEvents.length + activityHistory.transactions.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="resumes">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Generated Resumes</CardTitle>
              <CardDescription className="text-xs">Click any resume to open its full visual preview, version history, and tailoring telemetry.</CardDescription>
            </CardHeader>
            <CardContent>
              {resumes.length === 0 ? (
                <EmptyState icon={FileText} title="No resumes yet" description="This user has not created or uploaded any resumes." />
              ) : (
                <ul className="divide-y divide-border/70 text-xs">
                  {resumes.map((r) => (
                    <li key={r.id} className="py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-sm">{r.title}</p>
                        <p className="text-muted-foreground">
                          File: {r.fileName} · Template: {r.template} · AI tailoring edits: {r.aiChangesCount} · Updated {fmtDateTime(r.updatedAt)}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline" className="h-8 w-fit shrink-0 text-xs">
                        <Link to={`/admin/resumes/${r.id}`}>
                          <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                          Preview Resume
                        </Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="portfolios">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Generated Portfolios</CardTitle>
              <CardDescription className="text-xs">Developer portfolio websites built by this user — inspect full visual design or live link.</CardDescription>
            </CardHeader>
            <CardContent>
              {portfolios.length === 0 ? (
                <EmptyState icon={Globe} title="No portfolios yet" description="This user has not generated any portfolio websites." />
              ) : (
                <ul className="divide-y divide-border/70 text-xs">
                  {portfolios.map((p) => (
                    <li key={p.id} className="py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{p.title}</span>
                          <Badge variant={p.status === "published" ? "default" : "outline"} className="text-[10px]">
                            {p.status}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground">
                          Template: {p.template} · /p/{p.slug} · Updated {fmtDateTime(p.updatedAt)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                          <Link to={`/admin/portfolios/${p.id}`}>
                            <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                            Preview Portfolio
                          </Link>
                        </Button>
                        {p.status === "published" && p.isPublic && (
                          <Button asChild size="sm" variant="ghost" className="h-8 text-xs">
                            <a href={`/p/${p.slug}`} target="_blank" rel="noreferrer">
                              Live <ExternalLink className="ml-1 h-3 w-3" aria-hidden />
                            </a>
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="readmes">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">GitHub Profile READMEs</CardTitle>
              <CardDescription className="text-xs">GitHub Profile README documents generated by this user.</CardDescription>
            </CardHeader>
            <CardContent>
              {(details.readmes ?? []).length === 0 ? (
                <EmptyState icon={FileCode2} title="No GitHub READMEs yet" description="This user has not created any GitHub profile READMEs." />
              ) : (
                <ul className="divide-y divide-border/70 text-xs">
                  {(details.readmes ?? []).map((rm) => (
                    <li key={rm.id} className="py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{rm.title}</span>
                          <Badge variant={rm.status === "published" ? "default" : "outline"} className="text-[10px]">
                            {rm.status}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground">
                          Template: <span className="font-mono">{rm.template}</span>
                          {rm.githubUsername ? ` · @${rm.githubUsername}` : ""} · Updated {fmtDateTime(rm.updatedAt)}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline" className="h-8 w-fit shrink-0 text-xs">
                        <Link to={`/admin/readmes/${rm.id}`}>
                          <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                          Preview README
                        </Link>
                      </Button>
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
              <CardTitle className="text-base">AI Usage Statistics &amp; Subscription Details</CardTitle>
              <CardDescription className="text-xs">
                Plan: {subscription.planLabel} · Billing configured: {String(subscription.billingConfigured)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {aiStats.operationBreakdown.length === 0 ? (
                <EmptyState icon={Bot} title="No metered operations logged" description="No usage transactions have been recorded for this user yet." />
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  {aiStats.operationBreakdown.map((op) => (
                    <div key={op.operation} className="rounded-lg border p-3 flex items-center justify-between">
                      <span className="font-mono">{op.operation}</span>
                      <Badge variant="secondary">{op.count} runs</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-muted-foreground" aria-hidden />
                Account Activity History
              </CardTitle>
              <CardDescription className="text-xs">Audit trail events targeting this account and recent workspace usage logs.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {activityHistory.auditEvents.length === 0 && activityHistory.transactions.length === 0 ? (
                <EmptyState icon={Activity} title="No activity events recorded" description="Usage and security events for this account will appear here." />
              ) : (
                <ul className="divide-y divide-border/70">
                  {activityHistory.auditEvents.map((a) => (
                    <li key={a.id} className="py-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono text-[10px]">{a.action}</Badge>
                          <span className="font-medium text-foreground">{a.summary}</span>
                        </div>
                        <p className="text-muted-foreground">By {a.actorEmail} ({a.actorRole})</p>
                      </div>
                      <span className="text-muted-foreground tabular-nums">{fmtDateTime(a.createdAt)}</span>
                    </li>
                  ))}
                  {activityHistory.transactions.map((t) => (
                    <li key={t.id} className="py-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="font-mono text-[10px]">{t.operation}</Badge>
                          <span className="font-medium text-foreground">{t.description || t.status}</span>
                        </div>
                      </div>
                      <span className="text-muted-foreground tabular-nums">{fmtDateTime(t.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <EditUserDialog
        target={editTarget}
        onOpenChange={(open) => !open && setEditTarget(null)}
        onSaved={() => void loadDetails()}
      />

      {/* Suspend Confirmation Dialog */}
      <Dialog open={suspendOpen} onOpenChange={setSuspendOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Suspend {personal.email}?</DialogTitle>
            <DialogDescription>
              Suspending this user immediately invalidates active sessions and prevents login.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-1">
            <Label htmlFor="detail-suspend-reason">Suspension Reason</Label>
            <Input
              id="detail-suspend-reason"
              placeholder="e.g. Policy violation"
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setSuspendOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => void handleToggleStatus(false, suspendReason || "Suspended by administrator")}
            >
              {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
              Confirm Suspension
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Access Dialog */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Access for {personal.email}</DialogTitle>
            <DialogDescription>
              Clears any login lockout and revokes all active tokens (`tokenVersion` increment).
            </DialogDescription>
          </DialogHeader>
          <label className="flex items-center gap-2 text-xs py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={issuePasswordReset}
              onChange={(e) => setIssuePasswordReset(e.target.checked)}
              className="rounded border"
            />
            Also generate a new 1-hour password reset token on the account
          </label>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={busy} onClick={() => void handleResetAccess()}>
              {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
              Reset Access
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteUserDialog
        target={deleteOpen ? { id: personal.id, email: personal.email, name: personal.name } : null}
        onOpenChange={setDeleteOpen}
        onDeleted={() => navigate("/admin/users", { replace: true })}
      />
    </div>
  );
}
