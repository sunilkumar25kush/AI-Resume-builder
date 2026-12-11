import { useEffect } from "react";
import { Link } from "react-router";
import { AlertCircle, CheckCircle2, CreditCard, Info, RefreshCw, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBillingStore } from "@/stores/billing";

export default function PlansPage() {
  const { status, loading, error, fetchStatus } = useBillingStore();

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Plans &amp; Usage Policy</h1>
          <p className="text-sm text-muted-foreground">
            Server-verified subscription state, credit allowances, and feature-level pricing across your workspace.
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
          <Link to="/usage">View Usage &amp; Activity</Link>
        </Button>
      </div>

      {loading && !status ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      ) : error && !status ? (
        <Card role="alert" className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <AlertCircle className="h-7 w-7 text-destructive" aria-hidden />
            <div className="space-y-1">
              <p className="text-sm font-medium">Unable to load billing configuration</p>
              <p className="text-xs text-muted-foreground">{error}</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => void fetchStatus(true)}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : status ? (
        <>
          {/* Current Account Plan & Credits Strip */}
          <Card className="border-primary/30 bg-primary/[0.02]">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CreditCard className="h-4 w-4 text-primary" aria-hidden />
                  Current Account Status
                </CardTitle>
                <Badge variant={status.billingConfigured ? "default" : "secondary"}>
                  {status.billingConfigured ? "Billing Enforced" : "Open Access (Billing Not Configured)"}
                </Badge>
              </div>
              <CardDescription>{status.policyNote}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border bg-background p-3.5">
                  <dt className="text-xs text-muted-foreground">Current Plan</dt>
                  <dd className="mt-1 font-semibold">{status.planName}</dd>
                </div>
                <div className="rounded-xl border bg-background p-3.5">
                  <dt className="text-xs text-muted-foreground">Available Credits</dt>
                  <dd className="mt-1 font-semibold">{status.availableCreditsLabel}</dd>
                </div>
                <div className="rounded-xl border bg-background p-3.5">
                  <dt className="text-xs text-muted-foreground">Used Credits</dt>
                  <dd className="mt-1 font-semibold">{status.usedCreditsLabel}</dd>
                </div>
                <div className="rounded-xl border bg-background p-3.5">
                  <dt className="text-xs text-muted-foreground">Remaining Usage</dt>
                  <dd className="mt-1 font-semibold">{status.remainingUsageLabel}</dd>
                </div>
              </dl>

              <div className="flex items-start gap-2.5 rounded-xl border bg-muted/40 p-3.5 text-xs text-muted-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <div className="space-y-1">
                  <p className="font-medium text-foreground">Configured Runtime Guardrails</p>
                  <p>
                    API Global Rate Limit: <strong>{status.rateLimits.global.max} requests / {status.rateLimits.global.windowMinutes} min</strong> · Auth Rate Limit: <strong>{status.rateLimits.auth.max} requests / {status.rateLimits.auth.windowMinutes} min</strong> · AI Rate Limit: <strong>{status.rateLimits.ai.max} requests / {status.rateLimits.ai.windowMinutes} min</strong> · Max File Upload: <strong>{status.storageLimits.maxFileSizeMb} MB</strong> ({status.storageLimits.allowedTypes.join(" / ")}).
                  </p>
                  {!status.billingConfigured && (
                    <p>
                      Paid subscription checkout, monetary pricing, and monthly credit quotas are not configured in this project — no fake prices or payment prompts are shown.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Feature-Level Pricing & Export Transparency Matrix */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
                Feature-Level Pricing &amp; Export Transparency
              </CardTitle>
              <CardDescription>
                Exact credit requirements and export rules for every core workflow. Completed work is always preserved.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-0">
              <div className="divide-y">
                {status.features.map((feature) => (
                  <div
                    key={feature.id}
                    className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm text-foreground">{feature.label}</span>
                        <Badge
                          variant={feature.access === "free" ? "outline" : "default"}
                          className={
                            feature.access === "free"
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px]"
                              : "text-[11px]"
                          }
                        >
                          {feature.access === "free" ? "Free · 0 credits" : `${feature.creditsRequired} credits`}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{feature.whatYouReceive}</p>
                      <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden />
                        {feature.exportRestriction}
                      </p>
                    </div>

                    <div className="shrink-0 text-xs text-muted-foreground sm:text-right">
                      <span className="inline-block rounded-md border bg-muted/30 px-2.5 py-1">
                        {feature.rateLimit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
