import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Activity,
  AlertTriangle,
  Ban,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Gauge,
  KeyRound,
  Loader2,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  UserCog,
} from "lucide-react";

import {
  adminApi,
  type AdminAiMonitoringResponse,
  type AdminUserRecord,
  type AiControlConfigDto,
  type AiFeatureKey,
} from "@/api/admin";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasAdminPermission } from "@/constants/roles";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";

const FEATURE_META: Record<AiFeatureKey, { label: string; desc: string }> = {
  resume_generation: {
    label: "Resume Generation",
    desc: "AI Resume Wizard and JD-to-Resume creation calls.",
  },
  jd_tailoring: {
    label: "JD-Based Tailoring",
    desc: "ATS alignment and resume tailoring against job descriptions.",
  },
  content_improvement: {
    label: "Resume Content Improvement",
    desc: "Bullet rewrites, summary refinement, and ATS AutoFix.",
  },
  portfolio_generation: {
    label: "Portfolio Generation",
    desc: "Resume-to-portfolio structured extraction via Gemini.",
  },
  ai_suggestions: {
    label: "AI-Powered Suggestions",
    desc: "Editor addition suggestions and single-suggestion regeneration.",
  },
  readme_generation: {
    label: "GitHub README AI",
    desc: "GitHub Profile README generation and refinement.",
  },
  health_ping: {
    label: "Health Diagnostic",
    desc: "Server-side Gemini connectivity checks.",
  },
};

const CONTROLLABLE_FEATURES = [
  "resume_generation",
  "jd_tailoring",
  "content_improvement",
  "portfolio_generation",
  "ai_suggestions",
  "readme_generation",
] as const;

function parseNullableInt(val: string): number | null {
  const t = val.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

export default function AdminAiUsagePage() {
  const currentUser = useAuthStore((s) => s.user);
  const canManage = hasAdminPermission(currentUser?.role, "ai_usage:manage");

  const [data, setData] = useState<AdminAiMonitoringResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // History filters
  const [search, setSearch] = useState("");
  const [featureFilter, setFeatureFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [errorCatFilter, setErrorCatFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  // Health ping
  const [pinging, setPinging] = useState(false);
  const [pingResult, setPingResult] = useState<{ ok: boolean; latencyMs: number; model: string; error?: string } | null>(null);

  // Control config form state
  const [activeModel, setActiveModel] = useState("gemini-2.5-flash");
  const [enabledFeatures, setEnabledFeatures] = useState<AiControlConfigDto["enabledFeatures"]>({
    resume_generation: true,
    jd_tailoring: true,
    content_improvement: true,
    portfolio_generation: true,
    ai_suggestions: true,
    readme_generation: true,
  });
  const [globalDailyLimit, setGlobalDailyLimit] = useState("");
  const [globalMonthlyLimit, setGlobalMonthlyLimit] = useState("");
  const [defaultUserDailyLimit, setDefaultUserDailyLimit] = useState("");
  const [defaultUserMonthlyLimit, setDefaultUserMonthlyLimit] = useState("");
  const [perUserRateLimit, setPerUserRateLimit] = useState("20");
  const [savingConfig, setSavingConfig] = useState(false);

  // User quota modal state
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [userResults, setUserResults] = useState<AdminUserRecord[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [limitTarget, setLimitTarget] = useState<{
    id: string;
    name: string;
    email: string;
    dailyLimit: string;
    monthlyLimit: string;
    isAiBlocked: boolean;
    note: string;
  } | null>(null);
  const [savingUserLimit, setSavingUserLimit] = useState(false);

  const loadMonitoring = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminApi.getAiUsage({
          search: search.trim() || undefined,
          feature: featureFilter !== "all" ? featureFilter : undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          errorCategory: errorCatFilter !== "all" ? errorCatFilter : undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          page: targetPage,
          limit: 20,
        });
        setData(res);
        setActiveModel(res.config.activeModel);
        setEnabledFeatures(res.config.enabledFeatures);
        setGlobalDailyLimit(res.config.globalDailyLimit !== null ? String(res.config.globalDailyLimit) : "");
        setGlobalMonthlyLimit(res.config.globalMonthlyLimit !== null ? String(res.config.globalMonthlyLimit) : "");
        setDefaultUserDailyLimit(
          res.config.defaultUserDailyLimit !== null ? String(res.config.defaultUserDailyLimit) : "",
        );
        setDefaultUserMonthlyLimit(
          res.config.defaultUserMonthlyLimit !== null ? String(res.config.defaultUserMonthlyLimit) : "",
        );
        setPerUserRateLimit(String(res.config.perUserRateLimitPerMin ?? 20));
      } catch (err) {
        const msg = getApiErrorMessage(err);
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [search, featureFilter, statusFilter, errorCatFilter, fromDate, toDate, page],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void loadMonitoring(page);
    }, 220);
    return () => clearTimeout(t);
  }, [loadMonitoring, page]);

  useEffect(() => {
    if (!userSearchTerm.trim()) {
      setUserResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearchingUsers(true);
      try {
        const res = await adminApi.listUsers({ search: userSearchTerm.trim(), limit: 10 });
        setUserResults(res.users);
      } catch {
        setUserResults([]);
      } finally {
        setSearchingUsers(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [userSearchTerm]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || savingConfig) return;
    setSavingConfig(true);
    try {
      await adminApi.updateAiConfig({
        activeModel: activeModel.trim(),
        enabledFeatures,
        globalDailyLimit: parseNullableInt(globalDailyLimit),
        globalMonthlyLimit: parseNullableInt(globalMonthlyLimit),
        defaultUserDailyLimit: parseNullableInt(defaultUserDailyLimit),
        defaultUserMonthlyLimit: parseNullableInt(defaultUserMonthlyLimit),
        perUserRateLimitPerMin: Math.max(1, Number(perUserRateLimit) || 20),
      });
      toast.success("Saved AI quotas, feature flags, and Gemini model configuration");
      await loadMonitoring(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingConfig(false);
    }
  };

  const handlePing = async () => {
    if (!canManage || pinging) return;
    setPinging(true);
    try {
      const res = await adminApi.pingAiProvider();
      setPingResult(res);
      if (res.ok) {
        toast.success(`Gemini (${res.model}) responded in ${res.latencyMs} ms`);
      } else {
        toast.error(res.error || "Gemini ping failed");
      }
      await loadMonitoring(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setPinging(false);
    }
  };

  const handleSaveUserLimits = async () => {
    if (!limitTarget || savingUserLimit) return;
    setSavingUserLimit(true);
    try {
      await adminApi.updateUserAiLimits(limitTarget.id, {
        dailyLimit: parseNullableInt(limitTarget.dailyLimit),
        monthlyLimit: parseNullableInt(limitTarget.monthlyLimit),
        isAiBlocked: limitTarget.isAiBlocked,
        note: limitTarget.note.trim(),
      });
      toast.success(`Updated AI usage limits for ${limitTarget.email}`);
      setLimitTarget(null);
      await loadMonitoring(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingUserLimit(false);
    }
  };

  const maxDailyTotal = Math.max(1, ...(data?.dailySeries.map((d) => d.total) || [1]));

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <AdminPageHeader
          title="AI Usage &amp; Gemini API Monitoring"
          description="Real-time Gemini request telemetry, error tracking, feature switches, and quota enforcement. API keys and prompts never leave the backend."
        />
        {canManage && (
          <Button type="button" variant="outline" size="sm" disabled={pinging} onClick={() => void handlePing()}>
            {pinging ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Activity className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
            Run Health Ping
          </Button>
        )}
      </div>

      {/* Secure Backend Provider Status Banner */}
      {data && (
        <Card className="border-border/75 shadow-2xs">
          <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <KeyRound className="h-4 w-4 text-muted-foreground" aria-hidden />
                <span className="font-medium">Gemini API Key:</span>
                {data.provider.configured ? (
                  <Badge variant="outline" className="border-emerald-500/40 text-emerald-700 dark:text-emerald-400 font-mono">
                    Configured ({data.provider.maskedKey})
                  </Badge>
                ) : (
                  <Badge variant="destructive">Not Configured</Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <Cpu className="h-4 w-4 text-muted-foreground" aria-hidden />
                <span className="font-medium">Active Model:</span>
                <Badge variant="secondary" className="font-mono">
                  {data.provider.activeModel}
                </Badge>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden />
                <span>Keys &amp; prompts isolated server-side</span>
              </div>
            </div>

            {pingResult && (
              <span className={pingResult.ok ? "text-emerald-600 font-medium" : "text-destructive font-medium"}>
                {pingResult.ok ? `Ping OK · ${pingResult.latencyMs}ms` : `Ping Error: ${pingResult.error}`}
              </span>
            )}
          </CardContent>
        </Card>
      )}

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <AdminStatCard
          label="Total AI Requests"
          value={data?.overview.totalRequests ?? 0}
          sublabel={
            data
              ? `${data.overview.successfulRequests} ok · ${data.overview.failedRequests} failed · ${data.overview.blockedRequests} blocked`
              : undefined
          }
          icon={Bot}
          tone="blue"
          loading={loading && !data}
        />
        <AdminStatCard
          label="Daily / Monthly Requests"
          displayText={data ? `${data.overview.dailyRequests} / ${data.overview.monthlyRequests}` : "0 / 0"}
          sublabel="UTC day / UTC month"
          icon={Sparkles}
          tone="violet"
          loading={loading && !data}
        />
        <AdminStatCard
          label="Avg Response Time"
          displayText={data ? `${data.overview.averageDurationMs} ms` : "0 ms"}
          icon={Clock}
          tone="default"
          loading={loading && !data}
        />
        <AdminStatCard
          label="API Error Rate"
          displayText={data ? `${data.overview.errorRatePercent}%` : "0%"}
          sublabel={data ? `${data.overview.failedRequests} failed calls` : undefined}
          icon={AlertTriangle}
          tone="amber"
          loading={loading && !data}
        />
        <AdminStatCard
          label="Token Usage (Reported)"
          displayText={
            data?.overview.tokenUsage.totalTokens !== null && data?.overview.tokenUsage.totalTokens !== undefined
              ? data.overview.tokenUsage.totalTokens.toLocaleString()
              : "Not exposed"
          }
          sublabel={
            data
              ? data.overview.tokenUsage.requestsWithTokens > 0
                ? `${data.overview.tokenUsage.requestsWithTokens} metered responses`
                : "Logged only when Gemini returns usageMetadata"
              : undefined
          }
          icon={Gauge}
          tone="emerald"
          loading={loading && !data}
        />
      </div>

      {/* 14-Day Volume + Feature & Error Breakdown */}
      {data && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">14-Day AI Request Volume</CardTitle>
              <CardDescription className="text-xs">Success vs failed/blocked calls per day</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-32 items-end gap-1.5 pt-2">
                {data.dailySeries.map((day) => {
                  const pct = Math.max(4, Math.round((day.total / maxDailyTotal) * 100));
                  return (
                    <div
                      key={day.date}
                      className="flex-1 flex flex-col items-center gap-1"
                      title={`${day.date}: ${day.total} total (${day.success} ok, ${day.error} error/blocked)`}
                    >
                      <div className="w-full flex flex-col justify-end h-24 rounded-sm bg-muted/40 overflow-hidden">
                        <div
                          className={`w-full rounded-t-sm transition-all ${day.error > day.success ? "bg-amber-500" : "bg-primary/80"}`}
                          style={{ height: `${day.total > 0 ? pct : 0}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-muted-foreground tabular-nums">{day.date.slice(8)}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Usage by AI Feature</CardTitle>
              <CardDescription className="text-xs">Calls, average latency, and reported tokens</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {data.featureBreakdown.length === 0 ? (
                <p className="text-muted-foreground">No tracked Gemini requests yet.</p>
              ) : (
                data.featureBreakdown.map((f) => (
                  <div key={f.feature} className="flex items-center justify-between border-b border-border/50 pb-1.5 gap-2">
                    <span className="font-medium truncate">{FEATURE_META[f.feature]?.label || f.feature}</span>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] tabular-nums text-muted-foreground">
                      <span>{f.total} req</span>
                      <span>· {f.avgDurationMs}ms</span>
                      {f.error > 0 && <Badge variant="destructive" className="text-[9.5px] px-1 py-0">{f.error} err</Badge>}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">API Error Categories</CardTitle>
              <CardDescription className="text-xs">Timeout, quota, rate-limit, and provider errors</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {data.errorBreakdown.length === 0 ? (
                <div className="flex items-center gap-2 text-emerald-600 py-4">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                  <span>Zero Gemini API or quota errors logged.</span>
                </div>
              ) : (
                data.errorBreakdown.map((errRow) => (
                  <div key={errRow.errorCategory} className="flex items-center justify-between border-b border-border/50 pb-1.5 gap-2">
                    <span className="font-mono text-[11px] text-destructive truncate">{errRow.errorCategory}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {errRow.count}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      <Tabs defaultValue="history" className="space-y-4">
        <TabsList className="grid w-full max-w-xl grid-cols-3">
          <TabsTrigger value="history">Usage History ({data?.pagination.total ?? 0})</TabsTrigger>
          <TabsTrigger value="controls">Quotas &amp; Controls</TabsTrigger>
          <TabsTrigger value="users">Per-User Limits ({data?.userOverrides.length ?? 0})</TabsTrigger>
        </TabsList>

        {/* TAB 1: USAGE HISTORY */}
        <TabsContent value="history" className="mt-0">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-4 space-y-3">
              <div>
                <CardTitle className="text-base">AI Request Telemetry History</CardTitle>
                <CardDescription>
                  Auditable metadata log (no prompts, resume text, or API keys stored).
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
                <div className="relative lg:col-span-2">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
                  <Input
                    placeholder="Search user email, model, or error…"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="pl-8 h-9 text-xs"
                  />
                </div>

                <select
                  aria-label="Filter by AI feature"
                  value={featureFilter}
                  onChange={(e) => {
                    setFeatureFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="all">All features</option>
                  {Object.entries(FEATURE_META).map(([k, meta]) => (
                    <option key={k} value={k}>
                      {meta.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="all">All statuses</option>
                  <option value="success">Success</option>
                  <option value="error">Error</option>
                  <option value="blocked">Blocked (Quota/Policy)</option>
                </select>

                <Input
                  type="date"
                  aria-label="From date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 text-xs px-2"
                />
                <Input
                  type="date"
                  aria-label="To date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 text-xs px-2"
                />
              </div>

              {errorCatFilter !== "all" && (
                <div className="flex items-center gap-2 text-xs">
                  <span>Error filter: <code>{errorCatFilter}</code></span>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setErrorCatFilter("all")}>
                    Reset
                  </Button>
                </div>
              )}
            </CardHeader>

            <CardContent>
              {loading && !data ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                </div>
              ) : !data || data.history.length === 0 ? (
                <EmptyState
                  icon={Bot}
                  title="No AI request logs match filters"
                  description="AI request telemetry appears automatically as users run Gemini-powered resume or portfolio tools."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border/75">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground border-b border-border/75">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">User</th>
                        <th className="py-2.5 px-3 font-medium">Feature</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-3 font-medium">Model</th>
                        <th className="py-2.5 px-3 font-medium text-right">Tokens</th>
                        <th className="py-2.5 px-3 font-medium text-right">Duration</th>
                        <th className="py-2.5 px-3 font-medium">Error Category</th>
                        <th className="py-2.5 px-3 font-medium">Timestamp</th>
                        <th className="py-2.5 px-3 font-medium text-right">Limit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {data.history.map((row) => (
                        <tr key={row.id} className="hover:bg-muted/25 transition-colors">
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {row.user ? (
                              <Link to={`/admin/users/${row.user.id}`} className="text-primary hover:underline">
                                {row.user.email}
                              </Link>
                            ) : (
                              <span className="text-muted-foreground">System / Guest</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <Badge variant="outline" className="text-[10px]">
                              {FEATURE_META[row.feature]?.label || row.feature}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {row.status === "success" ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                              >
                                Success
                              </Badge>
                            ) : row.status === "blocked" ? (
                              <Badge variant="secondary" className="text-[10px]">
                                Blocked
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[10px]">
                                Error
                              </Badge>
                            )}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px]">{row.model}</td>
                          <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                            {row.tokensExposed && row.totalTokens !== null ? (
                              <span title={`Prompt: ${row.promptTokens ?? "?"} · Output: ${row.completionTokens ?? "?"}`}>
                                {row.totalTokens.toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">Not exposed</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                            {row.durationMs} ms
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-destructive">
                            {row.errorCategory || "—"}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground tabular-nums">
                            {new Date(row.createdAt).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            {canManage && row.user && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                title={`Set AI limits for ${row.user.email}`}
                                aria-label={`Set AI limits for ${row.user.email}`}
                                onClick={() =>
                                  setLimitTarget({
                                    id: row.user!.id,
                                    name: row.user!.name,
                                    email: row.user!.email,
                                    dailyLimit: "",
                                    monthlyLimit: "",
                                    isAiBlocked: false,
                                    note: "",
                                  })
                                }
                              >
                                <UserCog className="h-3.5 w-3.5" aria-hidden />
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {data && data.pagination.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} logs)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={data.pagination.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={data.pagination.page >= data.pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: QUOTAS, MODEL & FEATURE CONTROLS */}
        <TabsContent value="controls" className="mt-0">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sliders className="h-4 w-4 text-primary" aria-hidden />
                Global AI Policy, Quotas &amp; Model Selection
              </CardTitle>
              <CardDescription>
                Changes take effect immediately across all Gemini endpoints. Leave limit fields blank for unlimited usage.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveConfig} className="space-y-6">
                {/* Model selection */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ai-active-model">Active Gemini Model Identifier</Label>
                    <select
                      id="ai-active-model"
                      disabled={!canManage}
                      value={activeModel}
                      onChange={(e) => setActiveModel(e.target.value)}
                      className="h-9 w-full rounded-md border bg-background px-2.5 text-xs font-mono"
                    >
                      {Array.from(
                        new Set([...(data?.provider.supportedModels || ["gemini-2.5-flash"]), activeModel]),
                      ).map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="ai-rate-limit">Per-User Rate Limit (requests / min)</Label>
                    <Input
                      id="ai-rate-limit"
                      type="number"
                      min={1}
                      max={500}
                      disabled={!canManage}
                      value={perUserRateLimit}
                      onChange={(e) => setPerUserRateLimit(e.target.value)}
                    />
                  </div>
                </div>

                {/* Global & default per-user limits */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="global-daily-limit">Global Daily Quota</Label>
                    <Input
                      id="global-daily-limit"
                      type="number"
                      min={0}
                      disabled={!canManage}
                      placeholder="Unlimited"
                      value={globalDailyLimit}
                      onChange={(e) => setGlobalDailyLimit(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="global-monthly-limit">Global Monthly Quota</Label>
                    <Input
                      id="global-monthly-limit"
                      type="number"
                      min={0}
                      disabled={!canManage}
                      placeholder="Unlimited"
                      value={globalMonthlyLimit}
                      onChange={(e) => setGlobalMonthlyLimit(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="user-daily-default">Default User Daily Limit</Label>
                    <Input
                      id="user-daily-default"
                      type="number"
                      min={0}
                      disabled={!canManage}
                      placeholder="Unlimited"
                      value={defaultUserDailyLimit}
                      onChange={(e) => setDefaultUserDailyLimit(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="user-monthly-default">Default User Monthly Limit</Label>
                    <Input
                      id="user-monthly-default"
                      type="number"
                      min={0}
                      disabled={!canManage}
                      placeholder="Unlimited"
                      value={defaultUserMonthlyLimit}
                      onChange={(e) => setDefaultUserMonthlyLimit(e.target.value)}
                    />
                  </div>
                </div>

                {/* Feature Toggles */}
                <div className="space-y-3">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    AI Feature Enable / Disable Controls
                  </Label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {CONTROLLABLE_FEATURES.map((featKey) => {
                      const enabled = enabledFeatures[featKey] !== false;
                      return (
                        <label
                          key={featKey}
                          className="flex items-start justify-between gap-3 rounded-lg border border-border/75 p-3 cursor-pointer hover:bg-muted/20"
                        >
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold block">{FEATURE_META[featKey].label}</span>
                            <span className="text-[11px] text-muted-foreground block">
                              {FEATURE_META[featKey].desc}
                            </span>
                          </div>
                          <input
                            type="checkbox"
                            disabled={!canManage}
                            checked={enabled}
                            onChange={(e) =>
                              setEnabledFeatures((prev) => ({ ...prev, [featKey]: e.target.checked }))
                            }
                            aria-label={`Toggle ${FEATURE_META[featKey].label}`}
                            className="mt-0.5 h-4 w-4"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                {canManage && (
                  <div className="flex justify-end">
                    <Button type="submit" disabled={savingConfig}>
                      {savingConfig ? (
                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <Save className="mr-1.5 h-4 w-4" aria-hidden />
                      )}
                      Save AI Controls
                    </Button>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: PER-USER AI LIMITS */}
        <TabsContent value="users" className="mt-0 space-y-4">
          {canManage && (
            <Card className="border-border/75 shadow-2xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Assign Per-User AI Limit or Access Block</CardTitle>
                <CardDescription>Search any registered user by name or email to set custom quotas.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative max-w-md">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
                  <Input
                    placeholder="Find user by name or email…"
                    value={userSearchTerm}
                    onChange={(e) => setUserSearchTerm(e.target.value)}
                    className="pl-8 h-9 text-xs"
                  />
                </div>
                {searchingUsers && <p className="text-xs text-muted-foreground">Searching users…</p>}
                {userResults.length > 0 && (
                  <ul className="divide-y rounded-lg border border-border/75 text-xs">
                    {userResults.map((u) => (
                      <li key={u.id} className="p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-medium block truncate">{u.name}</span>
                          <span className="text-muted-foreground block truncate">{u.email}</span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setLimitTarget({
                              id: u.id,
                              name: u.name,
                              email: u.email,
                              dailyLimit: "",
                              monthlyLimit: "",
                              isAiBlocked: false,
                              note: "",
                            })
                          }
                        >
                          Configure Limits
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Active Per-User Limit Overrides ({data?.userOverrides.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {!data || data.userOverrides.length === 0 ? (
                <EmptyState
                  icon={UserCog}
                  title="No custom per-user overrides"
                  description="All users currently inherit the global default daily/monthly AI limits."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border/75">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground border-b border-border/75">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">User</th>
                        <th className="py-2.5 px-3 font-medium text-right">Daily Limit</th>
                        <th className="py-2.5 px-3 font-medium text-right">Monthly Limit</th>
                        <th className="py-2.5 px-3 font-medium">Access</th>
                        <th className="py-2.5 px-3 font-medium">Note</th>
                        <th className="py-2.5 px-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {data.userOverrides.map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 px-3">
                            <Link to={`/admin/users/${u.id}`} className="font-medium text-primary hover:underline block">
                              {u.name}
                            </Link>
                            <span className="text-[11px] text-muted-foreground">{u.email}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            {u.aiLimits.dailyLimit !== null ? u.aiLimits.dailyLimit : "Default"}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            {u.aiLimits.monthlyLimit !== null ? u.aiLimits.monthlyLimit : "Default"}
                          </td>
                          <td className="py-2.5 px-3">
                            {u.aiLimits.isAiBlocked ? (
                              <Badge variant="destructive" className="text-[10px]">
                                <Ban className="mr-1 h-2.5 w-2.5" aria-hidden />
                                AI Blocked
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px]">Allowed</Badge>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-muted-foreground">{u.aiLimits.note || "—"}</td>
                          <td className="py-2.5 px-3 text-right">
                            {canManage && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  setLimitTarget({
                                    id: u.id,
                                    name: u.name,
                                    email: u.email,
                                    dailyLimit: u.aiLimits.dailyLimit !== null ? String(u.aiLimits.dailyLimit) : "",
                                    monthlyLimit: u.aiLimits.monthlyLimit !== null ? String(u.aiLimits.monthlyLimit) : "",
                                    isAiBlocked: u.aiLimits.isAiBlocked,
                                    note: u.aiLimits.note,
                                  })
                                }
                              >
                                Edit
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Per-User AI Limits Dialog */}
      <Dialog open={limitTarget !== null} onOpenChange={(o) => !o && setLimitTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Configure AI Quotas — {limitTarget?.name}</DialogTitle>
            <DialogDescription>
              Override daily/monthly Gemini limits for <strong>{limitTarget?.email}</strong>. Leave blank to inherit global defaults.
            </DialogDescription>
          </DialogHeader>
          {limitTarget && (
            <div className="space-y-3 py-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="user-limit-daily">Daily Limit</Label>
                  <Input
                    id="user-limit-daily"
                    type="number"
                    min={0}
                    placeholder="Default"
                    value={limitTarget.dailyLimit}
                    onChange={(e) => setLimitTarget({ ...limitTarget, dailyLimit: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="user-limit-monthly">Monthly Limit</Label>
                  <Input
                    id="user-limit-monthly"
                    type="number"
                    min={0}
                    placeholder="Default"
                    value={limitTarget.monthlyLimit}
                    onChange={(e) => setLimitTarget({ ...limitTarget, monthlyLimit: e.target.value })}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={limitTarget.isAiBlocked}
                  onChange={(e) => setLimitTarget({ ...limitTarget, isAiBlocked: e.target.checked })}
                />
                <span className="font-medium text-destructive">Block all AI requests for this user</span>
              </label>

              <div className="space-y-1.5">
                <Label htmlFor="user-limit-note">Admin Note (Optional)</Label>
                <Input
                  id="user-limit-note"
                  placeholder="Reason for custom limit or block"
                  value={limitTarget.note}
                  onChange={(e) => setLimitTarget({ ...limitTarget, note: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={savingUserLimit} onClick={() => setLimitTarget(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={savingUserLimit} onClick={() => void handleSaveUserLimits()}>
              {savingUserLimit && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
              Save User Limits
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
