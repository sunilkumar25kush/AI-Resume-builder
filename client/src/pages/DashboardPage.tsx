import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GitPullRequest,
  Globe,
  Loader2,
  MoreHorizontal,
  PenLine,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";

import { getApiErrorMessage } from "@/api/client";
import { resumesApi } from "@/api/resumes";
import { LiveAtsInsightsCard } from "@/components/dashboard/LiveAtsInsightsCard";
import CreatePortfolioDialog from "@/components/portfolios/common/CreatePortfolioDialog";
import { CreateResumeDialog } from "@/components/resumes/CreateResumeDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";
import { useBillingStore } from "@/stores/billing";
import { useGithubReadmeStore } from "@/stores/githubReadme";
import { useJdsStore } from "@/stores/jds";
import { useOptimizationsStore } from "@/stores/optimizations";
import { usePortfoliosStore } from "@/stores/portfolios";
import { useResumesStore } from "@/stores/resumes";
import { getTemplate } from "@/templates/resumeTemplates";
import { exportResumePdf } from "@/utils/exportPdfClient";
import type { Optimization, Resume, ResumeTemplate } from "@/types";

type WorkspaceTab = "resumes" | "portfolios" | "readmes";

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
  const firstName = user?.name?.trim() ? user.name.trim().split(/\s+/)[0] : null;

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
    error: portfoliosError,
    fetch: fetchPortfolios,
  } = usePortfoliosStore();
  const {
    items: readmes,
    loading: loadingReadmes,
    error: readmesError,
    fetch: fetchReadmes,
  } = useGithubReadmeStore();
  const {
    status: billingStatus,
    loading: loadingBilling,
    fetchStatus: fetchBillingStatus,
  } = useBillingStore();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("resumes");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [portfolioDialogOpen, setPortfolioDialogOpen] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Resume | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void fetchResumes();
    void fetchOptimizations();
    void fetchJds();
    void fetchPortfolios();
    void fetchReadmes();
    void fetchBillingStatus();
  }, [fetchResumes, fetchOptimizations, fetchJds, fetchPortfolios, fetchReadmes, fetchBillingStatus]);

  const latestScoreByResumeId = useMemo(() => {
    const map = new Map<string, Optimization>();
    for (const opt of optimizations) {
      if (!map.has(opt.resumeId)) {
        map.set(opt.resumeId, opt);
      }
    }
    return map;
  }, [optimizations]);

  const recentResumes = useMemo(() => resumes.slice(0, 5), [resumes]);
  const recentPortfolios = useMemo(() => portfolios.slice(0, 5), [portfolios]);
  const recentReadmes = useMemo(() => readmes.slice(0, 5), [readmes]);
  const publishedPortfolioCount = useMemo(
    () => portfolios.filter((p) => p.status === "published").length,
    [portfolios],
  );
  const publishedReadmeCount = useMemo(
    () => readmes.filter((r) => r.status === "published").length,
    [readmes],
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

  const viewAllLink =
    activeTab === "resumes"
      ? { to: "/resumes", label: `All (${resumes.length})` }
      : activeTab === "portfolios"
        ? { to: "/portfolios", label: `All (${portfolios.length})` }
        : { to: "/github-readme", label: `All (${readmes.length})` };

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Compact Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {firstName ? `${greeting()}, ${firstName}` : greeting()}
            </h1>
            <Link
              to="/plans"
              className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 transition-colors"
            >
              <Sparkles className="h-3 w-3" aria-hidden />
              {billingStatus?.billingConfigured ? billingStatus.planName : "Free Plan"}
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            Manage your resumes, ATS scans, portfolios, and GitHub READMEs in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button type="button" onClick={() => setCreateDialogOpen(true)} className="rounded-xl font-semibold">
            <Plus className="mr-1.5 h-4 w-4" aria-hidden />
            New Resume
          </Button>
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/ats-check">
              <ShieldCheck className="mr-1.5 h-4 w-4" aria-hidden />
              ATS Check
            </Link>
          </Button>
        </div>
      </header>

      {/* Slim Quick-Access Tools Strip */}
      <section aria-label="Quick tools" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          to="/wizard"
          className="group flex items-center gap-3 rounded-xl border bg-card p-3.5 transition-colors hover:border-primary/40"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Wand2 className="h-4 w-4" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
              AI Resume Wizard
            </p>
            <p className="truncate text-xs text-muted-foreground">
              8-step guided builder
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:translate-x-0.5 transition-transform" aria-hidden />
        </Link>

        <Link
          to="/ats-check"
          className="group flex items-center gap-3 rounded-xl border bg-card p-3.5 transition-colors hover:border-primary/40"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
              ATS Score Checker
            </p>
            <p className="truncate text-xs text-muted-foreground">
              17 checks · No JD needed
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:translate-x-0.5 transition-transform" aria-hidden />
        </Link>

        <button
          type="button"
          onClick={() => setPortfolioDialogOpen(true)}
          className="group flex items-center gap-3 rounded-xl border bg-card p-3.5 text-left transition-colors hover:border-primary/40"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-700 dark:text-blue-400">
            <Globe className="h-4 w-4" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
              Portfolio Builder
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {loadingPortfolios ? "Loading…" : `${portfolios.length} saved · ${publishedPortfolioCount} live`}
            </p>
          </div>
          <Plus className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>

        <Link
          to="/github-readme"
          className="group flex items-center gap-3 rounded-xl border bg-card p-3.5 transition-colors hover:border-primary/40"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-700 dark:text-violet-400">
            <GitPullRequest className="h-4 w-4" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
              GitHub README
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {loadingReadmes ? "Loading…" : `${readmes.length} saved · ${publishedReadmeCount} live`}
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:translate-x-0.5 transition-transform" aria-hidden />
        </Link>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Unified Tabbed Workspace */}
        <Card className="lg:col-span-7">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as WorkspaceTab)}>
            <CardHeader className="flex flex-col gap-3 pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Recent Work</CardTitle>
                <Button asChild variant="ghost" size="sm" className="h-8 px-2 text-xs">
                  <Link to={viewAllLink.to}>
                    {viewAllLink.label} <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden />
                  </Link>
                </Button>
              </div>
              <TabsList className="grid h-8 w-full grid-cols-3 sm:inline-flex sm:w-fit">
                <TabsTrigger value="resumes" className="px-2 text-[11px] sm:px-2.5 sm:text-xs">
                  Resumes ({resumes.length})
                </TabsTrigger>
                <TabsTrigger value="portfolios" className="px-2 text-[11px] sm:px-2.5 sm:text-xs">
                  Portfolios ({portfolios.length})
                </TabsTrigger>
                <TabsTrigger value="readmes" className="px-2 text-[11px] sm:px-2.5 sm:text-xs">
                  READMEs ({readmes.length})
                </TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent className="pt-1">
              {/* Resumes Tab */}
              <TabsContent value="resumes" className="mt-0">
                {loadingResumes ? (
                  <div className="flex flex-col gap-2.5">
                    {[0, 1, 2].map((idx) => (
                      <Skeleton key={idx} className="h-16 w-full rounded-xl" />
                    ))}
                  </div>
                ) : resumesError && recentResumes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
                    <p className="text-sm font-medium text-destructive">Unable to load resumes</p>
                    <p className="text-xs text-muted-foreground max-w-sm">{resumesError}</p>
                    <Button type="button" variant="outline" size="sm" onClick={() => void fetchResumes(true)}>
                      Retry
                    </Button>
                  </div>
                ) : recentResumes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center">
                    <FileText className="h-7 w-7 text-muted-foreground" aria-hidden />
                    <div className="space-y-1">
                      <p className="text-sm font-medium">No resumes yet</p>
                      <p className="text-xs text-muted-foreground max-w-xs">
                        Upload a PDF/DOCX or build from scratch across 10 templates.
                      </p>
                    </div>
                    <Button type="button" size="sm" onClick={() => setCreateDialogOpen(true)}>
                      <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      Create Resume
                    </Button>
                  </div>
                ) : (
                  <ul className="divide-y rounded-xl border">
                    {recentResumes.map((resume) => {
                      const templateMeta = getTemplate(resume.template as ResumeTemplate);
                      const latestOpt = latestScoreByResumeId.get(resume._id);
                      const atsScore = latestOpt?.result?.atsScore;
                      const displayName = resume.parsedData?.name?.trim() || resume.fileName;
                      const modifiedAt = formatDate(resume.updatedAt || resume.createdAt);

                      return (
                        <li
                          key={resume._id}
                          className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <Link
                                to={`/resumes/${resume._id}/edit`}
                                className="truncate text-sm font-medium text-foreground hover:text-primary transition-colors"
                              >
                                {displayName}
                              </Link>
                              {typeof atsScore === "number" ? (
                                <Badge
                                  variant="outline"
                                  className="shrink-0 text-[11px] border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                >
                                  ATS {atsScore}
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="shrink-0 text-[11px] font-normal">
                                  Not analyzed
                                </Badge>
                              )}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {templateMeta.name} · Updated {modifiedAt}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 px-2.5 text-xs"
                              onClick={() => navigate(`/resumes/${resume._id}/edit`)}
                              aria-label={`Edit ${displayName}`}
                            >
                              <PenLine className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                              Edit
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground"
                                  aria-label={`More actions for ${displayName}`}
                                >
                                  <MoreHorizontal className="h-4 w-4" aria-hidden />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem
                                  disabled={duplicatingId === resume._id}
                                  onSelect={() => void handleDuplicate(resume)}
                                >
                                  {duplicatingId === resume._id ? (
                                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" aria-hidden />
                                  ) : (
                                    <Copy className="mr-2 h-3.5 w-3.5" aria-hidden />
                                  )}
                                  Duplicate
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  disabled={downloadingId === resume._id}
                                  onSelect={() => void handleDownload(resume)}
                                >
                                  {downloadingId === resume._id ? (
                                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" aria-hidden />
                                  ) : (
                                    <Download className="mr-2 h-3.5 w-3.5" aria-hidden />
                                  )}
                                  Download PDF
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onSelect={() => setDeleteTarget(resume)}
                                >
                                  <Trash2 className="mr-2 h-3.5 w-3.5" aria-hidden />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </TabsContent>

              {/* Portfolios Tab */}
              <TabsContent value="portfolios" className="mt-0">
                {loadingPortfolios ? (
                  <div className="flex flex-col gap-2.5">
                    <Skeleton className="h-16 w-full rounded-xl" />
                    <Skeleton className="h-16 w-full rounded-xl" />
                  </div>
                ) : portfoliosError && recentPortfolios.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
                    <p className="text-sm font-medium text-destructive">Unable to load portfolios</p>
                    <Button type="button" variant="outline" size="sm" onClick={() => void fetchPortfolios(true)}>
                      Retry
                    </Button>
                  </div>
                ) : recentPortfolios.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center">
                    <Globe className="h-7 w-7 text-muted-foreground" aria-hidden />
                    <div className="space-y-1">
                      <p className="text-sm font-medium">No portfolios yet</p>
                      <p className="text-xs text-muted-foreground max-w-xs">
                        Generate an interactive portfolio site straight from your resume.
                      </p>
                    </div>
                    <Button type="button" size="sm" onClick={() => setPortfolioDialogOpen(true)}>
                      <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      Create Portfolio
                    </Button>
                  </div>
                ) : (
                  <ul className="divide-y rounded-xl border">
                    {recentPortfolios.map((portfolio) => (
                      <li
                        key={portfolio._id}
                        className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <Link
                              to={`/portfolios/${portfolio._id}/edit`}
                              className="truncate text-sm font-medium text-foreground hover:text-primary transition-colors"
                            >
                              {portfolio.title}
                            </Link>
                            <Badge
                              variant={portfolio.status === "published" ? "default" : "outline"}
                              className="shrink-0 text-[11px] capitalize"
                            >
                              {portfolio.status}
                            </Badge>
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {portfolio.design?.template || "spotlight"} · /p/{portfolio.slug}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                            <Link to={`/portfolios/${portfolio._id}/edit`}>
                              <PenLine className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                              Edit
                            </Link>
                          </Button>
                          {portfolio.status === "published" ? (
                            <Button
                              asChild
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground"
                              aria-label={`Open live portfolio ${portfolio.title}`}
                              title="Open live portfolio"
                            >
                              <Link to={`/p/${portfolio.slug}`}>
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                              </Link>
                            </Button>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>

              {/* GitHub READMEs Tab */}
              <TabsContent value="readmes" className="mt-0">
                {loadingReadmes ? (
                  <div className="flex flex-col gap-2.5">
                    <Skeleton className="h-16 w-full rounded-xl" />
                    <Skeleton className="h-16 w-full rounded-xl" />
                  </div>
                ) : readmesError && recentReadmes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
                    <p className="text-sm font-medium text-destructive">Unable to load GitHub READMEs</p>
                    <Button type="button" variant="outline" size="sm" onClick={() => void fetchReadmes(true)}>
                      Retry
                    </Button>
                  </div>
                ) : recentReadmes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center">
                    <GitPullRequest className="h-7 w-7 text-muted-foreground" aria-hidden />
                    <div className="space-y-1">
                      <p className="text-sm font-medium">No GitHub READMEs yet</p>
                      <p className="text-xs text-muted-foreground max-w-xs">
                        Build a profile README with live GitHub metrics and badges.
                      </p>
                    </div>
                    <Button asChild size="sm">
                      <Link to="/github-readme">
                        <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                        Create GitHub README
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <ul className="divide-y rounded-xl border">
                    {recentReadmes.map((readme) => (
                      <li
                        key={readme._id}
                        className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <Link
                              to={`/github-readme/${readme._id}/edit`}
                              className="truncate text-sm font-medium text-foreground hover:text-primary transition-colors"
                            >
                              {readme.title}
                            </Link>
                            <Badge
                              variant={readme.status === "published" ? "default" : "outline"}
                              className="shrink-0 text-[11px] capitalize"
                            >
                              {readme.status}
                            </Badge>
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {readme.template}
                            {readme.profile?.githubUsername ? ` · @${readme.profile.githubUsername}` : ""}
                            {` · Updated ${formatDate(readme.updatedAt || readme.createdAt)}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                            <Link to={`/github-readme/${readme._id}/edit`}>
                              <PenLine className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                              Edit
                            </Link>
                          </Button>
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground"
                            aria-label={`Preview ${readme.title}`}
                            title="Preview Markdown"
                          >
                            <Link to={`/github-readme/${readme._id}/preview`}>
                              <Eye className="h-3.5 w-3.5" aria-hidden />
                            </Link>
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>

        {/* Right: ATS Insights + Slim Plan Summary */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <LiveAtsInsightsCard
            resumes={resumes}
            jds={jds}
            optimizations={optimizations}
            loading={loadingOptimizations}
            error={optimizationsError}
            onRetry={() => void fetchOptimizations(true)}
            className="w-full"
          />

          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <CreditCard className="h-4 w-4" aria-hidden />
                </div>
                <div className="min-w-0">
                  {loadingBilling && !billingStatus ? (
                    <Skeleton className="h-4 w-36" />
                  ) : (
                    <>
                      <p className="truncate text-sm font-semibold">
                        {billingStatus?.planName ?? "Free Plan"} ·{" "}
                        <span className="font-normal text-muted-foreground">
                          {billingStatus?.remainingUsageLabel ?? "Unlimited usage"}
                        </span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {billingStatus?.usedCreditsLabel ?? `${optimizations.length} ATS scans run`}
                      </p>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button asChild variant="ghost" size="sm" className="h-8 px-2.5 text-xs">
                  <Link to="/usage">Usage</Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                  <Link to="/plans">Plans</Link>
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <CreateResumeDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
      <CreatePortfolioDialog open={portfolioDialogOpen} onOpenChange={setPortfolioDialogOpen} />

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
