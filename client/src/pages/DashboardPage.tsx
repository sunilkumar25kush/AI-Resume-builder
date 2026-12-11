import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  GitPullRequest,
  Globe,
  Loader2,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

import { getApiErrorMessage } from "@/api/client";
import { resumesApi } from "@/api/resumes";
import { LiveAtsInsightsCard } from "@/components/dashboard/LiveAtsInsightsCard";
import { CreateResumeDialog } from "@/components/resumes/CreateResumeDialog";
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
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";
import { useBillingStore } from "@/stores/billing";
import { useJdsStore } from "@/stores/jds";
import { useOptimizationsStore } from "@/stores/optimizations";
import { usePortfoliosStore } from "@/stores/portfolios";
import { useResumesStore } from "@/stores/resumes";
import { getTemplate } from "@/templates/resumeTemplates";
import { exportResumePdf } from "@/utils/exportPdfClient";
import type { Optimization, Resume, ResumeTemplate } from "@/types";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatDate(value?: string): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const firstName = user?.name?.trim() ? user.name.trim().split(/\s+/)[0] : "there";

  const {
    items: resumes,
    loading: loadingResumes,
    error: resumesError,
    fetch: fetchResumes,
    prepend: prependResume,
    remove: removeResume,
  } = useResumesStore();
  const {
    items: optimizations,
    loading: loadingOptimizations,
    error: optimizationsError,
    fetch: fetchOptimizations,
  } = useOptimizationsStore();
  const { items: jds, fetch: fetchJds } = useJdsStore();
  const {
    items: portfolios,
    loading: loadingPortfolios,
    fetch: fetchPortfolios,
  } = usePortfoliosStore();
  const {
    status: billingStatus,
    loading: loadingBilling,
    fetchStatus: fetchBillingStatus,
  } = useBillingStore();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Resume | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void fetchResumes();
    void fetchOptimizations();
    void fetchJds();
    void fetchPortfolios();
    void fetchBillingStatus();
  }, [fetchResumes, fetchOptimizations, fetchJds, fetchPortfolios, fetchBillingStatus]);

  // Index latest optimization per resumeId so Recent Resumes displays real ATS scores when available
  const latestScoreByResumeId = useMemo(() => {
    const map = new Map<string, Optimization>();
    for (const opt of optimizations) {
      if (!map.has(opt.resumeId)) {
        map.set(opt.resumeId, opt);
      }
    }
    return map;
  }, [optimizations]);

  const recentResumes = useMemo(() => resumes.slice(0, 4), [resumes]);
  const latestPortfolio = portfolios[0] ?? null;
  const publishedPortfolioCount = useMemo(
    () => portfolios.filter((p) => p.status === "published").length,
    [portfolios],
  );
  const tailoredCount = useMemo(
    () => resumes.filter((r) => (r.aiChanges?.length ?? 0) > 0).length,
    [resumes],
  );

  const handleDuplicate = async (resume: Resume) => {
    if (duplicatingId) return;
    setDuplicatingId(resume._id);
    try {
      const baseCopy = await resumesApi.createBlank(resume.template);
      const copyTitle = `${resume.fileName.replace(/\.[^.]+$/, "")} (Copy)`;
      const updatedCopy = await resumesApi.update(baseCopy._id, {
        fileName: copyTitle,
        template: resume.template,
        parsedData: resume.parsedData,
        ...(resume.customization ? { customization: resume.customization } : {}),
      });
      prependResume(updatedCopy);
      toast.success(`Duplicated "${copyTitle}"`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleDownload = async (resume: Resume) => {
    if (downloadingId) return;
    setDownloadingId(resume._id);
    try {
      const cleanTitle = resume.fileName.replace(/\.[^.]+$/, "");
      await exportResumePdf(
        resume.parsedData,
        resume.template,
        resume.fileName,
        cleanTitle,
        resume._id,
        undefined,
        resume.customization
          ? {
            accentColor: resume.customization.accentColor,
            fontSize: resume.customization.baseFontSize ? String(resume.customization.baseFontSize) : undefined,
          }
          : undefined,
      );
      toast.success("PDF downloaded");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await removeResume(deleteTarget._id);
      toast.success("Resume deleted");
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* A. Welcome Section */}
      <section className="rounded-2xl border bg-card p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/plans"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 transition-colors"
              >
                <Sparkles className="h-3 w-3" aria-hidden />
                Plan: {billingStatus?.planName ?? "Free Plan (Open Access)"} ·{" "}
                {billingStatus?.availableCreditsLabel ?? "Unmetered"}
              </Link>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {greeting()}, {firstName}
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Manage your resumes, inspect ATS match intelligence, publish developer portfolios, and export print-ready documents from one workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              size="lg"
              onClick={() => setCreateDialogOpen(true)}
              className="h-11 rounded-xl px-5 font-semibold shadow-sm"
            >
              <Plus className="mr-2 h-4 w-4" aria-hidden />
              Create New Resume
            </Button>
          </div>
        </div>
      </section>

      {/* Main Content Grid: B (Recent Resumes) + C (Resume Intelligence) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* B. Recent Resumes */}
        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" aria-hidden />
                Recent Resumes
              </CardTitle>
              <CardDescription>
                Quickly edit, duplicate, download PDF, or manage your latest resumes.
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="shrink-0">
              <Link to="/resumes">
                View all ({resumes.length}) <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden />
              </Link>
            </Button>
          </CardHeader>

          <CardContent className="flex-1">
            {loadingResumes ? (
              <div className="flex flex-col gap-3">
                {[0, 1, 2].map((idx) => (
                  <Skeleton key={idx} className="h-20 w-full rounded-xl" />
                ))}
              </div>
            ) : resumesError && recentResumes.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
                <p className="text-sm font-medium text-destructive">Unable to load resumes right now</p>
                <p className="text-xs text-muted-foreground max-w-sm">{resumesError}</p>
                <Button type="button" variant="outline" size="sm" onClick={() => void fetchResumes(true)}>
                  Retry
                </Button>
              </div>
            ) : recentResumes.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center">
                <FileText className="h-8 w-8 text-muted-foreground" aria-hidden />
                <div className="space-y-1">
                  <p className="text-sm font-medium">No resumes yet</p>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    Upload an existing PDF or DOCX, start from scratch across 10 templates, or tailor directly to a job posting.
                  </p>
                </div>
                <Button type="button" size="sm" onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Create New Resume
                </Button>
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {recentResumes.map((resume) => {
                  const templateMeta = getTemplate(resume.template as ResumeTemplate);
                  const latestOpt = latestScoreByResumeId.get(resume._id);
                  const atsScore = latestOpt?.result?.atsScore;
                  const displayName = resume.parsedData?.name?.trim() || resume.fileName;
                  const modifiedAt = formatDate(resume.updatedAt || resume.createdAt);

                  return (
                    <li
                      key={resume._id}
                      className="flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between hover:border-primary/40 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/resumes/${resume._id}/edit`}
                            className="truncate font-semibold text-sm text-foreground hover:text-primary transition-colors"
                          >
                            {displayName}
                          </Link>
                          {typeof atsScore === "number" ? (
                            <Badge
                              variant="outline"
                              className="text-[11px] border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            >
                              ATS {atsScore}/100
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[11px] font-normal">
                              Not analyzed
                            </Badge>
                          )}
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {resume.fileName} · {templateMeta.name} · Updated {modifiedAt}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/resumes/${resume._id}/edit`)}
                          aria-label={`Edit ${displayName}`}
                        >
                          <PenLine className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={duplicatingId === resume._id}
                          onClick={() => void handleDuplicate(resume)}
                          aria-label={`Duplicate ${displayName}`}
                          title="Duplicate resume"
                        >
                          {duplicatingId === resume._id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                          ) : (
                            <Copy className="mr-1 h-3.5 w-3.5" aria-hidden />
                          )}
                          <span className="hidden sm:inline">Duplicate</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={downloadingId === resume._id}
                          onClick={() => void handleDownload(resume)}
                          aria-label={`Download ${displayName} PDF`}
                          title="Download PDF"
                        >
                          {downloadingId === resume._id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                          ) : (
                            <Download className="mr-1 h-3.5 w-3.5" aria-hidden />
                          )}
                          <span className="hidden sm:inline">Download</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(resume)}
                          aria-label={`Delete ${displayName}`}
                          title="Delete resume"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* C. Live ATS Insights */}
        <LiveAtsInsightsCard
          resumes={resumes}
          jds={jds}
          optimizations={optimizations}
          loading={loadingOptimizations}
          error={optimizationsError}
          onRetry={() => void fetchOptimizations(true)}
        />
      </div>

      {/* Secondary Row: D (Portfolio Section) + E (Usage & Plan) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* D. Portfolio Section */}
        <Card className="lg:col-span-6 flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4 text-primary" aria-hidden />
                Portfolio & Developer Showcase
              </CardTitle>
              <Badge variant="secondary">
                {loadingPortfolios ? "…" : `${portfolios.length} saved · ${publishedPortfolioCount} live`}
              </Badge>
            </div>
            <CardDescription>
              Turn your resume into an interactive website or customize your GitHub profile README.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {loadingPortfolios ? (
              <Skeleton className="h-16 w-full rounded-xl" />
            ) : latestPortfolio ? (
              <div className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium">{latestPortfolio.title}</p>
                    <Badge variant={latestPortfolio.status === "published" ? "default" : "outline"} className="text-[11px]">
                      {latestPortfolio.status}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    Template: {latestPortfolio.design?.template || "spotlight"} · /p/{latestPortfolio.slug}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/portfolios/${latestPortfolio._id}/edit`}>Edit Portfolio</Link>
                  </Button>
                  {latestPortfolio.status === "published" && (
                    <Button asChild variant="ghost" size="icon" className="h-8 w-8" aria-label="Open live portfolio">
                      <Link to={`/p/${latestPortfolio.slug}`}>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-muted-foreground">
                Pick from interactive portfolio templates, extract content directly from your resume, and export static HTML or React code.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button asChild variant="outline">
                <Link to="/portfolios">
                  <Globe className="mr-2 h-4 w-4" aria-hidden />
                  Open My Portfolios
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link to="/github-readme">
                  <GitPullRequest className="mr-2 h-4 w-4" aria-hidden />
                  GitHub README Generator
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* E. Usage and Plan */}
        <Card className="lg:col-span-6 flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="h-4 w-4 text-primary" aria-hidden />
                Usage &amp; Plan
              </CardTitle>
              <Badge variant="outline">
                {billingStatus?.billingConfigured ? "Billing Active" : "Free Open Access"}
              </Badge>
            </div>
            <CardDescription>
              Server-verified subscription status, credits, AI activity, and export availability.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {loadingBilling && !billingStatus ? (
              <Skeleton className="h-28 w-full rounded-xl" />
            ) : (
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">Current Plan</dt>
                  <dd className="mt-0.5 font-semibold">
                    {billingStatus?.planName ?? "Free Plan (Open Access)"}
                  </dd>
                </div>
                <div className="rounded-xl border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">Available Credits</dt>
                  <dd className="mt-0.5 font-semibold">
                    {billingStatus?.availableCreditsLabel ?? "Not configured (Free access)"}
                  </dd>
                </div>
                <div className="rounded-xl border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">Used Credits</dt>
                  <dd className="mt-0.5 font-semibold">
                    {billingStatus?.usedCreditsLabel ?? `${optimizations.length} analyses · ${tailoredCount} tailored`}
                  </dd>
                </div>
                <div className="rounded-xl border bg-muted/20 p-3">
                  <dt className="text-xs text-muted-foreground">Remaining Usage</dt>
                  <dd className="mt-0.5 font-semibold">
                    {billingStatus?.remainingUsageLabel ?? "Unlimited (No credit cap configured)"}
                  </dd>
                </div>
              </dl>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Link to="/usage" className="text-xs font-medium text-muted-foreground hover:text-foreground">
                View detailed usage &amp; ledger →
              </Link>
              <Button asChild variant="outline" size="sm">
                <Link to="/plans">View Plans &amp; Pricing</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create New Resume Dialog */}
      <CreateResumeDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && !deleting && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Resume?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget?.parsedData?.name || deleteTarget?.fileName}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={deleting} onClick={() => void handleConfirmDelete()}>
              {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
              {deleting ? "Deleting…" : "Delete Resume"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
