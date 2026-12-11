import { useEffect, useMemo } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  Clock,
  FileText,
  Gauge,
  GitPullRequest,
  Globe,
  History,
  ScanSearch,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBillingStore } from "@/stores/billing";
import { useGithubReadmeStore } from "@/stores/githubReadme";
import { useJdsStore } from "@/stores/jds";
import { useOptimizationsStore } from "@/stores/optimizations";
import { usePortfoliosStore } from "@/stores/portfolios";
import { useResumesStore } from "@/stores/resumes";

function formatTimestamp(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function UsageAnalyticsPage() {
  const { items: resumes, fetch: fetchResumes } = useResumesStore();
  const { items: optimizations, fetch: fetchOptimizations } = useOptimizationsStore();
  const { items: jds, fetch: fetchJds } = useJdsStore();
  const { items: portfolios, fetch: fetchPortfolios } = usePortfoliosStore();
  const { items: readmes, fetch: fetchReadmes } = useGithubReadmeStore();
  const {
    status: billingStatus,
    transactions,
    transactionsLoading,
    fetchStatus: fetchBillingStatus,
    fetchTransactions,
  } = useBillingStore();

  useEffect(() => {
    void fetchResumes();
    void fetchOptimizations();
    void fetchJds();
    void fetchPortfolios();
    void fetchReadmes();
    void fetchBillingStatus();
    void fetchTransactions();
  }, [fetchResumes, fetchOptimizations, fetchJds, fetchPortfolios, fetchReadmes, fetchBillingStatus, fetchTransactions]);

  const tailoredCount = useMemo(
    () => resumes.filter((r) => (r.aiChanges?.length ?? 0) > 0).length,
    [resumes],
  );

  const averageAtsScore = useMemo(() => {
    if (optimizations.length === 0) return null;
    const total = optimizations.reduce((sum, item) => sum + (item.result?.atsScore ?? 0), 0);
    return Math.round(total / optimizations.length);
  }, [optimizations]);

  const publishedPortfolios = useMemo(
    () => portfolios.filter((p) => p.status === "published").length,
    [portfolios],
  );

  const metrics = [
    {
      label: "Resumes Saved",
      value: String(resumes.length),
      hint: `${tailoredCount} AI-tailored`,
      icon: FileText,
      href: "/resumes",
    },
    {
      label: "ATS & AI Analyses",
      value: String(optimizations.length),
      hint: averageAtsScore !== null ? `Avg ATS score: ${averageAtsScore}/100` : "No analyses run yet",
      icon: Gauge,
      href: "/intelligence",
    },
    {
      label: "Parsed Job Descriptions",
      value: String(jds.length),
      hint: "Target role benchmarks",
      icon: ScanSearch,
      href: "/jds",
    },
    {
      label: "Portfolios",
      value: String(portfolios.length),
      hint: `${publishedPortfolios} published live`,
      icon: Globe,
      href: "/portfolios",
    },
    {
      label: "GitHub READMEs",
      value: String(readmes.length),
      hint: "Profile showcases",
      icon: GitPullRequest,
      href: "/github-readme",
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Usage &amp; Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Live workspace activity, server-verified credit ledger, and resource counts.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link to="/plans">View Plans &amp; Policy</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map(({ label, value, hint, icon: Icon, href }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <Icon className="h-4 w-4 text-primary" aria-hidden />
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-3xl font-bold tracking-tight">{value}</p>
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{hint}</span>
                <Link to={href} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  Open <ArrowRight className="h-3 w-3" aria-hidden />
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Configured Plan &amp; Credits</CardTitle>
            <Sparkles className="h-4 w-4 text-primary" aria-hidden />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="default">{billingStatus?.planName ?? "Free Plan (Open Access)"}</Badge>
            </div>
            <CardDescription className="text-xs">
              Available: {billingStatus?.availableCreditsLabel ?? "Not configured"} · Used:{" "}
              {billingStatus?.usedCreditsLabel ?? "0 credits"}
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* Transaction History / Audit Ledger */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4 text-primary" aria-hidden />
            Operation &amp; Credit History
          </CardTitle>
          <CardDescription>
            Idempotent backend audit log — retries and cached AI hits never create duplicate deductions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactionsLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : transactions.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No recorded operations yet. Create, analyze, or export a resume to see your activity log.
            </p>
          ) : (
            <div className="divide-y rounded-xl border">
              {transactions.map((tx) => (
                <div
                  key={tx._id}
                  className="flex flex-col gap-1.5 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">
                        {tx.operation.replace(/_/g, " ")}
                      </span>
                      <Badge
                        variant={tx.status === "cached" ? "secondary" : "outline"}
                        className="text-[10px]"
                      >
                        {tx.status}
                      </Badge>
                    </div>
                    <p className="truncate text-muted-foreground">{tx.description}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-muted-foreground">
                    <span className="font-mono font-medium text-foreground">
                      {tx.creditsCharged} cr
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden />
                      {formatTimestamp(tx.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
