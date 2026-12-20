import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  ImagePlus,
  Loader2,
  Newspaper,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import {
  blogApi,
  type BlogPostInput,
  type BlogPostRecord,
  type BlogSectionItem,
} from "@/api/blog";
import { getApiErrorMessage } from "@/api/client";
import { contentApi } from "@/api/content";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { BLOG_COVER_PRESETS } from "@/data/blogPosts";
import { toast } from "@/lib/toast";

const CATEGORY_SUGGESTIONS = [
  "ATS Optimization",
  "Resume Writing",
  "Developer Branding",
  "GitHub Branding",
  "Career Strategy",
];

const PRODUCT_CTA_TARGETS = [
  { label: "ATS Resume Checker", to: "/ats-resume-checker" },
  { label: "AI Resume Builder", to: "/ai-resume-builder" },
  { label: "AI Resume Optimizer", to: "/ai-resume-optimizer" },
  { label: "Resume Templates", to: "/resume-templates" },
  { label: "Portfolio Builder", to: "/portfolio-builder" },
  { label: "Portfolio Templates", to: "/portfolio-templates" },
  { label: "GitHub README Generator", to: "/github-readme-generator" },
];

function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toDateTimeInputValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const tzOffset = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
}

function buildEmptyForm(): BlogPostInput {
  return {
    slug: "",
    title: "",
    description: "",
    seoTitle: "",
    metaDescription: "",
    featuredImage: BLOG_COVER_PRESETS[0].url,
    featuredImageAlt: "",
    category: "ATS Optimization",
    tags: [],
    author: "ResumeBuddy Editorial",
    authorRole: "Engineering Career Research Team",
    status: "draft",
    featured: false,
    readingTime: "5 min read",
    sections: [
      {
        id: "section-1",
        heading: "Key Takeaways",
        level: 2,
        paragraphs: [""],
      },
    ],
    relatedCta: {
      label: "Scan your resume in the ATS Checker",
      to: "/ats-resume-checker",
    },
    publishedAt: null,
  };
}

export default function AdminBlogPage({ embedded = false }: { embedded?: boolean }) {
  const [posts, setPosts] = useState<BlogPostRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [search, setSearch] = useState<string>("");

  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [uploadingCover, setUploadingCover] = useState<boolean>(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BlogPostInput>(() => buildEmptyForm());
  const [tagsText, setTagsText] = useState<string>("");
  const [autoSlug, setAutoSlug] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<BlogPostRecord | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await blogApi.listAdminPosts();
      setPosts(items);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const counts = useMemo(() => {
    const published = posts.filter((p) => p.status === "published").length;
    return {
      total: posts.length,
      published,
      drafts: posts.length - published,
    };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (statusFilter !== "all" && post.status !== statusFilter) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q)
      );
    });
  }, [posts, search, statusFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(buildEmptyForm());
    setTagsText("");
    setAutoSlug(true);
    setEditorOpen(true);
  };

  const openEditModal = (post: BlogPostRecord) => {
    setEditingId(post._id || null);
    setForm({
      slug: post.slug,
      title: post.title,
      description: post.description,
      seoTitle: post.seoTitle || "",
      metaDescription: post.metaDescription || "",
      featuredImage: post.featuredImage || "",
      featuredImageAlt: post.featuredImageAlt || "",
      category: post.category,
      tags: post.tags || [],
      author: post.author,
      authorRole: post.authorRole || "",
      status: post.status,
      featured: Boolean(post.featured),
      readingTime: post.readingTime || "5 min read",
      sections:
        post.sections.length > 0
          ? post.sections
          : [{ id: "section-1", heading: "Overview", level: 2, paragraphs: [""] }],
      relatedCta: post.relatedCta || {
        label: "Explore AI Resume Builder",
        to: "/ai-resume-builder",
      },
      publishedAt: post.publishedAt || null,
    });
    setTagsText((post.tags || []).join(", "));
    setAutoSlug(false);
    setEditorOpen(true);
  };

  const handleTitleChange = (title: string) => {
    setForm((prev) => ({
      ...prev,
      title,
      slug: autoSlug ? slugifyText(title) : prev.slug,
    }));
  };

  const updateSection = (idx: number, patch: Partial<BlogSectionItem>) => {
    setForm((prev) => {
      const next = [...prev.sections];
      const current = next[idx];
      const updatedHeading = patch.heading !== undefined ? patch.heading : current.heading;
      next[idx] = {
        ...current,
        ...patch,
        id: slugifyText(updatedHeading) || `section-${idx + 1}`,
      };
      return { ...prev, sections: next };
    });
  };

  const addSection = () => {
    setForm((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id: `section-${prev.sections.length + 1}`,
          heading: "New Section Heading",
          level: 2,
          paragraphs: [""],
        },
      ],
    }));
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    setForm((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.sections.length) return prev;
      const copy = [...prev.sections];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return { ...prev, sections: copy };
    });
  };

  const removeSection = (idx: number) => {
    setForm((prev) => {
      if (prev.sections.length <= 1) return prev;
      return { ...prev, sections: prev.sections.filter((_, i) => i !== idx) };
    });
  };

  const handleSave = async () => {
    const cleanTags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const cleanedSections = form.sections.map((sec, idx) => ({
      id: sec.id || slugifyText(sec.heading) || `section-${idx + 1}`,
      heading: sec.heading.trim(),
      level: sec.level,
      paragraphs: sec.paragraphs.map((p) => p.trim()).filter(Boolean),
    }));

    if (!form.title.trim() || !form.slug.trim() || !form.description.trim()) {
      toast.error("Title, slug, and introduction are required");
      return;
    }
    if (cleanedSections.some((s) => !s.heading || s.paragraphs.length === 0)) {
      toast.error("Every section needs a heading and at least one paragraph");
      return;
    }

    const payload: BlogPostInput = {
      ...form,
      slug: slugifyText(form.slug),
      tags: cleanTags,
      sections: cleanedSections,
      publishedAt:
        form.status === "published"
          ? form.publishedAt || new Date().toISOString().slice(0, 10)
          : form.publishedAt,
    };

    setSaving(true);
    try {
      if (editingId) {
        const updated = await blogApi.updatePost(editingId, payload);
        setPosts((prev) => prev.map((p) => (p._id === editingId ? updated : p)));
        toast.success("Article updated cleanly");
      } else {
        const created = await blogApi.createPost(payload);
        setPosts((prev) => [created, ...prev]);
        toast.success(
          created.status === "published"
            ? "Article published and added to live blog & sitemap"
            : "Draft saved privately (excluded from public index & sitemap)",
        );
      }
      setEditorOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (post: BlogPostRecord) => {
    if (!post._id) return;
    const nextStatus = post.status === "published" ? "draft" : "published";
    try {
      const updated = await blogApi.updatePost(post._id, {
        status: nextStatus,
        publishedAt:
          nextStatus === "published"
            ? post.publishedAt || new Date().toISOString().slice(0, 10)
            : post.publishedAt,
      });
      setPosts((prev) => prev.map((p) => (p._id === post._id ? updated : p)));
      toast.success(
        nextStatus === "published"
          ? `"${post.title}" published cleanly`
          : `"${post.title}" moved to draft & removed from public sitemap`,
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?._id) return;
    setDeleting(true);
    try {
      await blogApi.deletePost(deleteTarget._id);
      setPosts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      toast.success("Article deleted");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadSitemap = async () => {
    try {
      const xml = await blogApi.fetchSitemapXml();
      const blob = new Blob([xml], { type: "application/xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sitemap.xml";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Downloaded live published-only sitemap.xml");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Admin Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {!embedded ? (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Newspaper className="h-5 w-5 text-primary" aria-hidden />
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Blog Content Management
              </h1>
              <Badge variant="outline" className="text-[11px]">
                Admin CMS
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Create, edit, publish, schedule, or draft editorial blog guides. Drafts and future-scheduled posts stay excluded from public search and sitemap XML.
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-base font-semibold">Editorial Blog Articles</h2>
            <p className="text-xs text-muted-foreground">
              Upload cover images, schedule future publication dates, preview formatting, and publish SEO-friendly articles.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleDownloadSitemap} className="gap-1.5 rounded-xl">
            <Download className="h-4 w-4" aria-hidden />
            <span>Export Sitemap XML</span>
          </Button>
          <Button type="button" size="sm" onClick={openCreateModal} className="gap-1.5 rounded-xl font-semibold">
            <Plus className="h-4 w-4" aria-hidden />
            <span>New Article</span>
          </Button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Articles</CardDescription>
            <CardTitle className="text-2xl">{counts.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Published &amp; Indexed</CardDescription>
            <CardTitle className="text-2xl text-emerald-600">{counts.published}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Drafts (Hidden From Public)</CardDescription>
            <CardTitle className="text-2xl text-amber-600">{counts.drafts}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, slug, category, author..."
                aria-label="Filter admin articles"
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "published", "draft"] as const).map((statusKey) => (
                <Button
                  key={statusKey}
                  type="button"
                  size="sm"
                  variant={statusFilter === statusKey ? "default" : "outline"}
                  onClick={() => setStatusFilter(statusKey)}
                  className="capitalize rounded-full text-xs"
                >
                  {statusKey}
                </Button>
              ))}
            </div>
          </div>

          {error && (
            <div role="alert" className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              <span>Loading CMS articles…</span>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              No articles match the current filter.
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {filteredPosts.map((post) => {
                const isScheduled =
                  post.status === "published" &&
                  Boolean(post.publishedAt) &&
                  new Date(post.publishedAt!).getTime() > Date.now();
                return (
                <div key={post._id || post.slug} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={isScheduled ? "outline" : post.status === "published" ? "default" : "secondary"}
                        className="capitalize text-[11px]"
                      >
                        {isScheduled ? "Scheduled" : post.status}
                      </Badge>
                      {post.featured && (
                        <Badge variant="outline" className="text-[11px] border-amber-500/40 text-amber-600">
                          Featured
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">{post.category}</span>
                    </div>
                    <h2 className="text-sm font-semibold text-foreground truncate">{post.title}</h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <code className="rounded bg-muted px-1.5 py-0.5">/blog/{post.slug}</code>
                      <span>·</span>
                      <span>{post.author}</span>
                      {post.publishedAt && (
                        <>
                          <span>·</span>
                          <span>Pub: {new Date(post.publishedAt).toLocaleString()}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleStatus(post)}
                      className="h-8 text-xs gap-1"
                    >
                      <Globe className="h-3.5 w-3.5" aria-hidden />
                      <span>{post.status === "published" ? "Unpublish" : "Publish"}</span>
                    </Button>
                    {post.status === "published" && (
                      <Button asChild size="sm" variant="ghost" className="h-8 text-xs gap-1">
                        <Link to={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                          <span>View</span>
                        </Link>
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(post)}
                      className="h-8 text-xs gap-1"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeleteTarget(post)}
                      className="h-8 text-xs text-destructive hover:text-destructive gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Article Modal */}
      <Dialog open={editorOpen} onOpenChange={(open) => !saving && setEditorOpen(open)}>
        <DialogContent className="sm:max-w-3xl max-h-[90dvh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="p-5 pb-3 border-b shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" aria-hidden />
              <span>{editingId ? "Edit Blog Article" : "Create Blog Article"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure SEO metadata, structured H2/H3 sections, featured artwork, and draft or published status.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-5 space-y-5 min-h-0">
            {/* Core Title & Slug */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="cms-title">Article Title (H1)</Label>
                <Input
                  id="cms-title"
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="How to Structure Technical Projects on Your Resume"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cms-slug">URL Slug</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoSlug(true);
                      setForm((prev) => ({ ...prev, slug: slugifyText(prev.title) }));
                    }}
                    className="text-[11px] text-primary hover:underline cursor-pointer"
                  >
                    Generate from title
                  </button>
                </div>
                <Input
                  id="cms-slug"
                  value={form.slug}
                  onChange={(e) => {
                    setAutoSlug(false);
                    setForm((prev) => ({ ...prev, slug: slugifyText(e.target.value) }));
                  }}
                  placeholder="how-to-structure-projects"
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cms-status">Publication Status</Label>
                <select
                  id="cms-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      status: e.target.value === "published" ? "published" : "draft",
                    }))
                  }
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                >
                  <option value="draft">Draft (Excluded from public &amp; sitemap)</option>
                  <option value="published">Published (Live &amp; Indexable)</option>
                </select>
              </div>
            </div>

            {/* Category, Date, Reading Time, Featured */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cms-category">Category</Label>
                <Input
                  id="cms-category"
                  list="cms-categories-list"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                />
                <datalist id="cms-categories-list">
                  {CATEGORY_SUGGESTIONS.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cms-pub-date">Publish / Schedule Time</Label>
                <Input
                  id="cms-pub-date"
                  type="datetime-local"
                  value={toDateTimeInputValue(form.publishedAt)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      publishedAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cms-reading-time">Reading Time</Label>
                <Input
                  id="cms-reading-time"
                  value={form.readingTime}
                  onChange={(e) => setForm((prev) => ({ ...prev, readingTime: e.target.value }))}
                  placeholder="5 min read"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border p-3 text-sm">
              <div>
                <p className="font-medium text-foreground">Featured Guide</p>
                <p className="text-xs text-muted-foreground">Highlight in the Blog Featured Guides spotlight row.</p>
              </div>
              <Switch
                checked={Boolean(form.featured)}
                onCheckedChange={(checked) => setForm((prev) => ({ ...prev, featured: checked }))}
              />
            </div>

            {/* Author & Introduction */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cms-author">Author Name</Label>
                <Input
                  id="cms-author"
                  value={form.author}
                  onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cms-author-role">Author Role / Team</Label>
                <Input
                  id="cms-author-role"
                  value={form.authorRole || ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, authorRole: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cms-intro">Introduction / Summary</Label>
              <Textarea
                id="cms-intro"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Clear 1–2 sentence introduction summarizing the guide..."
              />
            </div>

            {/* SEO Title, Meta Description & Featured Image */}
            <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                SEO &amp; Open Graph Metadata
              </p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cms-seo-title">SEO Title</Label>
                  <span className="text-[11px] text-muted-foreground">{(form.seoTitle || "").length}/180</span>
                </div>
                <Input
                  id="cms-seo-title"
                  value={form.seoTitle || ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
                  placeholder="Optional override (defaults to Article Title)"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cms-meta-desc">Meta Description</Label>
                  <span className="text-[11px] text-muted-foreground">{(form.metaDescription || "").length}/320</span>
                </div>
                <Textarea
                  id="cms-meta-desc"
                  rows={2}
                  value={form.metaDescription || ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, metaDescription: e.target.value }))}
                  placeholder="Optional search snippet (defaults to Introduction)"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="cms-image">Featured Cover Image</Label>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setUploadingCover(true);
                        try {
                          const res = await contentApi.uploadBlogCover(file);
                          setForm((prev) => ({ ...prev, featuredImage: res.url }));
                          toast.success(`Cover uploaded (${res.storage})`);
                        } catch (err) {
                          toast.error(getApiErrorMessage(err));
                        } finally {
                          setUploadingCover(false);
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      className="h-7 text-[11px] gap-1"
                    >
                      {uploadingCover ? (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                      ) : (
                        <ImagePlus className="h-3 w-3" aria-hidden />
                      )}
                      Upload Image
                    </Button>
                  </div>
                  <Input
                    id="cms-image"
                    value={form.featuredImage || ""}
                    onChange={(e) => setForm((prev) => ({ ...prev, featuredImage: e.target.value }))}
                    placeholder="/blog/ats-parsing-guide.svg"
                  />
                  <div className="flex flex-wrap gap-1 pt-1">
                    {BLOG_COVER_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, featuredImage: preset.url }))}
                        className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cms-image-alt">Featured Image Alt Text</Label>
                  <Input
                    id="cms-image-alt"
                    value={form.featuredImageAlt || ""}
                    onChange={(e) => setForm((prev) => ({ ...prev, featuredImageAlt: e.target.value }))}
                    placeholder="Descriptive alt text for accessibility & SEO"
                  />
                </div>
              </div>
            </div>

            {/* Tags & Product CTA */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cms-tags">Tags (comma-separated)</Label>
                <Input
                  id="cms-tags"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="ATS, Keywords, PDF Export"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cms-cta-target">Contextual Product CTA</Label>
                <select
                  id="cms-cta-target"
                  value={form.relatedCta.to}
                  onChange={(e) => {
                    const chosen = PRODUCT_CTA_TARGETS.find((c) => c.to === e.target.value);
                    setForm((prev) => ({
                      ...prev,
                      relatedCta: {
                        to: e.target.value,
                        label: prev.relatedCta.label || `Open ${chosen?.label || "Tool"}`,
                      },
                    }));
                  }}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                >
                  {PRODUCT_CTA_TARGETS.map((item) => (
                    <option key={item.to} value={item.to}>
                      {item.label} ({item.to})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cms-cta-label">CTA Button Label</Label>
              <Input
                id="cms-cta-label"
                value={form.relatedCta.label}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    relatedCta: { ...prev.relatedCta, label: e.target.value },
                  }))
                }
              />
            </div>

            {/* Structured Body Sections */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Article Body Sections (H2 / H3)</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Separate multiple paragraphs inside a section with a blank line.
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={addSection} className="gap-1 text-xs">
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                  <span>Add Section</span>
                </Button>
              </div>

              {form.sections.map((section, idx) => (
                <div key={idx} className="rounded-xl border border-border/80 bg-card p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                      <select
                        aria-label={`Heading level for section ${idx + 1}`}
                        value={section.level}
                        onChange={(e) =>
                          updateSection(idx, { level: Number(e.target.value) === 3 ? 3 : 2 })
                        }
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs font-mono"
                      >
                        <option value={2}>H2</option>
                        <option value={3}>H3</option>
                      </select>
                      <Input
                        value={section.heading}
                        onChange={(e) => updateSection(idx, { heading: e.target.value })}
                        placeholder="Section heading"
                        className="h-8 text-sm font-medium"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move section up"
                        className="h-8 w-8 p-0"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === form.sections.length - 1}
                        aria-label="Move section down"
                        className="h-8 w-8 p-0"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeSection(idx)}
                        disabled={form.sections.length <= 1}
                        aria-label="Remove section"
                        className="h-8 w-8 p-0 text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <Textarea
                    rows={4}
                    value={section.paragraphs.join("\n\n")}
                    onChange={(e) =>
                      updateSection(idx, {
                        paragraphs: e.target.value.split(/\n{2,}/),
                      })
                    }
                    placeholder="Write section paragraphs..."
                    className="text-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="p-4 border-t shrink-0 gap-2">
            <Button type="button" variant="outline" onClick={() => setPreviewOpen(true)} disabled={saving} className="gap-1.5 mr-auto">
              <Eye className="h-4 w-4" aria-hidden />
              <span>Preview Article</span>
            </Button>
            <Button type="button" variant="outline" onClick={() => setEditorOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSave} disabled={saving} className="gap-1.5 font-semibold">
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              <span>{editingId ? "Save Changes" : form.status === "published" ? "Publish Article" : "Save Draft"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Live Article Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[88dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" aria-hidden />
              Article Preview (Before Saving)
            </DialogTitle>
            <DialogDescription>
              URL: <span className="font-mono">/blog/{form.slug || "untitled"}</span> · SEO Title:{" "}
              {form.seoTitle || form.title || "Untitled"}
            </DialogDescription>
          </DialogHeader>
          <article className="space-y-4 text-sm">
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge variant="secondary">{form.category || "Category"}</Badge>
                <Badge variant="outline">{form.status}</Badge>
                <span className="text-muted-foreground">{form.readingTime}</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight">{form.title || "Untitled Article"}</h2>
              <p className="text-muted-foreground">{form.description}</p>
            </div>
            {form.featuredImage && (
              <img
                src={form.featuredImage}
                alt={form.featuredImageAlt || form.title}
                className="w-full max-h-64 object-cover rounded-xl border"
              />
            )}
            <div className="space-y-4 pt-2 border-t">
              {form.sections.map((sec) => (
                <div key={sec.id} className="space-y-1.5">
                  <h3 className={sec.level === 3 ? "text-base font-semibold" : "text-lg font-semibold"}>
                    {sec.heading}
                  </h3>
                  {sec.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-muted-foreground leading-relaxed">
                      {p}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </article>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPreviewOpen(false)}>
              Close Preview
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && !deleting && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Article</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.title}&rdquo;? This removes it permanently from the database and public blog feed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirmDelete} disabled={deleting} className="gap-1.5">
              {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              <span>Delete Article</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
