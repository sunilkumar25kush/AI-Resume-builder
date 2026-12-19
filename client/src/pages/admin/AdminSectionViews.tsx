import { useEffect, useState } from "react";

import { adminApi } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ROLE_LABELS } from "@/constants/roles";
import { toast } from "@/lib/toast";
import type { UserRole } from "@/types";

export function AdminAiUsagePage() {
  const [data, setData] = useState<Awaited<ReturnType<typeof adminApi.getAiUsage>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getAiUsage().then(setData).catch((e) => toast.error(getApiErrorMessage(e))).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Usage &amp; Model Status</h1>
        <p className="text-sm text-muted-foreground">Live Gemini provider state and metered operation history (keys remain strictly server-side).</p>
      </div>
      {loading || !data ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card><CardHeader className="pb-2"><CardDescription>Gemini Status</CardDescription></CardHeader><CardContent><Badge variant={data.aiConfigured ? "default" : "destructive"}>{data.aiConfigured ? "Configured" : "Not Configured"}</Badge></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardDescription>Active Model</CardDescription></CardHeader><CardContent className="font-mono text-sm font-semibold">{data.activeModel}</CardContent></Card>
            <Card><CardHeader className="pb-2"><CardDescription>Total Optimization Runs</CardDescription></CardHeader><CardContent className="text-2xl font-bold">{data.optimizationCount}</CardContent></Card>
          </div>
          <Card>
            <CardHeader><CardTitle className="text-base">Recent Operations</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {data.recentTransactions.length === 0 ? (
                <p className="text-muted-foreground">No usage transactions recorded yet.</p>
              ) : (
                data.recentTransactions.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between border-b pb-2 gap-2">
                    <div>
                      <Badge variant="outline" className="mr-2 font-mono text-[11px]">{t.operation}</Badge>
                      <span>{t.userEmail}</span>
                    </div>
                    <span className="text-muted-foreground">{new Date(t.createdAt).toLocaleString()}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function AdminSubscriptionsPage() {
  const [data, setData] = useState<Awaited<ReturnType<typeof adminApi.getSubscriptions>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getSubscriptions().then(setData).catch((e) => toast.error(getApiErrorMessage(e))).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Subscriptions &amp; Pricing Matrix</h1>
        <p className="text-sm text-muted-foreground">Authoritative server billing configuration and feature entitlement rules.</p>
      </div>
      {loading || !data ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{data.planLabel}</CardTitle>
            <CardDescription>Total usage ledger entries: {data.totalTransactions}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {data.features.map((f) => (
              <div key={f.id} className="rounded-lg border p-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-sm">{f.label}</p>
                  <p className="text-muted-foreground">{f.whatYouReceive}</p>
                </div>
                <Badge variant="outline" className="self-start sm:self-center shrink-0">
                  {f.access.toUpperCase()} · {f.creditsRequired} credits
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export function AdminAnalyticsPage() {
  const [data, setData] = useState<Awaited<ReturnType<typeof adminApi.getAnalytics>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getAnalytics().then(setData).catch((e) => toast.error(getApiErrorMessage(e))).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Platform Analytics</h1>
        <p className="text-sm text-muted-foreground">Aggregated user distribution, 7-day growth, and real ATS scan statistics.</p>
      </div>
      {loading || !data ? (
        <Skeleton className="h-36 w-full" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card><CardHeader className="pb-2"><CardDescription>New Signups (7d)</CardDescription></CardHeader><CardContent className="text-2xl font-bold">{data.newUsersLast7Days}</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Average ATS Score</CardDescription></CardHeader><CardContent className="text-2xl font-bold">{data.averageAtsScore !== null ? `${data.averageAtsScore}/100` : "No scans yet"}</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Total ATS Scans</CardDescription></CardHeader><CardContent className="text-2xl font-bold">{data.totalAtsScans}</CardContent></Card>
          <Card className="sm:col-span-3">
            <CardHeader><CardTitle className="text-base">Accounts by Role</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              {data.usersByRole.map((r) => (
                <Badge key={r.role} variant="secondary" className="text-xs px-3 py-1">
                  {ROLE_LABELS[r.role as UserRole] || r.role}: {r.count}
                </Badge>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<Awaited<ReturnType<typeof adminApi.getSettings>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getSettings().then(setSettings).catch((e) => toast.error(getApiErrorMessage(e))).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Settings &amp; Security Policy</h1>
        <p className="text-sm text-muted-foreground">Read-only security configuration snapshot (no API keys or secrets exposed).</p>
      </div>
      {loading || !settings ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <Card>
          <CardHeader><CardTitle className="text-base">Runtime Configuration</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border p-3"><span className="text-muted-foreground">Environment:</span> <strong>{settings.nodeEnv}</strong></div>
            <div className="rounded-lg border p-3"><span className="text-muted-foreground">Require User Auth:</span> <strong>{String(settings.requireAuth)}</strong></div>
            <div className="rounded-lg border p-3"><span className="text-muted-foreground">Admin Lockout:</span> <strong>{settings.lockoutPolicy.MAX_FAILED_ATTEMPTS} failed attempts / {Math.round(settings.lockoutPolicy.LOCK_WINDOW_MS / 60000)}m</strong></div>
            <div className="rounded-lg border p-3"><span className="text-muted-foreground">Admin Login Rate Limit:</span> <strong>{settings.rateLimits.ADMIN_AUTH.max} req / {Math.round(settings.rateLimits.ADMIN_AUTH.windowMs / 60000)}m</strong></div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
