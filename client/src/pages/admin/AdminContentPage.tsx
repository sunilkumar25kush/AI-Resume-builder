import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  FileText,
  Globe,
  HelpCircle,
  Home,
  ImagePlus,
  Loader2,
  Mail,
  Megaphone,
  Newspaper,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from "lucide-react";

import { getApiErrorMessage } from "@/api/client";
import {
  contentApi,
  type AdminCmsResponse,
  type CmsAnnouncementItem,
  type CmsFaqItem,
  type CmsFeatureItem,
  type CmsRobotsDirective,
  type CmsSeoEntry,
  type CmsSnapshot,
  type CmsSocialLink,
  type CmsStatItem,
  type CmsTestimonialItem,
} from "@/api/content";
import { AdminPageHeader } from "@/components/admin/AdminStatCard";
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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { usePublicContentStore } from "@/stores/publicContent";
import { lazyWithRetry } from "@/utils/lazyWithRetry";

const AdminBlogPage = lazyWithRetry(() => import("@/pages/admin/AdminBlogPage"));

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

export default function AdminContentPage() {
  const refreshPublicStore = usePublicContentStore((s) => s.fetchPublicContent);

  const [cms, setCms] = useState<AdminCmsResponse | null>(null);
  const [draft, setDraft] = useState<CmsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadCallbackRef = useRef<((url: string) => void) | null>(null);
  const uploadFolderRef = useRef<string>("cms");

  // Local FAQ category helper
  const [selectedSeoPath, setSelectedSeoPath] = useState<string>("/");

  const loadContent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await contentApi.getAdminContent();
      setCms(res);
      setDraft(res.draft);
      if (res.draft.seo.length > 0 && !res.draft.seo.some((s) => s.path === selectedSeoPath)) {
        setSelectedSeoPath(res.draft.seo[0].path);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [selectedSeoPath]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  const triggerImageUpload = (folder: string, key: string, onUrl: (url: string) => void) => {
    uploadFolderRef.current = folder;
    uploadCallbackRef.current = onUrl;
    setUploadingKey(key);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) {
      setUploadingKey(null);
      return;
    }
    try {
      const res = await contentApi.uploadImage(file, uploadFolderRef.current);
      uploadCallbackRef.current?.(res.url);
      toast.success(`Image uploaded via ${res.storage}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploadingKey(null);
      uploadCallbackRef.current = null;
    }
  };

  const saveSection = async <K extends keyof CmsSnapshot>(section: K) => {
    if (!draft || saving) return;
    setSaving(true);
    try {
      const res = await contentApi.saveDraftSection(section, draft[section]);
      setCms(res);
      setDraft(res.draft);
      toast.success(`Saved ${section} draft`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!draft || publishing) return;
    setPublishing(true);
    try {
      // Save latest local edits into draft first, then publish cleanly
      await contentApi.saveFullDraft(draft);
      const res = await contentApi.publishDraft();
      setCms(res);
      setDraft(res.draft);
      void refreshPublicStore(true);
      toast.success(`Published Website Content v${res.meta.version}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setPublishing(false);
    }
  };

  const handleDiscardDraft = async () => {
    if (discarding) return;
    setDiscarding(true);
    try {
      const res = await contentApi.discardDraft();
      setCms(res);
      setDraft(res.draft);
      toast.success("Reverted draft back to published version");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDiscarding(false);
    }
  };

  if (loading || !draft || !cms) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  const hp = draft.homepage;
  const activeSeoEntry: CmsSeoEntry | undefined =
    draft.seo.find((s) => s.path === selectedSeoPath) || draft.seo[0];

  const moveFaq = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= draft.faqs.length) return;
    const copy = [...draft.faqs];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setDraft({ ...draft, faqs: copy });
  };

  return (
    <div className="space-y-6 pb-10">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      <AdminPageHeader
        title="Website Content Management"
        description="Manage Homepage copy, FAQs, Blog articles, SEO metadata, Announcements, and Contact information without editing code."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={cms.meta.hasUnpublishedChanges ? "secondary" : "outline"}
              className="text-xs px-2.5 py-1"
            >
              {cms.meta.hasUnpublishedChanges ? (
                <>
                  <AlertTriangle className="mr-1.5 h-3.5 w-3.5 text-amber-600" aria-hidden />
                  Unpublished Draft Changes
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" aria-hidden />
                  Live · v{cms.meta.version}
                </>
              )}
            </Badge>
            <Button type="button" variant="outline" size="sm" onClick={() => setPreviewOpen(true)}>
              <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Preview Draft
            </Button>
            {cms.meta.hasUnpublishedChanges && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={discarding}
                onClick={() => void handleDiscardDraft()}
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Discard
              </Button>
            )}
            <Button type="button" size="sm" disabled={publishing || saving} onClick={() => void handlePublish()}>
              {publishing ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Send className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              )}
              Publish Changes
            </Button>
          </div>
        }
      />

      <div className="rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
        <span>
          Public pages serve strictly the <strong>Published</strong> snapshot. Edits saved as draft stay private until you click{" "}
          <strong>Publish Changes</strong>.
        </span>
        <Badge variant="outline" className="text-[10px] font-mono">
          Image Storage: {cms.storage.provider === "cloudinary" ? "Cloudinary CDN" : "Local /uploads/cms"}
        </Badge>
      </div>

      <Tabs defaultValue="homepage" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 h-auto gap-1">
          <TabsTrigger value="homepage" className="gap-1.5 text-xs">
            <Home className="h-3.5 w-3.5" aria-hidden /> Homepage
          </TabsTrigger>
          <TabsTrigger value="faqs" className="gap-1.5 text-xs">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden /> FAQs ({draft.faqs.length})
          </TabsTrigger>
          <TabsTrigger value="blog" className="gap-1.5 text-xs">
            <Newspaper className="h-3.5 w-3.5" aria-hidden /> Blog
          </TabsTrigger>
          <TabsTrigger value="seo" className="gap-1.5 text-xs">
            <Globe className="h-3.5 w-3.5" aria-hidden /> SEO ({draft.seo.length})
          </TabsTrigger>
          <TabsTrigger value="announcements" className="gap-1.5 text-xs">
            <Megaphone className="h-3.5 w-3.5" aria-hidden /> Announcements ({draft.announcements.length})
          </TabsTrigger>
          <TabsTrigger value="contact" className="gap-1.5 text-xs">
            <Mail className="h-3.5 w-3.5" aria-hidden /> Contact
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: HOMEPAGE MANAGEMENT */}
        <TabsContent value="homepage" className="mt-0 space-y-4">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base">Hero Banner &amp; Calls to Action</CardTitle>
                <CardDescription>Customize headline copy, description, buttons, and proof signals.</CardDescription>
              </div>
              <Button type="button" size="sm" variant="outline" disabled={saving} onClick={() => void saveSection("homepage")}>
                {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
                Save Homepage Draft
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cms-hero-badge">Top Category Pill</Label>
                  <Input
                    id="cms-hero-badge"
                    value={hp.heroBadge}
                    onChange={(e) => setDraft({ ...draft, homepage: { ...hp, heroBadge: e.target.value } })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cms-hero-proof">Proof Signals (comma-separated)</Label>
                  <Input
                    id="cms-hero-proof"
                    value={hp.proofSignals.join(", ")}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        homepage: {
                          ...hp,
                          proofSignals: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                        },
                      })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cms-hero-title">Hero Title (H1)</Label>
                <Input
                  id="cms-hero-title"
                  value={hp.heroTitle}
                  onChange={(e) => setDraft({ ...draft, homepage: { ...hp, heroTitle: e.target.value } })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cms-hero-desc">Hero Description</Label>
                <Textarea
                  id="cms-hero-desc"
                  rows={2}
                  value={hp.heroDescription}
                  onChange={(e) => setDraft({ ...draft, homepage: { ...hp, heroDescription: e.target.value } })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cms-cta-1-text">Primary CTA Text</Label>
                  <Input
                    id="cms-cta-1-text"
                    value={hp.primaryCtaText}
                    onChange={(e) => setDraft({ ...draft, homepage: { ...hp, primaryCtaText: e.target.value } })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cms-cta-1-link">Primary CTA Link</Label>
                  <Input
                    id="cms-cta-1-link"
                    value={hp.primaryCtaLink}
                    onChange={(e) => setDraft({ ...draft, homepage: { ...hp, primaryCtaLink: e.target.value } })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cms-cta-2-text">Secondary CTA Text</Label>
                  <Input
                    id="cms-cta-2-text"
                    value={hp.secondaryCtaText}
                    onChange={(e) => setDraft({ ...draft, homepage: { ...hp, secondaryCtaText: e.target.value } })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cms-cta-2-link">Secondary CTA Link</Label>
                  <Input
                    id="cms-cta-2-link"
                    value={hp.secondaryCtaLink}
                    onChange={(e) => setDraft({ ...draft, homepage: { ...hp, secondaryCtaLink: e.target.value } })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Feature Sections */}
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base">Feature Pillars ({hp.features.length})</CardTitle>
                <CardDescription>Cards shown in the landing feature stack.</CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  const nextFeat: CmsFeatureItem = {
                    id: makeId("feat"),
                    title: "New Capability",
                    description: "Describe how this capability helps users.",
                    to: "/ai-resume-builder",
                    cta: "Explore Tool",
                  };
                  setDraft({ ...draft, homepage: { ...hp, features: [...hp.features, nextFeat] } });
                }}
              >
                <Plus className="mr-1 h-3.5 w-3.5" aria-hidden /> Add Feature
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="cms-feat-heading" className="text-xs">Section Heading</Label>
                  <Input
                    id="cms-feat-heading"
                    value={hp.featuresHeading}
                    onChange={(e) => setDraft({ ...draft, homepage: { ...hp, featuresHeading: e.target.value } })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cms-feat-sub" className="text-xs">Section Subheading</Label>
                  <Input
                    id="cms-feat-sub"
                    value={hp.featuresSubheading}
                    onChange={(e) => setDraft({ ...draft, homepage: { ...hp, featuresSubheading: e.target.value } })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {hp.features.map((f, idx) => (
                  <div key={f.id} className="rounded-lg border p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">Feature #{idx + 1}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-destructive"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            homepage: { ...hp, features: hp.features.filter((_, i) => i !== idx) },
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    </div>
                    <Input
                      placeholder="Title"
                      value={f.title}
                      onChange={(e) => {
                        const list = [...hp.features];
                        list[idx] = { ...f, title: e.target.value };
                        setDraft({ ...draft, homepage: { ...hp, features: list } });
                      }}
                    />
                    <Textarea
                      rows={2}
                      placeholder="Description"
                      value={f.description}
                      onChange={(e) => {
                        const list = [...hp.features];
                        list[idx] = { ...f, description: e.target.value };
                        setDraft({ ...draft, homepage: { ...hp, features: list } });
                      }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="CTA Label"
                        value={f.cta}
                        onChange={(e) => {
                          const list = [...hp.features];
                          list[idx] = { ...f, cta: e.target.value };
                          setDraft({ ...draft, homepage: { ...hp, features: list } });
                        }}
                      />
                      <Input
                        placeholder="/route-path"
                        value={f.to}
                        onChange={(e) => {
                          const list = [...hp.features];
                          list[idx] = { ...f, to: e.target.value };
                          setDraft({ ...draft, homepage: { ...hp, features: list } });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Statistics & Testimonials */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="border-border/75 shadow-2xs">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="text-base">Platform Statistics ({hp.stats.length})</CardTitle>
                  <CardDescription>Metric highlights shown under the feature stack.</CardDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const nextStat: CmsStatItem = {
                      id: makeId("stat"),
                      value: "100%",
                      label: "ATS Text Selectable",
                      caption: "Clean vector PDF output",
                    };
                    setDraft({ ...draft, homepage: { ...hp, stats: [...hp.stats, nextStat] } });
                  }}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" aria-hidden /> Add Stat
                </Button>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {hp.stats.map((st, idx) => (
                  <div key={st.id} className="rounded-lg border p-2.5 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="Value (e.g. 17 Checks)"
                        value={st.value}
                        onChange={(e) => {
                          const next = [...hp.stats];
                          next[idx] = { ...st, value: e.target.value };
                          setDraft({ ...draft, homepage: { ...hp, stats: next } });
                        }}
                      />
                      <div className="flex gap-1">
                        <Input
                          placeholder="Label"
                          value={st.label}
                          onChange={(e) => {
                            const next = [...hp.stats];
                            next[idx] = { ...st, label: e.target.value };
                            setDraft({ ...draft, homepage: { ...hp, stats: next } });
                          }}
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-destructive shrink-0"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              homepage: { ...hp, stats: hp.stats.filter((_, i) => i !== idx) },
                            })
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      </div>
                    </div>
                    <Input
                      placeholder="Caption"
                      value={st.caption}
                      onChange={(e) => {
                        const next = [...hp.stats];
                        next[idx] = { ...st, caption: e.target.value };
                        setDraft({ ...draft, homepage: { ...hp, stats: next } });
                      }}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border/75 shadow-2xs">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="text-base">Testimonials ({hp.testimonials.length})</CardTitle>
                  <CardDescription>Verified user quotes rendered on homepage when added.</CardDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const nextT: CmsTestimonialItem = {
                      id: makeId("test"),
                      quote: "",
                      author: "",
                      role: "",
                      company: "",
                      avatarUrl: "",
                    };
                    setDraft({
                      ...draft,
                      homepage: { ...hp, testimonials: [...hp.testimonials, nextT] },
                    });
                  }}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" aria-hidden /> Add Testimonial
                </Button>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {hp.testimonials.length === 0 ? (
                  <p className="text-muted-foreground py-4 text-center">
                    No testimonials added yet. Click &ldquo;Add Testimonial&rdquo; to publish real user quotes.
                  </p>
                ) : (
                  hp.testimonials.map((t, idx) => (
                    <div key={t.id} className="rounded-lg border p-3 space-y-2">
                      <Textarea
                        rows={2}
                        placeholder="Customer quote…"
                        value={t.quote}
                        onChange={(e) => {
                          const next = [...hp.testimonials];
                          next[idx] = { ...t, quote: e.target.value };
                          setDraft({ ...draft, homepage: { ...hp, testimonials: next } });
                        }}
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          placeholder="Author Name"
                          value={t.author}
                          onChange={(e) => {
                            const next = [...hp.testimonials];
                            next[idx] = { ...t, author: e.target.value };
                            setDraft({ ...draft, homepage: { ...hp, testimonials: next } });
                          }}
                        />
                        <Input
                          placeholder="Role"
                          value={t.role}
                          onChange={(e) => {
                            const next = [...hp.testimonials];
                            next[idx] = { ...t, role: e.target.value };
                            setDraft({ ...draft, homepage: { ...hp, testimonials: next } });
                          }}
                        />
                        <Input
                          placeholder="Company"
                          value={t.company}
                          onChange={(e) => {
                            const next = [...hp.testimonials];
                            next[idx] = { ...t, company: e.target.value };
                            setDraft({ ...draft, homepage: { ...hp, testimonials: next } });
                          }}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="Avatar URL (optional)"
                          value={t.avatarUrl}
                          onChange={(e) => {
                            const next = [...hp.testimonials];
                            next[idx] = { ...t, avatarUrl: e.target.value };
                            setDraft({ ...draft, homepage: { ...hp, testimonials: next } });
                          }}
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={uploadingKey === t.id}
                          onClick={() =>
                            triggerImageUpload("testimonials", t.id, (url) => {
                              const next = [...hp.testimonials];
                              next[idx] = { ...t, avatarUrl: url };
                              setDraft((prev) =>
                                prev ? { ...prev, homepage: { ...prev.homepage, testimonials: next } } : prev,
                              );
                            })
                          }
                        >
                          <ImagePlus className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              homepage: {
                                ...hp,
                                testimonials: hp.testimonials.filter((_, i) => i !== idx),
                              },
                            })
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: FAQ MANAGEMENT */}
        <TabsContent value="faqs" className="mt-0 space-y-4">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">FAQ Manager ({draft.faqs.length})</CardTitle>
                <CardDescription>
                  Add, edit, delete, and reorder FAQ entries shown on the Homepage and /faq knowledge base.
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const nextFaq: CmsFaqItem = {
                      id: makeId("faq"),
                      category: "General",
                      question: "New Question",
                      answer: "Provide a clear, accurate answer matching real product behavior.",
                      showOnLanding: true,
                    };
                    setDraft({ ...draft, faqs: [nextFaq, ...draft.faqs] });
                  }}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" aria-hidden /> Add FAQ
                </Button>
                <Button type="button" size="sm" disabled={saving} onClick={() => void saveSection("faqs")}>
                  <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Save FAQs Draft
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {draft.faqs.map((faq, idx) => (
                <div key={faq.id} className="rounded-lg border p-3.5 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] font-mono">
                        #{idx + 1}
                      </Badge>
                      <Input
                        aria-label={`FAQ ${idx + 1} Category`}
                        value={faq.category}
                        onChange={(e) => {
                          const next = [...draft.faqs];
                          next[idx] = { ...faq, category: e.target.value };
                          setDraft({ ...draft, faqs: next });
                        }}
                        className="h-7 w-40 text-xs"
                        placeholder="Category"
                      />
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={faq.showOnLanding}
                          onChange={(e) => {
                            const next = [...draft.faqs];
                            next[idx] = { ...faq, showOnLanding: e.target.checked };
                            setDraft({ ...draft, faqs: next });
                          }}
                        />
                        <span>Show on Homepage</span>
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={idx === 0}
                        onClick={() => moveFaq(idx, -1)}
                        aria-label="Move FAQ up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={idx === draft.faqs.length - 1}
                        onClick={() => moveFaq(idx, 1)}
                        aria-label="Move FAQ down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() =>
                          setDraft({ ...draft, faqs: draft.faqs.filter((_, i) => i !== idx) })
                        }
                        aria-label="Delete FAQ"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    </div>
                  </div>
                  <Input
                    aria-label={`FAQ ${idx + 1} Question`}
                    placeholder="Question"
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...draft.faqs];
                      next[idx] = { ...faq, question: e.target.value };
                      setDraft({ ...draft, faqs: next });
                    }}
                  />
                  <Textarea
                    rows={2}
                    aria-label={`FAQ ${idx + 1} Answer`}
                    placeholder="Answer"
                    value={faq.answer}
                    onChange={(e) => {
                      const next = [...draft.faqs];
                      next[idx] = { ...faq, answer: e.target.value };
                      setDraft({ ...draft, faqs: next });
                    }}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: BLOG MANAGEMENT */}
        <TabsContent value="blog" className="mt-0">
          <Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
            <AdminBlogPage embedded />
          </Suspense>
        </TabsContent>

        {/* TAB 4: SEO MANAGEMENT */}
        <TabsContent value="seo" className="mt-0 space-y-4">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Page SEO &amp; Structured Data Overrides</CardTitle>
                <CardDescription>
                  Manage page titles, meta descriptions, canonical URLs, OG images, robots directives (syncs sitemap.xml), and JSON-LD.
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const customPath = `/custom-${Date.now().toString(36).slice(-4)}`;
                    const nextEntry: CmsSeoEntry = {
                      path: customPath,
                      pageName: "Custom Route",
                      title: "",
                      description: "",
                      canonicalUrl: "",
                      ogImage: "",
                      robots: "index, follow",
                      schemaEnabled: true,
                      customJsonLd: "",
                    };
                    setDraft({ ...draft, seo: [...draft.seo, nextEntry] });
                    setSelectedSeoPath(customPath);
                  }}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" aria-hidden /> Add Page Path
                </Button>
                <Button type="button" size="sm" disabled={saving} onClick={() => void saveSection("seo")}>
                  <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Save SEO Draft
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-1.5">
                {draft.seo.map((entry) => (
                  <button
                    key={entry.path}
                    type="button"
                    onClick={() => setSelectedSeoPath(entry.path)}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      activeSeoEntry?.path === entry.path
                        ? "border-primary bg-primary/5 font-medium"
                        : "hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate">{entry.pageName || entry.path}</span>
                      <Badge variant={entry.robots.includes("noindex") ? "destructive" : "outline"} className="text-[9.5px]">
                        {entry.robots}
                      </Badge>
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground">{entry.path}</span>
                  </button>
                ))}
              </div>

              {activeSeoEntry && (
                <div className="lg:col-span-8 rounded-xl border p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="seo-path">Route Path</Label>
                      <Input
                        id="seo-path"
                        value={activeSeoEntry.path}
                        onChange={(e) => {
                          const val = e.target.value;
                          const idx = draft.seo.findIndex((s) => s.path === activeSeoEntry.path);
                          if (idx === -1) return;
                          const next = [...draft.seo];
                          next[idx] = { ...activeSeoEntry, path: val };
                          setDraft({ ...draft, seo: next });
                          setSelectedSeoPath(val);
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="seo-robots">Robots Directive</Label>
                      <select
                        id="seo-robots"
                        value={activeSeoEntry.robots}
                        onChange={(e) => {
                          const idx = draft.seo.findIndex((s) => s.path === activeSeoEntry.path);
                          if (idx === -1) return;
                          const next = [...draft.seo];
                          next[idx] = { ...activeSeoEntry, robots: e.target.value as CmsRobotsDirective };
                          setDraft({ ...draft, seo: next });
                        }}
                        className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                      >
                        <option value="index, follow">index, follow (Public &amp; Sitemap)</option>
                        <option value="noindex, follow">noindex, follow (Excluded from Sitemap)</option>
                        <option value="index, nofollow">index, nofollow</option>
                        <option value="noindex, nofollow">noindex, nofollow (Excluded from Sitemap)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="seo-title">Page Title</Label>
                    <Input
                      id="seo-title"
                      value={activeSeoEntry.title}
                      onChange={(e) => {
                        const idx = draft.seo.findIndex((s) => s.path === activeSeoEntry.path);
                        if (idx === -1) return;
                        const next = [...draft.seo];
                        next[idx] = { ...activeSeoEntry, title: e.target.value };
                        setDraft({ ...draft, seo: next });
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="seo-desc">Meta Description</Label>
                    <Textarea
                      id="seo-desc"
                      rows={2}
                      value={activeSeoEntry.description}
                      onChange={(e) => {
                        const idx = draft.seo.findIndex((s) => s.path === activeSeoEntry.path);
                        if (idx === -1) return;
                        const next = [...draft.seo];
                        next[idx] = { ...activeSeoEntry, description: e.target.value };
                        setDraft({ ...draft, seo: next });
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="seo-canonical">Canonical URL Override</Label>
                      <Input
                        id="seo-canonical"
                        placeholder="Optional (defaults to current origin + path)"
                        value={activeSeoEntry.canonicalUrl}
                        onChange={(e) => {
                          const idx = draft.seo.findIndex((s) => s.path === activeSeoEntry.path);
                          if (idx === -1) return;
                          const next = [...draft.seo];
                          next[idx] = { ...activeSeoEntry, canonicalUrl: e.target.value };
                          setDraft({ ...draft, seo: next });
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="seo-og-image">Open Graph Image</Label>
                        <button
                          type="button"
                          onClick={() =>
                            triggerImageUpload("seo", `seo-${activeSeoEntry.path}`, (url) => {
                              setDraft((prev) => {
                                if (!prev) return prev;
                                const idx = prev.seo.findIndex((s) => s.path === activeSeoEntry.path);
                                if (idx === -1) return prev;
                                const next = [...prev.seo];
                                next[idx] = { ...next[idx], ogImage: url };
                                return { ...prev, seo: next };
                              });
                            })
                          }
                          className="text-[11px] text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <ImagePlus className="h-3 w-3" aria-hidden /> Upload
                        </button>
                      </div>
                      <Input
                        id="seo-og-image"
                        value={activeSeoEntry.ogImage}
                        onChange={(e) => {
                          const idx = draft.seo.findIndex((s) => s.path === activeSeoEntry.path);
                          if (idx === -1) return;
                          const next = [...draft.seo];
                          next[idx] = { ...activeSeoEntry, ogImage: e.target.value };
                          setDraft({ ...draft, seo: next });
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="seo-jsonld">Custom JSON-LD Schema (Optional)</Label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={activeSeoEntry.schemaEnabled}
                          onChange={(e) => {
                            const idx = draft.seo.findIndex((s) => s.path === activeSeoEntry.path);
                            if (idx === -1) return;
                            const next = [...draft.seo];
                            next[idx] = { ...activeSeoEntry, schemaEnabled: e.target.checked };
                            setDraft({ ...draft, seo: next });
                          }}
                        />
                        <span>Enable Structured Data</span>
                      </label>
                    </div>
                    <Textarea
                      id="seo-jsonld"
                      rows={3}
                      className="font-mono text-[11px]"
                      placeholder='{"@context":"https://schema.org","@type":"WebPage","name":"..."}'
                      value={activeSeoEntry.customJsonLd}
                      onChange={(e) => {
                        const idx = draft.seo.findIndex((s) => s.path === activeSeoEntry.path);
                        if (idx === -1) return;
                        const next = [...draft.seo];
                        next[idx] = { ...activeSeoEntry, customJsonLd: e.target.value };
                        setDraft({ ...draft, seo: next });
                      }}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: ANNOUNCEMENTS */}
        <TabsContent value="announcements" className="mt-0 space-y-4">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Site-Wide Announcements ({draft.announcements.length})</CardTitle>
                <CardDescription>
                  Create banner announcements with enable/disable switches and optional visibility schedules.
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const nextAnn: CmsAnnouncementItem = {
                      id: makeId("ann"),
                      message: "New: Try our updated 17-check deterministic ATS analyzer.",
                      ctaLabel: "Try ATS Checker",
                      ctaUrl: "/ats-resume-checker",
                      variant: "info",
                      enabled: true,
                      dismissible: true,
                      startsAt: null,
                      endsAt: null,
                    };
                    setDraft({ ...draft, announcements: [nextAnn, ...draft.announcements] });
                  }}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" aria-hidden /> New Announcement
                </Button>
                <Button type="button" size="sm" disabled={saving} onClick={() => void saveSection("announcements")}>
                  <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Save Announcements Draft
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {draft.announcements.length === 0 ? (
                <p className="text-muted-foreground py-6 text-center">
                  No announcements configured. Click &ldquo;New Announcement&rdquo; to display a top banner on public pages.
                </p>
              ) : (
                draft.announcements.map((ann, idx) => (
                  <div key={ann.id} className="rounded-lg border p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ann.enabled}
                            onChange={(e) => {
                              const next = [...draft.announcements];
                              next[idx] = { ...ann, enabled: e.target.checked };
                              setDraft({ ...draft, announcements: next });
                            }}
                          />
                          <span>Enabled</span>
                        </label>
                        <select
                          aria-label="Announcement variant"
                          value={ann.variant}
                          onChange={(e) => {
                            const next = [...draft.announcements];
                            next[idx] = {
                              ...ann,
                              variant: e.target.value as "info" | "success" | "warning",
                            };
                            setDraft({ ...draft, announcements: next });
                          }}
                          className="h-7 rounded border bg-background px-2 text-xs"
                        >
                          <option value="info">Info</option>
                          <option value="success">Success</option>
                          <option value="warning">Warning</option>
                        </select>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ann.dismissible}
                            onChange={(e) => {
                              const next = [...draft.announcements];
                              next[idx] = { ...ann, dismissible: e.target.checked };
                              setDraft({ ...draft, announcements: next });
                            }}
                          />
                          <span>Dismissible</span>
                        </label>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            announcements: draft.announcements.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    </div>

                    <Input
                      aria-label={`Announcement ${idx + 1} Message`}
                      placeholder="Announcement banner message…"
                      value={ann.message}
                      onChange={(e) => {
                        const next = [...draft.announcements];
                        next[idx] = { ...ann, message: e.target.value };
                        setDraft({ ...draft, announcements: next });
                      }}
                    />

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <Input
                        placeholder="CTA Label (optional)"
                        value={ann.ctaLabel}
                        onChange={(e) => {
                          const next = [...draft.announcements];
                          next[idx] = { ...ann, ctaLabel: e.target.value };
                          setDraft({ ...draft, announcements: next });
                        }}
                      />
                      <Input
                        placeholder="CTA URL (/path or https://…)"
                        value={ann.ctaUrl}
                        onChange={(e) => {
                          const next = [...draft.announcements];
                          next[idx] = { ...ann, ctaUrl: e.target.value };
                          setDraft({ ...draft, announcements: next });
                        }}
                      />
                      <Input
                        type="datetime-local"
                        aria-label="Schedule start time"
                        value={toLocalDateTimeInput(ann.startsAt)}
                        onChange={(e) => {
                          const next = [...draft.announcements];
                          next[idx] = {
                            ...ann,
                            startsAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                          };
                          setDraft({ ...draft, announcements: next });
                        }}
                      />
                      <Input
                        type="datetime-local"
                        aria-label="Schedule end time"
                        value={toLocalDateTimeInput(ann.endsAt)}
                        onChange={(e) => {
                          const next = [...draft.announcements];
                          next[idx] = {
                            ...ann,
                            endsAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                          };
                          setDraft({ ...draft, announcements: next });
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: CONTACT & COMPANY */}
        <TabsContent value="contact" className="mt-0">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base">Contact &amp; Company Information</CardTitle>
                <CardDescription>
                  Powers /contact support channels, footer brand summary, social links, and Organization JSON-LD.
                </CardDescription>
              </div>
              <Button type="button" size="sm" disabled={saving} onClick={() => void saveSection("contact")}>
                <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Save Contact Draft
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cms-company-name">Company / Brand Name</Label>
                  <Input
                    id="cms-company-name"
                    value={draft.contact.companyName}
                    onChange={(e) =>
                      setDraft({ ...draft, contact: { ...draft.contact, companyName: e.target.value } })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cms-support-email">Support Email</Label>
                  <Input
                    id="cms-support-email"
                    type="email"
                    value={draft.contact.supportEmail}
                    onChange={(e) =>
                      setDraft({ ...draft, contact: { ...draft.contact, supportEmail: e.target.value } })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cms-location">Location / Workspace Note</Label>
                  <Input
                    id="cms-location"
                    value={draft.contact.location}
                    onChange={(e) =>
                      setDraft({ ...draft, contact: { ...draft.contact, location: e.target.value } })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cms-response-time">Response Time Description</Label>
                  <Input
                    id="cms-response-time"
                    value={draft.contact.responseTime}
                    onChange={(e) =>
                      setDraft({ ...draft, contact: { ...draft.contact, responseTime: e.target.value } })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cms-tagline">Footer Company Tagline</Label>
                <Textarea
                  id="cms-tagline"
                  rows={2}
                  value={draft.contact.tagline}
                  onChange={(e) =>
                    setDraft({ ...draft, contact: { ...draft.contact, tagline: e.target.value } })
                  }
                />
              </div>

              <div className="space-y-2.5 pt-2 border-t">
                <div className="flex items-center justify-between">
                  <Label>Social Media Links</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const nextSocial: CmsSocialLink = {
                        id: makeId("social"),
                        platform: "LinkedIn",
                        label: "LinkedIn",
                        url: "https://linkedin.com",
                      };
                      setDraft({
                        ...draft,
                        contact: {
                          ...draft.contact,
                          socialLinks: [...draft.contact.socialLinks, nextSocial],
                        },
                      });
                    }}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" aria-hidden /> Add Link
                  </Button>
                </div>
                <div className="space-y-2">
                  {draft.contact.socialLinks.map((s, idx) => (
                    <div key={s.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center">
                      <Input
                        className="sm:col-span-3"
                        placeholder="Platform"
                        value={s.platform}
                        onChange={(e) => {
                          const next = [...draft.contact.socialLinks];
                          next[idx] = { ...s, platform: e.target.value };
                          setDraft({ ...draft, contact: { ...draft.contact, socialLinks: next } });
                        }}
                      />
                      <Input
                        className="sm:col-span-3"
                        placeholder="Display Label"
                        value={s.label}
                        onChange={(e) => {
                          const next = [...draft.contact.socialLinks];
                          next[idx] = { ...s, label: e.target.value };
                          setDraft({ ...draft, contact: { ...draft.contact, socialLinks: next } });
                        }}
                      />
                      <Input
                        className="sm:col-span-5"
                        placeholder="https://…"
                        value={s.url}
                        onChange={(e) => {
                          const next = [...draft.contact.socialLinks];
                          next[idx] = { ...s, url: e.target.value };
                          setDraft({ ...draft, contact: { ...draft.contact, socialLinks: next } });
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive sm:col-span-1"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            contact: {
                              ...draft.contact,
                              socialLinks: draft.contact.socialLinks.filter((_, i) => i !== idx),
                            },
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* PREVIEW DRAFT DIALOG */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[88dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" aria-hidden />
              CMS Draft Preview (Unpublished Snapshot)
            </DialogTitle>
            <DialogDescription>
              Inspect how your staged announcements, hero, features, FAQs, and contact details look before publishing live.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-xs">
            {draft.announcements.filter((a) => a.enabled).length > 0 && (
              <div className="space-y-1.5">
                <p className="font-semibold text-muted-foreground uppercase text-[10px]">Enabled Announcements</p>
                {draft.announcements
                  .filter((a) => a.enabled)
                  .map((a) => (
                    <div key={a.id} className="rounded-lg border bg-primary/10 px-3 py-2 flex items-center justify-between gap-2">
                      <span>{a.message}</span>
                      {a.ctaLabel && <span className="font-semibold underline">{a.ctaLabel}</span>}
                    </div>
                  ))}
              </div>
            )}

            <div className="rounded-xl border p-5 space-y-3 bg-muted/20 text-center">
              {hp.heroBadge && (
                <Badge variant="outline" className="text-[10px]">
                  {hp.heroBadge}
                </Badge>
              )}
              <h2 className="text-xl font-bold tracking-tight">{hp.heroTitle}</h2>
              <p className="text-muted-foreground max-w-xl mx-auto">{hp.heroDescription}</p>
              <div className="flex justify-center gap-2 pt-1">
                <Badge>{hp.primaryCtaText}</Badge>
                {hp.secondaryCtaText && <Badge variant="outline">{hp.secondaryCtaText}</Badge>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {hp.stats.map((s) => (
                <div key={s.id} className="rounded-lg border p-3">
                  <p className="text-sm font-bold">{s.value}</p>
                  <p className="font-medium">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border p-3 space-y-1">
              <p className="font-semibold">
                FAQs: {draft.faqs.length} total ({draft.faqs.filter((f) => f.showOnLanding).length} shown on homepage)
              </p>
              <p className="text-muted-foreground">
                Contact: {draft.contact.companyName} · {draft.contact.supportEmail} · {draft.contact.socialLinks.length} social link(s)
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPreviewOpen(false)}>
              Close Preview
            </Button>
            <Button
              type="button"
              disabled={publishing}
              onClick={() => {
                setPreviewOpen(false);
                void handlePublish();
              }}
            >
              Publish Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
