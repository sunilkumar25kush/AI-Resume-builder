import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Cpu,
  CreditCard,
  Database,
  FileText,
  Globe,
  RefreshCw,
  Server,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";

import { adminApi, type AdminOverviewResponse } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminTrendChart } from "@/components/admin/AdminCharts";
import { AdminPageHeader, AdminStatCard } from "@/components/admin/AdminStatCard";
import { AdminSectionFade } from "@/components/admin/ReactBitsEffects";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { hasAdminPermission, ROLE_LABELS } from "@/constants/roles";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";

function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

export default function AdminDashboardPage() {
  const user = useAuthStore((state) => state.user);
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getOverview();
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  const m = data?.metrics;
  const charts = data?.charts;
  const health = data?.systemHealth;
  const canReadUsers = hasAdminPermission(user?.role, "users:read");
  const canReadAudit = hasAdminPermission(user?.role, "audit:read");

  return (
    <div className="space-y-6 pb-6">
      <AdminPageHeader
        title="Overview"
        description="Real-time platform metrics, growth trends, user onboarding, and system health."
        actions={
          <div className="flex items-center gap-2">
            {user?.role && (
              <Badge variant="outline" className="font-medium">
                {ROLE_LABELS[user.role]}
              </Badge>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading || refreshing}
              onClick={() => void loadOverview(true)}
            >
              <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", refreshing && "animate-spin")} aria-hidden />
              Refresh
            </Button>
          </div>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {/* 6 KPI Stat Cards */}
      <AdminSectionFade>
        <section aria-label="Platform key performance metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <AdminStatCard
            label="Total Users"
            value={m?.totalUsers}
            sublabel={m ? `${m.suspendedUsers} suspended · ${m.adminStaffCount} staff` : undefined}
            icon={Users}
            tone="blue"
            loading={loading}
          />
          <AdminStatCard
            label="Active Users"
            value={m?.activeUsers}
            sublabel={
              m && m.totalUsers > 0
                ? `${Math.round((m.activeUsers / m.totalUsers) * 100)}% of registered`
                : "Accounts enabled"
            }
            icon={UserCheck}
            tone="emerald"
            loading={loading}
          />
          <AdminStatCard
            label="Total Resumes"
            value={m?.totalResumes}
            sublabel={m ? `${m.totalOptimizations} ATS / AI scans` : undefined}
            icon={FileText}
            tone="default"
            loading={loading}
          />
          <AdminStatCard
            label="Total Portfolios"
            value={m?.totalPortfolios}
            sublabel={m ? `${m.publishedPortfolios} published · ${m.totalReadmes} READMEs` : undefined}
            icon={Globe}
            tone="violet"
            loading={loading}
          />
          <AdminStatCard
            label="AI Generations"
            value={m?.aiGenerations}
            sublabel={health ? `Model: ${health.geminiModel}` : undefined}
            icon={Bot}
            tone="amber"
            loading={loading}
          />
          <AdminStatCard
            label="Monthly Revenue"
            displayText={
              m?.billingConfigured && typeof m.monthlyRevenue === "number"
                ? `$${m.monthlyRevenue.toLocaleString()}`
                : "Open Access"
            }
            sublabel={m?.billingConfigured ? "Payment gateway active" : "Free plan · billing off"}
            icon={CreditCard}
            tone="default"
            loading={loading}
          />
        </section>
      </AdminSectionFade>

      {/* 4 Real 14-Day Activity Charts */}
      <AdminSectionFade delay={0.05}>
        <section aria-label="14-day generation and growth charts" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AdminTrendChart
            title="User Growth"
            description="New accounts registered per day (UTC)"
            icon={UserPlus}
            data={charts?.userGrowth}
            variant="area"
            accentHex="#2563eb"
            loading={loading}
          />
          <AdminTrendChart
            title="Resume Generation"
            description="New resumes created or uploaded per day"
            icon={FileText}
            data={charts?.resumeGeneration}
            variant="bar"
            accentHex="#059669"
            loading={loading}
          />
          <AdminTrendChart
            title="Portfolio Generation"
            description="Developer portfolio sites created per day"
            icon={Globe}
            data={charts?.portfolioGeneration}
            variant="bar"
            accentHex="#7c3aed"
            loading={loading}
          />
          <AdminTrendChart
            title="AI Usage & ATS Scans"
            description="ATS intelligence and AI tailoring runs per day"
            icon={Bot}
            data={charts?.aiUsage}
            variant="area"
            accentHex="#d97706"
            loading={loading}
          />
        </section>
      </AdminSectionFade>

      {/* Operational Feeds: Recent Registrations + Recent Admin Activities */}
      <AdminSectionFade delay={0.1}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Recent Registrations */}
          <Card className="lg:col-span-5 border-border/75 shadow-2xs flex flex-col">
            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <UserPlus className="h-4 w-4 text-muted-foreground" aria-hidden />
                  Recent Registrations
                </CardTitle>
                <CardDescription className="text-xs">Newest workspace accounts created.</CardDescription>
              </div>
              {canReadUsers && (
                <Button asChild variant="ghost" size="sm" className="h-8 text-xs">
                  <Link to="/admin/users">
                    Directory <ArrowUpRight className="ml-1 h-3.5 w-3.5" aria-hidden />
                  </Link>
                </Button>
              )}
            </CardHeader>
            <CardContent className="flex-1">
              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                </div>
              ) : !data?.recentRegistrations.length ? (
                <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                  No registered user accounts yet.
                </div>
              ) : (
                <ul className="divide-y divide-border/70">
                  {data.recentRegistrations.map((u) => (
                    <li key={u.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-medium text-foreground truncate">{u.name}</p>
                          <Badge variant={u.role === "user" ? "secondary" : "default"} className="text-[10px]">
                            {ROLE_LABELS[u.role]}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">{u.email}</p>
                      </div>
                      <div className="text-right shrink-0 space-y-0.5">
                        <Badge
                          variant={u.isActive ? "outline" : "destructive"}
                          className="text-[10px]"
                        >
                          {u.isActive ? u.authProvider : "Suspended"}
                        </Badge>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Recent Admin Activities */}
          <Card className="lg:col-span-7 border-border/75 shadow-2xs flex flex-col">
            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <Activity className="h-4 w-4 text-muted-foreground" aria-hidden />
                  Recent Admin Activities
                </CardTitle>
                <CardDescription className="text-xs">
                  Authenticated staff logins, RBAC changes, suspensions, and content updates.
                </CardDescription>
              </div>
              {canReadAudit && (
                <Button asChild variant="ghost" size="sm" className="h-8 text-xs">
                  <Link to="/admin/audit-logs">
                    All Logs <ArrowUpRight className="ml-1 h-3.5 w-3.5" aria-hidden />
                  </Link>
                </Button>
              )}
            </CardHeader>
            <CardContent className="flex-1">
              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-11 w-full rounded-lg" />
                  <Skeleton className="h-11 w-full rounded-lg" />
                  <Skeleton className="h-11 w-full rounded-lg" />
                </div>
              ) : !data?.recentAuditLogs.length ? (
                <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                  No administrative audit events recorded yet.
                </div>
              ) : (
                <ul className="divide-y divide-border/70">
                  {data.recentAuditLogs.map((log) => (
                    <li key={log._id} className="py-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge
                            variant={
                              log.action.includes("failed") ||
                              log.action.includes("locked") ||
                              log.action.includes("denied") ||
                              log.action.includes("suspended")
                                ? "destructive"
                                : "outline"
                            }
                            className="font-mono text-[10px]"
                          >
                            {log.action}
                          </Badge>
                          <span className="text-xs font-medium text-foreground truncate">{log.summary}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {log.actorEmail || "—"} ({log.actorRole}){log.ip ? ` · ${log.ip}` : ""}
                        </p>
                      </div>
                      <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </AdminSectionFade>

      {/* System Health Overview */}
      <AdminSectionFade delay={0.14}>
        <Card className="border-border/75 shadow-2xs">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Server className="h-4 w-4 text-muted-foreground" aria-hidden />
              System Health Overview
            </CardTitle>
            <CardDescription className="text-xs">
              Live database connectivity, Gemini provider state, process telemetry, and security posture.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading || !health ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-lg border border-border/75 bg-muted/25 p-3.5 flex items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-muted-foreground flex items-center gap-1.5">
                      <Database className="h-3.5 w-3.5" aria-hidden /> MongoDB
                    </p>
                    <p className="font-semibold capitalize">{health.databaseStatus}</p>
                  </div>
                  <span
                    className={cn(
                      "h-2.5 w-2.5 rounded-full",
                      health.databaseStatus === "healthy" ? "bg-emerald-500" : "bg-destructive",
                    )}
                    aria-hidden
                  />
                </div>

                <div className="rounded-lg border border-border/75 bg-muted/25 p-3.5 flex items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-muted-foreground flex items-center gap-1.5">
                      <Bot className="h-3.5 w-3.5" aria-hidden /> Google Gemini AI
                    </p>
                    <p className="font-semibold truncate">{health.geminiModel}</p>
                  </div>
                  <Badge variant={health.geminiConfigured ? "outline" : "destructive"} className="text-[10px] shrink-0">
                    {health.geminiConfigured ? "Ready" : "Missing Key"}
                  </Badge>
                </div>

                <div className="rounded-lg border border-border/75 bg-muted/25 p-3.5 space-y-0.5">
                  <p className="text-muted-foreground flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5" aria-hidden /> API Process
                  </p>
                  <p className="font-semibold tabular-nums">
                    Up {formatUptime(health.uptimeSeconds)} · {health.memoryRssMb} MB RSS
                  </p>
                  <p className="text-[10px] text-muted-foreground">{health.nodeVersion}</p>
                </div>

                <div className="rounded-lg border border-border/75 bg-muted/25 p-3.5 space-y-0.5">
                  <p className="text-muted-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Auth &amp; Billing Policy
                  </p>
                  <p className="font-semibold">
                    Auth: {health.requireAuth ? "Enforced" : "Open"} · Billing:{" "}
                    {health.billingConfigured ? "Active" : "Free"}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </AdminSectionFade>
    </div>
  );
}
