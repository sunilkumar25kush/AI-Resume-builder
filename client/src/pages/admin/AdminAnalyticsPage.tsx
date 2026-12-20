import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  Activity,
  Bot,
  Calendar,
  CreditCard,
  Download,
  FileJson,
  FileText,
  Globe,
  Layers,
  Loader2,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";

import {
  adminApi,
  type AdminAnalyticsResponse,
  type AdminTimeSeriesPoint,
  type AnalyticsDatePreset,
  type AnalyticsDeltaMetric,
  type AnalyticsExportSection,
  type AnalyticsRecordType,
} from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminPageHeader, AdminStatCard } from "@/components/admin/AdminStatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/lib/toast";

const PRESETS: Array<{ value: AnalyticsDatePreset; label: string }> = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "custom", label: "Custom range" },
];

type ChartMetricKey = "userRegistrations" | "resumesGenerated" | "portfoliosGenerated" | "aiRequests";

const CHART_SERIES_META: Array<{ key: ChartMetricKey; label: string; color: string }> = [
  { key: "userRegistrations", label: "User Registrations", color: "#2563eb" },
  { key: "resumesGenerated", label: "Resumes Generated", color: "#10b981" },
  { key: "portfoliosGenerated", label: "Portfolios Generated", color: "#8b5cf6" },
  { key: "aiRequests", label: "Gemini AI Requests", color: "#f59e0b" },
];

function formatDeltaLabel(delta: AnalyticsDeltaMetric | undefined): string | undefined {
  if (!delta) return undefined;
  if (delta.changePercent === null) {
    return delta.previous === 0 ? "vs 0 prev" : undefined;
  }
  const sign = delta.changePercent > 0 ? "+" : "";
  return `${sign}${delta.changePercent}% vs prev (${delta.previous})`;
}

interface ComparisonSvgChartProps {
  title: string;
  current: AdminTimeSeriesPoint[];
  previous?: AdminTimeSeriesPoint[];
  accentHex: string;
  showComparison: boolean;
}

function ComparisonSvgChart({
  title,
  current,
  previous = [],
  accentHex,
  showComparison,
}: ComparisonSvgChartProps) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 640;
  const height = 190;
  const padX = 14;
  const padTop = 16;
  const padBottom = 22;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const maxVal = useMemo(() => {
    const vals = [...current.map((p) => p.count), ...(showComparison ? previous.map((p) => p.count) : [])];
    return Math.max(1, ...vals);
  }, [current, previous, showComparison]);

  const toCoords = useCallback(
    (series: AdminTimeSeriesPoint[]) => {
      if (!series.length) return [];
      const step = series.length > 1 ? plotW / (series.length - 1) : plotW;
      return series.map((p, idx) => ({
        ...p,
        idx,
        x: series.length > 1 ? padX + idx * step : padX + plotW / 2,
        y: padTop + plotH - (p.count / maxVal) * plotH,
      }));
    },
    [maxVal, plotH, plotW],
  );

  const curCoords = useMemo(() => toCoords(current), [current, toCoords]);
  const prevCoords = useMemo(() => (showComparison ? toCoords(previous) : []), [previous, showComparison, toCoords]);

  const curLine = useMemo(() => {
    if (!curCoords.length) return "";
    if (curCoords.length === 1) return `M ${curCoords[0].x} ${curCoords[0].y}`;
    return curCoords.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  }, [curCoords]);

  const curArea = useMemo(() => {
    if (!curCoords.length) return "";
    const baseline = padTop + plotH;
    return `${curLine} L ${curCoords[curCoords.length - 1].x.toFixed(1)} ${baseline} L ${curCoords[0].x.toFixed(1)} ${baseline} Z`;
  }, [curCoords, curLine, plotH]);

  const prevLine = useMemo(() => {
    if (!prevCoords.length) return "";
    if (prevCoords.length === 1) return `M ${prevCoords[0].x} ${prevCoords[0].y}`;
    return prevCoords.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  }, [prevCoords]);

  const activeCur = hoverIdx !== null ? curCoords[hoverIdx] : curCoords[curCoords.length - 1];
  const activePrev = hoverIdx !== null ? prevCoords[hoverIdx] : prevCoords[prevCoords.length - 1];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          {activeCur ? (
            <span>
              <strong className="text-foreground">{activeCur.label}</strong>:{" "}
              <strong className="text-foreground tabular-nums">{activeCur.count}</strong>
              {showComparison && activePrev && (
                <span className="ml-2 text-muted-foreground">
                  (prev <span className="tabular-nums">{activePrev.count}</span> on {activePrev.label})
                </span>
              )}
            </span>
          ) : (
            <span>{title}</span>
          )}
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accentHex }} />
            Current Period
          </span>
          {showComparison && prevCoords.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t-2 border-dashed border-muted-foreground" />
              Previous Period
            </span>
          )}
        </div>
      </div>

      {curCoords.length === 0 ? (
        <div className="flex h-44 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
          No database points in selected range
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-44 w-full overflow-visible"
          role="img"
          aria-label={`${title} comparison chart`}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentHex} stopOpacity="0.26" />
              <stop offset="100%" stopColor={accentHex} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((r) => {
            const gy = padTop + plotH * r;
            return (
              <line
                key={r}
                x1={padX}
                x2={width - padX}
                y1={gy}
                y2={gy}
                stroke="currentColor"
                className="text-border/70"
                strokeDasharray={r < 1 ? "3 3" : undefined}
                strokeWidth="1"
              />
            );
          })}

          {showComparison && prevLine && (
            <path
              d={prevLine}
              fill="none"
              stroke="currentColor"
              className="text-muted-foreground/60"
              strokeDasharray="4 4"
              strokeWidth="1.75"
            />
          )}

          <path d={curArea} fill={`url(#${gradId})`} />
          <path d={curLine} fill="none" stroke={accentHex} strokeWidth="2.25" strokeLinecap="round" />

          {curCoords.map((pt, idx) => (
            <g key={pt.date} onMouseEnter={() => setHoverIdx(idx)}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoverIdx === idx ? 4.5 : 2.5}
                fill={accentHex}
                className="transition-all"
              />
              <rect
                x={pt.x - Math.max(4, plotW / Math.max(1, curCoords.length) / 2)}
                y={0}
                width={Math.max(8, plotW / Math.max(1, curCoords.length))}
                height={height}
                fill="transparent"
              />
            </g>
          ))}

          {curCoords.length > 0 && (
            <>
              <text x={padX} y={height - 4} fontSize="10" fill="currentColor" className="text-muted-foreground">
                {curCoords[0].label}
              </text>
              <text
                x={width - padX}
                y={height - 4}
                textAnchor="end"
                fontSize="10"
                fill="currentColor"
                className="text-muted-foreground"
              >
                {curCoords[curCoords.length - 1].label}
              </text>
            </>
          )}
        </svg>
      )}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [preset, setPreset] = useState<AnalyticsDatePreset>("30d");
  const [customFrom, setCustomFrom] = useState<string>(() => {
    const d = new Date(Date.now() - 14 * 86400_000);
    return d.toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [compare, setCompare] = useState<boolean>(true);
  const [activeChartKey, setActiveChartKey] = useState<ChartMetricKey>("userRegistrations");
  const [recordType, setRecordType] = useState<AnalyticsRecordType>("users");
  const [page, setPage] = useState(1);

  const [exportSection, setExportSection] = useState<AnalyticsExportSection>("summary");
  const [exporting, setExporting] = useState(false);

  const [data, setData] = useState<AdminAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    if (preset === "custom" && (!customFrom || !customTo)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAnalytics({
        preset,
        fromDate: preset === "custom" ? customFrom : undefined,
        toDate: preset === "custom" ? customTo : undefined,
        compare,
        recordType,
        page,
        limit: 15,
      });
      setData(res);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [preset, customFrom, customTo, compare, recordType, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadAnalytics();
    }, 180);
    return () => clearTimeout(t);
  }, [loadAnalytics]);

  const handleDownloadReport = async (format: "csv" | "json") => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await adminApi.exportAnalyticsReport({
        preset,
        fromDate: preset === "custom" ? customFrom : undefined,
        toDate: preset === "custom" ? customTo : undefined,
        section: exportSection,
        format,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `resumebuddy-analytics-${exportSection}-${new Date().toISOString().slice(0, 10)}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${exportSection} ${format.toUpperCase()} report`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const chartMeta = CHART_SERIES_META.find((c) => c.key === activeChartKey) || CHART_SERIES_META[0];
  const deltas = data?.comparison?.deltas;

  return (
    <div className="space-y-6 pb-8">
      <AdminPageHeader
        title="Analytics & Reporting"
        description="Real-time metrics calculated from MongoDB records across Users, Product workflows, Gemini AI usage, and Subscriptions."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Report dataset to export"
              value={exportSection}
              onChange={(e) => setExportSection(e.target.value as AnalyticsExportSection)}
              className="h-8 rounded-md border bg-background px-2 text-xs"
            >
              <option value="summary">Full Summary Report</option>
              <option value="users">Users Dataset</option>
              <option value="templates">Popular Templates</option>
              <option value="features">Feature Usage</option>
              <option value="ai_requests">AI Requests</option>
              <option value="subscriptions">Subscriptions</option>
              <option value="transactions">Payment Transactions</option>
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={exporting}
              onClick={() => void handleDownloadReport("csv")}
            >
              {exporting ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              )}
              Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={exporting}
              onClick={() => void handleDownloadReport("json")}
            >
              <FileJson className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              JSON
            </Button>
          </div>
        }
      />

      {/* Date Filter & Period Comparison Bar */}
      <Card className="border-border/75 shadow-2xs">
        <CardContent className="p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Calendar className="h-4 w-4 text-muted-foreground mr-1" aria-hidden />
            {PRESETS.map((p) => (
              <Button
                key={p.value}
                type="button"
                size="sm"
                variant={preset === p.value ? "default" : "outline"}
                onClick={() => {
                  setPreset(p.value);
                  setPage(1);
                }}
                className="h-7 text-xs px-2.5"
              >
                {p.label}
              </Button>
            ))}

            {preset === "custom" && (
              <div className="flex flex-wrap items-center gap-2 ml-2">
                <Input
                  type="date"
                  aria-label="Custom range start date"
                  value={customFrom}
                  onChange={(e) => {
                    setCustomFrom(e.target.value);
                    setPage(1);
                  }}
                  className="h-7 w-36 text-xs"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="date"
                  aria-label="Custom range end date"
                  value={customTo}
                  onChange={(e) => {
                    setCustomTo(e.target.value);
                    setPage(1);
                  }}
                  className="h-7 w-36 text-xs"
                />
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              id="analytics-compare-toggle"
              type="checkbox"
              checked={compare}
              onChange={(e) => setCompare(e.target.checked)}
            />
            <span>Compare to previous period</span>
          </label>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* Top Cross-Domain KPI Strip */}
      {loading && !data ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            label="New Registrations"
            value={data.userAnalytics.newRegistrations}
            sublabel={formatDeltaLabel(deltas?.newRegistrations) || `${data.userAnalytics.totalUsers} total users`}
            icon={Users}
            tone="blue"
          />
          <AdminStatCard
            label="Resumes & Portfolios"
            value={data.productAnalytics.resumesGenerated + data.productAnalytics.portfoliosGenerated}
            sublabel={`${data.productAnalytics.resumesGenerated} resumes · ${data.productAnalytics.portfoliosGenerated} portfolios`}
            icon={FileText}
            tone="emerald"
          />
          <AdminStatCard
            label="Gemini AI Requests"
            value={data.aiAnalytics.totalGeminiRequests}
            sublabel={formatDeltaLabel(deltas?.aiTotalRequests) || `${data.aiAnalytics.errorRatePercent}% error rate`}
            icon={Bot}
            tone="violet"
          />
          <AdminStatCard
            label="Active Retention Cohort"
            displayText={
              data.userAnalytics.retention.retentionRatePercent !== null
                ? `${data.userAnalytics.retention.retentionRatePercent}%`
                : "N/A"
            }
            sublabel={
              data.userAnalytics.retention.eligibleCohortCount > 0
                ? `${data.userAnalytics.retention.retainedCount} / ${data.userAnalytics.retention.eligibleCohortCount} prior users active`
                : "No prior cohort in range"
            }
            icon={UserCheck}
            tone="amber"
          />
        </div>
      ) : null}

      {/* Interactive Multi-Series Trend & Comparison Chart */}
      {data && (
        <Card className="border-border/75 shadow-2xs">
          <CardHeader className="pb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" aria-hidden />
                Interactive Activity &amp; Comparison Chart
              </CardTitle>
              <CardDescription>
                Window: {new Date(data.period.fromIso).toLocaleDateString()} –{" "}
                {new Date(data.period.toIso).toLocaleDateString()} ({data.period.dayCount} day window)
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CHART_SERIES_META.map((s) => (
                <Button
                  key={s.key}
                  type="button"
                  size="sm"
                  variant={activeChartKey === s.key ? "default" : "outline"}
                  onClick={() => setActiveChartKey(s.key)}
                  className="h-7 text-xs px-2.5"
                >
                  {s.label}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <ComparisonSvgChart
              title={chartMeta.label}
              current={data.charts[activeChartKey]}
              previous={data.comparison?.series[activeChartKey]}
              accentHex={chartMeta.color}
              showComparison={Boolean(compare && data.comparison)}
            />
          </CardContent>
        </Card>
      )}

      {/* 4 Detailed Analytics Pillars */}
      {data && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* 1. USER ANALYTICS */}
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" aria-hidden />
                User Analytics
              </CardTitle>
              <CardDescription>Registrations, retention cohorts, activity, and account suspensions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">Total Users</span>
                  <strong className="text-base tabular-nums">{data.userAnalytics.totalUsers}</strong>
                </div>
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">Active in Period</span>
                  <strong className="text-base tabular-nums">{data.userAnalytics.activeUsersInPeriod}</strong>
                </div>
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">Suspensions</span>
                  <strong className="text-base tabular-nums text-destructive">
                    {data.userAnalytics.totalSuspendedUsers}
                  </strong>
                  <span className="block text-[10px] text-muted-foreground">
                    +{data.userAnalytics.suspensionsInPeriod} in period
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-semibold text-muted-foreground uppercase text-[10px]">
                  Registered Accounts by Role
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {data.userAnalytics.usersByRole.map((r) => (
                    <Badge key={r.role} variant="secondary" className="text-[11px]">
                      {r.role}: {r.count}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2. PRODUCT ANALYTICS */}
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Layers className="h-4 w-4 text-emerald-600" aria-hidden />
                Product Analytics
              </CardTitle>
              <CardDescription>Template popularity, feature usage, ATS scans, and generation reliability</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">Success Rate</span>
                  <strong className="text-base tabular-nums">
                    {data.productAnalytics.generationSuccessRate.successRatePercent !== null
                      ? `${data.productAnalytics.generationSuccessRate.successRatePercent}%`
                      : "N/A"}
                  </strong>
                </div>
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">ATS Scans</span>
                  <strong className="text-base tabular-nums">{data.productAnalytics.atsScansInPeriod}</strong>
                </div>
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">Avg ATS Score</span>
                  <strong className="text-base tabular-nums">
                    {data.productAnalytics.averageAtsScore !== null
                      ? `${data.productAnalytics.averageAtsScore}/100`
                      : "N/A"}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="font-semibold text-muted-foreground uppercase text-[10px]">
                    Top Resume Templates
                  </span>
                  {data.productAnalytics.mostPopularTemplates.resume.length === 0 ? (
                    <p className="text-muted-foreground">No resumes generated in period</p>
                  ) : (
                    <ul className="space-y-1">
                      {data.productAnalytics.mostPopularTemplates.resume.slice(0, 4).map((t) => (
                        <li key={t.slug} className="flex justify-between gap-2">
                          <span className="font-mono truncate">{t.slug}</span>
                          <span className="font-semibold tabular-nums">{t.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-muted-foreground uppercase text-[10px]">
                    Top Portfolio Templates
                  </span>
                  {data.productAnalytics.mostPopularTemplates.portfolio.length === 0 ? (
                    <p className="text-muted-foreground">No portfolios generated in period</p>
                  ) : (
                    <ul className="space-y-1">
                      {data.productAnalytics.mostPopularTemplates.portfolio.slice(0, 4).map((t) => (
                        <li key={t.slug} className="flex justify-between gap-2">
                          <span className="font-mono truncate">{t.slug}</span>
                          <span className="font-semibold tabular-nums">{t.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {data.productAnalytics.mostUsedFeatures.length > 0 && (
                <div className="space-y-1 pt-2 border-t">
                  <span className="font-semibold text-muted-foreground uppercase text-[10px]">
                    Most Used Tracked Features
                  </span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {data.productAnalytics.mostUsedFeatures.slice(0, 6).map((f) => (
                      <Badge key={f.operation} variant="outline" className="text-[10.5px]">
                        {f.operation}: {f.total}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. AI ANALYTICS */}
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Bot className="h-4 w-4 text-violet-600" aria-hidden />
                AI Analytics (Gemini)
              </CardTitle>
              <CardDescription>Request volume, feature breakdown, failures, and provider token metadata</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">Success</span>
                  <strong className="text-base text-emerald-600 tabular-nums">
                    {data.aiAnalytics.successfulRequests}
                  </strong>
                </div>
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">Failed</span>
                  <strong className="text-base text-destructive tabular-nums">
                    {data.aiAnalytics.failedRequests}
                  </strong>
                </div>
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">Avg Latency</span>
                  <strong className="text-base tabular-nums">{data.aiAnalytics.averageResponseMs} ms</strong>
                </div>
                <div className="rounded-lg border p-2.5">
                  <span className="text-muted-foreground block">Tokens Reported</span>
                  <strong className="text-base tabular-nums">
                    {data.aiAnalytics.tokenUsage.totalTokens !== null
                      ? data.aiAnalytics.tokenUsage.totalTokens.toLocaleString()
                      : "Not exposed"}
                  </strong>
                </div>
              </div>

              {data.aiAnalytics.featureUsage.length === 0 ? (
                <p className="text-muted-foreground">No Gemini requests tracked in this window.</p>
              ) : (
                <div className="space-y-1.5">
                  {data.aiAnalytics.featureUsage.map((f) => (
                    <div key={f.feature} className="flex items-center justify-between border-b border-border/50 pb-1">
                      <span className="font-mono">{f.feature}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {f.total} total · {f.failed} err · {f.avgDurationMs}ms
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 4. BUSINESS ANALYTICS */}
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-amber-600" aria-hidden />
                Business &amp; Subscription Analytics
              </CardTitle>
              <CardDescription>
                {data.businessAnalytics.gatewayLabel} · Real database subscription &amp; payment counts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium">
                    Free vs Premium Users ({data.businessAnalytics.freeVsPremiumUsers.freeUsers} Free /{" "}
                    {data.businessAnalytics.freeVsPremiumUsers.premiumUsers} Premium)
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {data.businessAnalytics.freeVsPremiumUsers.premiumPercent}% paid tier
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted flex">
                  <div
                    className="bg-blue-500 h-full transition-all"
                    style={{ width: `${data.businessAnalytics.freeVsPremiumUsers.freePercent}%` }}
                  />
                  <div
                    className="bg-emerald-500 h-full transition-all"
                    style={{ width: `${data.businessAnalytics.freeVsPremiumUsers.premiumPercent}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border p-2">
                  <span className="text-muted-foreground block">Active Subs</span>
                  <strong className="text-sm tabular-nums">
                    {data.businessAnalytics.subscriptionStats.active +
                      data.businessAnalytics.subscriptionStats.trialing}
                  </strong>
                </div>
                <div className="rounded-lg border p-2">
                  <span className="text-muted-foreground block">Canceled / Expired</span>
                  <strong className="text-sm tabular-nums">
                    {data.businessAnalytics.subscriptionStats.canceled +
                      data.businessAnalytics.subscriptionStats.expired}
                  </strong>
                </div>
                <div className="rounded-lg border p-2">
                  <span className="text-muted-foreground block">Failed Payments</span>
                  <strong className="text-sm text-destructive tabular-nums">
                    {data.businessAnalytics.revenue.failedPaymentsInPeriod}
                  </strong>
                </div>
              </div>

              <div className="rounded-lg border bg-muted/25 p-3">
                <span className="font-semibold block mb-1">Period Revenue (Real Payment Records)</span>
                {data.businessAnalytics.revenue.hasRealPayments ? (
                  <div className="flex flex-wrap gap-3">
                    {data.businessAnalytics.revenue.byCurrency.map((c) => (
                      <Badge key={c.currency} variant="default" className="text-xs">
                        {c.currency} {(c.amountCents / 100).toFixed(2)} ({c.transactionCount} tx)
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">
                    No live payment transactions recorded in this date range.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Paginated Detailed Records Explorer */}
      {data && (
        <Card className="border-border/75 shadow-2xs">
          <CardHeader className="pb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" aria-hidden />
                Detailed Period Records ({data.recordsPagination.total})
              </CardTitle>
              <CardDescription>
                Inspect individual underlying events contributing to the selected timeframe.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "users", label: "Users", icon: Users },
                  { id: "generations", label: "Generations", icon: FileText },
                  { id: "ai_requests", label: "AI Requests", icon: Bot },
                  { id: "subscriptions", label: "Subscriptions", icon: Globe },
                  { id: "transactions", label: "Payments", icon: ShieldAlert },
                ] as const
              ).map((tab) => (
                <Button
                  key={tab.id}
                  type="button"
                  size="sm"
                  variant={recordType === tab.id ? "default" : "outline"}
                  onClick={() => {
                    setRecordType(tab.id);
                    setPage(1);
                  }}
                  className="h-7 text-xs px-2.5"
                >
                  {tab.label}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {data.records.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No records in selected range"
                description={`No "${recordType.replace("_", " ")}" events matched the selected date range.`}
              />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border/75">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/40 text-muted-foreground border-b border-border/75">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Event / Record</th>
                      <th className="py-2.5 px-3 font-medium">Account</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 px-3 font-medium">Details</th>
                      <th className="py-2.5 px-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {data.records.map((rec) => (
                      <tr key={rec.id} className="hover:bg-muted/20">
                        <td className="py-2.5 px-3 font-medium">{rec.primary}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{rec.secondary}</td>
                        <td className="py-2.5 px-3">
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {rec.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground">{rec.meta}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground tabular-nums">
                          {new Date(rec.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {data.recordsPagination.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Page {data.recordsPagination.page} of {data.recordsPagination.totalPages} (
                  {data.recordsPagination.total} total)
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page >= data.recordsPagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
