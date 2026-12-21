import { Suspense, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertCircle,
  Bookmark,
  Download,
  ExternalLink,
  Eye,
  FolderKanban,
  Globe,
  LayoutGrid,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "@/lib/toast";

import { EmptyState } from "@/components/common/EmptyState";
import {
  PortfolioTemplateShowcaseCard,
  SHOWCASE_TEMPLATES,
} from "@/components/portfolios/common/PortfolioTemplateShowcaseCard";
import { VALID_TEMPLATE_IDS } from "@/components/portfolios/templates/registry";
import { normalizeAvatarUrl } from "@/components/portfolios/common/urlUtils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { usePortfoliosStore } from "@/stores/portfolios";
import { useTemplatesStore } from "@/stores/templates";
import { lazyWithRetry } from "@/utils/lazyWithRetry";
import type { Portfolio, PortfolioDesignSettings } from "@/types";

const CreatePortfolioDialog = lazyWithRetry(
  () => import("@/components/portfolios/common/CreatePortfolioDialog"),
);
const PublishModal = lazyWithRetry(() =>
  import("@/components/portfolios/editor/PublishModal").then((m) => ({ default: m.PublishModal })),
);
const PortfolioExportModal = lazyWithRetry(() =>
  import("@/components/portfolios/export/PortfolioExportModal").then((m) => ({
    default: m.PortfolioExportModal,
  })),
);

const LIKES_STORAGE_KEY = "agy_portfolio_template_likes";
const BOOKMARKS_STORAGE_KEY = "agy_portfolio_template_bookmarks";

const dateFormatCache = new Map<string, string>();
function formatDate(value: string): string {
  const cached = dateFormatCache.get(value);
  if (cached) return cached;
  try {
    const formatted = new Date(value).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    dateFormatCache.set(value, formatted);
    return formatted;
  } catch {
    return value;
  }
}

type CategoryFilter = "all" | "creative" | "technical" | "minimal" | "bookmarked";

export default function PortfoliosPage() {
  const items = usePortfoliosStore((state) => state.items);
  const loading = usePortfoliosStore((state) => state.loading);
  const error = usePortfoliosStore((state) => state.error);
  const fetch = usePortfoliosStore((state) => state.fetch);
  const remove = usePortfoliosStore((state) => state.remove);

  const [createOpen, setCreateOpen] = useState(false);
  const [activeView, setActiveView] = useState<"templates" | "my-portfolios">("templates");
  const [preselectedTemplate, setPreselectedTemplate] =
    useState<PortfolioDesignSettings["template"]>("editorial");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [publishPortfolioTarget, setPublishPortfolioTarget] = useState<Portfolio | null>(null);
  const [exportPortfolioTarget, setExportPortfolioTarget] = useState<Portfolio | null>(null);

  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LIKES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    void fetch();
  }, [fetch]);

  // Honor ?template=<id> deep-link from public portfolio template pages
  useEffect(() => {
    const rawTpl = searchParams.get("template")?.toLowerCase().trim();
    if (rawTpl && (VALID_TEMPLATE_IDS as readonly string[]).includes(rawTpl)) {
      setPreselectedTemplate(rawTpl as PortfolioDesignSettings["template"]);
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("template");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleToggleLike = (id: PortfolioDesignSettings["template"]) => {
    setLikedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleToggleBookmark = (id: PortfolioDesignSettings["template"]) => {
    setBookmarkedIds((prev) => {
      const isBookmarked = prev.includes(id);
      const next = isBookmarked ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      toast.success(isBookmarked ? "Removed from saved templates" : "Template saved");
      return next;
    });
  };

  const handleUseTemplate = (id: PortfolioDesignSettings["template"]) => {
    setPreselectedTemplate(id);
    setCreateOpen(true);
  };

  const fetchTemplates = useTemplatesStore((s) => s.fetchTemplates);
  const getActivePortfolioTemplates = useTemplatesStore((s) => s.getActivePortfolioTemplates);
  const templateStoreItems = useTemplatesStore((s) => s.items);

  useEffect(() => {
    void fetchTemplates();
  }, [fetchTemplates]);

  const showcaseList = useMemo(() => {
    if (templateStoreItems.length === 0) return SHOWCASE_TEMPLATES;
    const active = getActivePortfolioTemplates();
    if (active.length === 0) return SHOWCASE_TEMPLATES;
    return active.map((tpl) => {
      const built = SHOWCASE_TEMPLATES.find((s) => s.id === tpl.slug || s.id === tpl.baseRendererId);
      const normalizedCat: "creative" | "technical" | "minimal" =
        tpl.category === "technical" || tpl.category === "minimal" ? tpl.category : "creative";
      return {
        id: tpl.slug as PortfolioDesignSettings["template"],
        name: tpl.name,
        tier: (tpl.tier === "premium" ? "Premium" : "Free") as "Premium" | "Pro" | "Free",
        category: normalizedCat,
        tags: (built?.tags || [tpl.category || "Portfolio", "Dynamic", "Responsive"]) as [string, string, string],
        defaultLikes: built?.defaultLikes ?? 12,
        primaryColor: tpl.designTokens?.primaryColor || built?.primaryColor || "#e3141f",
        theme: ((tpl.designTokens?.theme === "light" || tpl.designTokens?.theme === "dark"
          ? tpl.designTokens.theme
          : built?.theme) || "dark") as "light" | "dark",
        description: tpl.description || built?.description || "",
      };
    });
  }, [getActivePortfolioTemplates, templateStoreItems]);

  const filteredTemplates = useMemo(() => {
    return showcaseList.filter((tpl) => {
      if (categoryFilter === "all") return true;
      if (categoryFilter === "bookmarked") return bookmarkedIds.includes(tpl.id);
      return tpl.category === categoryFilter;
    });
  }, [categoryFilter, bookmarkedIds, showcaseList]);

  const handleDelete = async (portfolio: Portfolio) => {
    if (!confirm(`Are you sure you want to delete "${portfolio.title}"?`)) return;
    setDeletingId(portfolio._id);
    try {
      await remove(portfolio._id);
      toast.success("Portfolio deleted");
    } catch {
      toast.error("Failed to delete portfolio");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-10 pb-14">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Portfolio Websites</h1>
            <Badge variant="outline" className="border-primary/30 text-primary text-xs">
              AI Powered
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore interactive portfolio templates or manage your generated developer portfolios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={activeView === "my-portfolios" ? "default" : "outline"}
            size="sm"
            onClick={() =>
              setActiveView((prev) => (prev === "my-portfolios" ? "templates" : "my-portfolios"))
            }
            className="gap-2 shadow-2xs"
          >
            {activeView === "my-portfolios" ? (
              <>
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden />
                <span>Portfolio Templates</span>
              </>
            ) : (
              <>
                <FolderKanban className="h-3.5 w-3.5" aria-hidden />
                <span>Your Portfolios</span>
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/15 px-1.5 text-[11px] font-bold text-primary">
                  {items.length}
                </span>
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetch()}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={() => {
              setPreselectedTemplate("editorial");
              setCreateOpen(true);
            }}
            className="gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Generate Portfolio
          </Button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => void fetch()}>
            Retry
          </Button>
        </div>
      )}

      {/* =====================================================================
          VIEW 1: PORTFOLIO TEMPLATES GALLERY (GitSkins-Inspired Showcase)
         ===================================================================== */}
      {activeView === "templates" ? (
        <section className="space-y-6" aria-labelledby="templates-section-heading">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <LayoutGrid className="h-5 w-5 text-primary" aria-hidden />
                <h2 id="templates-section-heading" className="text-xl font-bold tracking-tight">
                  Portfolio Templates
                </h2>
                <Badge variant="secondary" className="rounded-full text-xs font-medium">
                  {showcaseList.length} Templates
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Preview live interactive experiences or click any template to generate your portfolio.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All Templates" },
                  { id: "creative", label: "Creative" },
                  { id: "technical", label: "Developer" },
                  { id: "minimal", label: "Minimal" },
                  { id: "bookmarked", label: `Saved (${bookmarkedIds.length})` },
                ] as const
              ).map((tab) => {
                const active = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? "bg-foreground text-background shadow-xs"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/50"
                    }`}
                  >
                    {tab.id === "bookmarked" && <Bookmark className="h-3 w-3" aria-hidden />}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No saved templates in this filter yet. Click the bookmark icon on any template card to save it.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((tpl) => {
                const isLiked = likedIds.includes(tpl.id);
                const isBookmarked = bookmarkedIds.includes(tpl.id);
                return (
                  <PortfolioTemplateShowcaseCard
                    key={tpl.id}
                    template={tpl}
                    liked={isLiked}
                    likeCount={tpl.defaultLikes + (isLiked ? 1 : 0)}
                    bookmarked={isBookmarked}
                    onToggleLike={handleToggleLike}
                    onToggleBookmark={handleToggleBookmark}
                    onUseTemplate={handleUseTemplate}
                  />
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* =====================================================================
            VIEW 2: USER'S CREATED PORTFOLIOS (Opened via "Your Portfolios" button)
           ===================================================================== */
        <section className="space-y-5" aria-labelledby="my-portfolios-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FolderKanban className="h-5 w-5 text-primary" aria-hidden />
                <h2 id="my-portfolios-heading" className="text-xl font-bold tracking-tight">
                  Your Created Portfolios
                </h2>
                <Badge variant="secondary" className="rounded-full text-xs font-medium">
                  {items.length}
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Edit, preview, publish, or export the portfolios you have created.
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveView("templates")}
              className="gap-1.5 self-start sm:self-auto"
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden />
              Explore Templates
            </Button>
          </div>

        {loading && items.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="overflow-hidden">
                <CardHeader className="space-y-2 p-5">
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                </CardHeader>
                <CardContent className="p-5 pt-0">
                  <Skeleton className="h-9 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Globe}
            title="No portfolio websites created yet"
            description="Pick any template above or click Generate Portfolio to build your first developer portfolio from your resume."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setPreselectedTemplate("spotlight");
                  setCreateOpen(true);
                }}
                className="gap-1.5"
              >
                <Plus className="h-4 w-4" aria-hidden />
                Generate Portfolio
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((portfolio) => (
              <Card
                key={portfolio._id}
                className="group relative flex flex-col justify-between overflow-hidden border border-border/70 hover:border-primary/50 transition-all hover:shadow-md bg-card"
              >
                <CardHeader className="p-5 pb-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={portfolio.status === "published" ? "default" : "secondary"}
                        className="text-[10px] uppercase font-semibold tracking-wide"
                      >
                        {portfolio.status}
                      </Badge>
                      {portfolio.design?.template && (
                        <Badge
                          variant="outline"
                          className="text-[10px] capitalize font-normal text-muted-foreground"
                        >
                          {portfolio.design.template}
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Updated {formatDate(portfolio.updatedAt)}
                    </span>
                  </div>
                  <div className="pt-2 flex items-start gap-3">
                    {portfolio.profile?.avatarUrl && (
                      <div className="h-10 w-10 shrink-0 rounded-xl border border-border/80 overflow-hidden bg-muted">
                        <img
                          src={normalizeAvatarUrl(portfolio.profile.avatarUrl, 40)}
                          alt={portfolio.title}
                          width={40}
                          height={40}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg font-semibold leading-tight group-hover:text-primary transition-colors truncate">
                        {portfolio.title}
                      </CardTitle>
                      <CardDescription className="line-clamp-2 text-xs">
                        {portfolio.profile?.headline ||
                          portfolio.profile?.bio ||
                          `Template: ${portfolio.design.template}`}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-5 pt-0">
                  <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
                    <Globe className="h-3.5 w-3.5" aria-hidden />
                    <span className="truncate font-mono">/p/{portfolio.slug}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Button
                        asChild
                        variant="default"
                        size="sm"
                        className="gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        <Link to={`/portfolios/${portfolio._id}/edit`}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                          Edit
                        </Link>
                      </Button>

                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs"
                      >
                        <Link
                          to={
                            portfolio.status === "published" && portfolio.slug
                              ? `/p/${portfolio.slug}`
                              : `/portfolios/${portfolio._id}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden />
                          View
                        </Link>
                      </Button>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title={
                          portfolio.status === "published"
                            ? "Publish settings & share"
                            : "Publish portfolio"
                        }
                        onClick={() => setPublishPortfolioTarget(portfolio)}
                        className={
                          portfolio.status === "published"
                            ? "text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                            : "text-muted-foreground hover:text-primary"
                        }
                      >
                        <Globe className="h-4 w-4" aria-hidden />
                      </Button>
                      {portfolio.status === "published" && (
                        <Button
                          asChild
                          variant="ghost"
                          size="icon-sm"
                          title="Open public website"
                        >
                          <a href={`/p/${portfolio.slug}`} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" aria-hidden />
                          </a>
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Export portfolio (Source code or static site)"
                        onClick={() => setExportPortfolioTarget(portfolio)}
                        className="text-muted-foreground hover:text-primary"
                      >
                        <Download className="h-4 w-4" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-destructive"
                        title="Delete portfolio"
                        disabled={deletingId === portfolio._id}
                        onClick={() => void handleDelete(portfolio)}
                      >
                        {deletingId === portfolio._id ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden />
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Lazy-loaded Create Portfolio Modal */}
      {createOpen && (
        <Suspense fallback={null}>
          <CreatePortfolioDialog
            open={createOpen}
            onOpenChange={setCreateOpen}
            initialTemplate={preselectedTemplate}
          />
        </Suspense>
      )}

      {/* Lazy-loaded Publish & Sharing Dialog */}
      {publishPortfolioTarget && (
        <Suspense fallback={null}>
          <PublishModal
            open={Boolean(publishPortfolioTarget)}
            onOpenChange={(open) => !open && setPublishPortfolioTarget(null)}
            portfolio={publishPortfolioTarget}
            onSuccess={() => {
              setPublishPortfolioTarget(null);
              void fetch();
            }}
          />
        </Suspense>
      )}

      {/* Lazy-loaded Export Dialog */}
      {exportPortfolioTarget && (
        <Suspense fallback={null}>
          <PortfolioExportModal
            open={Boolean(exportPortfolioTarget)}
            onOpenChange={(open) => !open && setExportPortfolioTarget(null)}
            portfolio={exportPortfolioTarget}
          />
        </Suspense>
      )}
    </div>
  );
}
