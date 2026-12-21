import { Suspense, useEffect, useRef, useState } from "react";
import { AlertTriangle, Crown, ImagePlus, Loader2, Trash2, Upload } from "lucide-react";

import { adminApi, type AdminTemplateRecord, type TemplateDesignTokens } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { ResumePreview } from "@/components/resumes/ResumePreview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { resolveAvatarUrl } from "@/lib/utils";
import { sampleResume } from "@/templates";
import { toast } from "@/lib/toast";
import { lazyWithRetry } from "@/utils/lazyWithRetry";
import type { Portfolio } from "@/types/portfolio";

const PortfolioRenderer = lazyWithRetry(() =>
  import("@/components/portfolios/PortfolioRenderer").then((m) => ({ default: m.PortfolioRenderer })),
);

const SAMPLE_PORTFOLIO_PREVIEW: Partial<Portfolio> = {
  title: "Alex Rivera — Staff Engineer",
  slug: "alex-rivera-preview",
  status: "published",
  profile: {
    fullName: "Alex Rivera",
    headline: "Staff Full-Stack Engineer & Design Systems Architect",
    bio: "Building resilient cloud platforms, developer tooling, and high-craft interactive interfaces.",
    email: "alex@example.com",
    location: "San Francisco, CA",
  },
  skills: [
    { name: "TypeScript", category: "Languages", level: "expert" },
    { name: "React", category: "Frontend", level: "expert" },
    { name: "Node.js", category: "Backend", level: "advanced" },
    { name: "PostgreSQL", category: "Databases", level: "advanced" },
  ],
  projects: [
    {
      title: "Orbit UI Engine",
      description: "Accessible multi-theme component architecture powering 40+ internal applications.",
      tags: ["React", "TypeScript", "Tailwind"],
      featured: true,
    },
    {
      title: "Pulse Telemetry",
      description: "Real-time distributed trace collector processing 120k events/sec.",
      tags: ["Go", "Kafka", "TimescaleDB"],
      featured: true,
    },
  ],
  experience: [
    {
      title: "Staff Software Engineer",
      company: "Vertex Cloud",
      startDate: "2022",
      endDate: "Present",
      current: true,
      description: "Lead frontend platform team and developer experience tooling.",
    },
  ],
};

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const DEFAULT_CATEGORIES: Record<"resume" | "portfolio", string[]> = {
  resume: ["Classic", "Modern", "Executive", "ATS Safe", "Technical", "Creative"],
  portfolio: ["creative", "technical", "minimal"],
};

export function AdminTemplateFormDialog({
  open,
  mode,
  defaultType,
  editing,
  renderers,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  mode: "create" | "edit";
  defaultType: "resume" | "portfolio";
  editing: AdminTemplateRecord | null;
  renderers: { resume: string[]; portfolio: string[] };
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<"resume" | "portfolio">(defaultType);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Modern");
  const [baseRendererId, setBaseRendererId] = useState("");
  const [previewImage, setPreviewImage] = useState("");
  const [tier, setTier] = useState<"free" | "premium">("free");
  const [isActive, setIsActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [sortOrder, setSortOrder] = useState<string>("");
  const [badge, setBadge] = useState("");
  const [accentColor, setAccentColor] = useState("#2563eb");
  const [fontFamily, setFontFamily] = useState("Inter");
  const [fontSize, setFontSize] = useState("14px");
  const [themeMode, setThemeMode] = useState<"" | "light" | "dark" | "system">("dark");

  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && editing) {
      setType(editing.type);
      setName(editing.name);
      setSlug(editing.slug);
      setSlugManuallyEdited(true);
      setDescription(editing.description || "");
      setCategory(editing.category || (editing.type === "portfolio" ? "creative" : "Modern"));
      setBaseRendererId(editing.baseRendererId);
      setPreviewImage(editing.previewImage || "");
      setTier(editing.tier || "free");
      setIsActive(editing.isActive);
      setIsDefault(editing.isDefault);
      setSortOrder(String(editing.sortOrder ?? 1));
      setBadge(editing.badge || "");
      setAccentColor(editing.designTokens?.accentColor || editing.designTokens?.primaryColor || "#2563eb");
      setFontFamily(editing.designTokens?.fontFamily || "Inter");
      setFontSize(editing.designTokens?.fontSize || "14px");
      setThemeMode((editing.designTokens?.theme as "" | "light" | "dark" | "system") || "dark");
    } else {
      setType(defaultType);
      setName("");
      setSlug("");
      setSlugManuallyEdited(false);
      setDescription("");
      setCategory(defaultType === "portfolio" ? "creative" : "Modern");
      setBaseRendererId(
        defaultType === "portfolio" ? renderers.portfolio[0] || "spotlight" : renderers.resume[0] || "classic-rose-serif",
      );
      setPreviewImage("");
      setTier("free");
      setIsActive(true);
      setIsDefault(false);
      setSortOrder("");
      setBadge("");
      setAccentColor(defaultType === "portfolio" ? "#e3141f" : "#2563eb");
      setFontFamily("Inter");
      setFontSize("14px");
      setThemeMode("dark");
    }
  }, [open, mode, editing, defaultType, renderers]);

  const handleTypeSwitch = (nextType: "resume" | "portfolio") => {
    setType(nextType);
    setCategory(nextType === "portfolio" ? "creative" : "Modern");
    setBaseRendererId(
      nextType === "portfolio" ? renderers.portfolio[0] || "spotlight" : renderers.resume[0] || "classic-rose-serif",
    );
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (mode === "create" && !slugManuallyEdited) {
      setSlug(slugifyName(val));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const uploadedPath = await adminApi.uploadTemplatePreview(file);
      setPreviewImage(uploadedPath);
      toast.success("Preview image uploaded");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const designTokens: TemplateDesignTokens =
      type === "resume"
        ? { accentColor: accentColor.trim(), fontFamily: fontFamily.trim(), fontSize: fontSize.trim() }
        : { primaryColor: accentColor.trim(), fontFamily: fontFamily.trim(), theme: themeMode || "system" };

    setSaving(true);
    try {
      if (mode === "create") {
        await adminApi.createTemplate({
          slug: slug.trim().toLowerCase(),
          type,
          name: name.trim(),
          description: description.trim(),
          category: category.trim(),
          baseRendererId,
          previewImage: previewImage.trim(),
          tier,
          isActive,
          isDefault,
          ...(sortOrder.trim() ? { sortOrder: Number(sortOrder) } : {}),
          badge: badge.trim(),
          designTokens,
        });
        toast.success(`Created template "${name.trim()}"`);
      } else if (editing) {
        await adminApi.updateTemplate(editing.id, {
          name: name.trim(),
          description: description.trim(),
          category: category.trim(),
          baseRendererId,
          previewImage: previewImage.trim(),
          tier,
          isActive,
          isDefault,
          ...(sortOrder.trim() ? { sortOrder: Number(sortOrder) } : {}),
          badge: badge.trim(),
          designTokens,
        });
        toast.success(`Updated template "${name.trim()}"`);
      }
      onOpenChange(false);
      onSaved();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const rendererChoices = type === "portfolio" ? renderers.portfolio : renderers.resume;
  const categoryOptions = DEFAULT_CATEGORIES[type];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add Dynamic Template" : `Edit ${editing?.name}`}</DialogTitle>
          <DialogDescription>
            Register a database-backed template linked to a verified layout renderer and design tokens. Changes propagate live across pickers, previews, and PDF/ZIP exports.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tpl-type">Template Type</Label>
              <select
                id="tpl-type"
                disabled={mode === "edit"}
                value={type}
                onChange={(e) => handleTypeSwitch(e.target.value as "resume" | "portfolio")}
                className="h-9 w-full rounded-md border bg-background px-2.5 text-xs disabled:opacity-60"
              >
                <option value="resume">Resume Template</option>
                <option value="portfolio">Portfolio Template</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-renderer">Base Rendering Engine</Label>
              <select
                id="tpl-renderer"
                value={baseRendererId}
                onChange={(e) => setBaseRendererId(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-2.5 text-xs font-mono"
              >
                {rendererChoices.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tpl-name">Template Name</Label>
              <Input
                id="tpl-name"
                required
                placeholder="e.g. Emerald Executive"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-slug">Template Slug / ID</Label>
              <Input
                id="tpl-slug"
                required
                disabled={mode === "edit"}
                placeholder="e.g. emerald-executive"
                value={slug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tpl-desc">Description</Label>
            <textarea
              id="tpl-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary of layout, ideal role, and visual hierarchy..."
              className="w-full rounded-md border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="tpl-category">Category</Label>
              <select
                id="tpl-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
              >
                {Array.from(new Set([...categoryOptions, category])).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-tier">Access Tier</Label>
              <select
                id="tpl-tier"
                value={tier}
                onChange={(e) => setTier(e.target.value as "free" | "premium")}
                className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
              >
                <option value="free">Free</option>
                <option value="premium">Premium</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-order">Display Order</Label>
              <Input
                id="tpl-order"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                placeholder="Auto"
              />
            </div>
          </div>

          {/* Design Tokens powering real rendering */}
          <div className="rounded-lg border border-border/75 bg-muted/20 p-3 space-y-3">
            <div className="text-xs font-semibold">Visual Design Tokens (Live Preview & Export)</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="tpl-color">{type === "resume" ? "Accent Color" : "Primary Color"}</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="tpl-color"
                    type="color"
                    value={accentColor || "#2563eb"}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-9 w-11 rounded border bg-background p-0.5 cursor-pointer shrink-0"
                  />
                  <Input
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="font-mono text-xs h-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tpl-font">Font Family</Label>
                <Input
                  id="tpl-font"
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  placeholder="Inter / Georgia / Lora"
                  className="h-9 text-xs"
                />
              </div>

              {type === "resume" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="tpl-fontsize">Base Font Size</Label>
                  <select
                    id="tpl-fontsize"
                    value={fontSize}
                    onChange={(e) => setFontSize(e.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                  >
                    <option value="13px">13px (Compact)</option>
                    <option value="13.5px">13.5px (Dense)</option>
                    <option value="14px">14px (Standard)</option>
                    <option value="15px">15px (Spacious)</option>
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="tpl-theme">Default Theme</Label>
                  <select
                    id="tpl-theme"
                    value={themeMode}
                    onChange={(e) => setThemeMode(e.target.value as "" | "light" | "dark" | "system")}
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                  >
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                    <option value="system">System</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Preview Image Upload */}
          <div className="space-y-2">
            <Label>Preview Thumbnail Image (Optional — falls back to live miniature render if blank)</Label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                placeholder="/uploads/templates/... or https://..."
                value={previewImage}
                onChange={(e) => setPreviewImage(e.target.value)}
                className="text-xs flex-1"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => void handleFileChange(e)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingImage ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
                ) : (
                  <Upload className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                )}
                Upload Image
              </Button>
              {previewImage && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setPreviewImage("")}>
                  Clear
                </Button>
              )}
            </div>
            {previewImage && (
              <div className="mt-1.5 flex items-center gap-3 rounded-lg border p-2 bg-muted/20">
                <img
                  src={resolveAvatarUrl(previewImage)}
                  alt="Preview thumbnail"
                  className="h-14 w-20 rounded object-cover border"
                />
                <span className="text-[11px] font-mono text-muted-foreground truncate">{previewImage}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tpl-badge">Badge Label (Optional)</Label>
              <Input
                id="tpl-badge"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="e.g. ATS Safe, New"
                className="text-xs h-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-5 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  disabled={isDefault}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Active / Visible</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => {
                    setIsDefault(e.target.checked);
                    if (e.target.checked) setIsActive(true);
                  }}
                />
                <span>Set as Default</span>
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !name.trim() || !slug.trim()}>
              {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
              {mode === "create" ? "Create Template" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminTemplatePreviewDialog({
  template,
  onOpenChange,
}: {
  template: AdminTemplateRecord | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={template !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span>{template?.name}</span>
            <Badge variant="outline" className="text-[11px] font-mono">
              {template?.slug}
            </Badge>
            <Badge variant={template?.tier === "premium" ? "default" : "secondary"} className="text-[11px] capitalize">
              {template?.tier === "premium" && <Crown className="mr-1 h-3 w-3" aria-hidden />}
              {template?.tier}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Live engine preview using base renderer <code className="font-mono">{template?.baseRendererId}</code> and stored design tokens.
          </DialogDescription>
        </DialogHeader>

        {template && (
          <div className="space-y-4">
            {template.previewImage && (
              <div className="rounded-lg border p-3 bg-muted/20 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden />
                  Uploaded Preview Image
                </div>
                <img
                  src={resolveAvatarUrl(template.previewImage)}
                  alt={`${template.name} preview`}
                  className="max-h-72 rounded-md border object-contain mx-auto"
                />
              </div>
            )}

            <div className="rounded-xl border bg-muted/30 p-3 overflow-hidden">
              <div className="text-xs font-medium text-muted-foreground mb-2">
                Live Interactive {template.type === "resume" ? "A4 Resume" : "Portfolio"} Render
              </div>
              {template.type === "resume" ? (
                <div className="mx-auto max-w-[680px]">
                  <ResumePreview
                    data={{
                      ...sampleResume,
                      resolvedTemplate: {
                        baseRendererId: template.baseRendererId,
                        designTokens: template.designTokens,
                      },
                    }}
                    template={template.slug}
                    theme={{
                      accentColor: template.designTokens?.accentColor,
                      fontSize: template.designTokens?.fontSize,
                    }}
                    customization={{
                      ...(template.designTokens?.fontFamily ? { fontFamily: template.designTokens.fontFamily } : {}),
                      ...(template.designTokens?.accentColor ? { accentColor: template.designTokens.accentColor } : {}),
                    }}
                  />
                </div>
              ) : (
                <div className="max-h-[540px] overflow-y-auto rounded-lg border bg-background">
                  <Suspense
                    fallback={<div className="p-12 text-center text-xs text-muted-foreground">Rendering live portfolio preview…</div>}
                  >
                    <PortfolioRenderer
                      portfolio={{
                        ...SAMPLE_PORTFOLIO_PREVIEW,
                        design: {
                          template: template.slug as NonNullable<Portfolio["design"]>["template"],
                          theme:
                            (template.designTokens?.theme === "light" || template.designTokens?.theme === "dark"
                              ? template.designTokens.theme
                              : "dark"),
                          primaryColor: template.designTokens?.primaryColor || "#e3141f",
                          fontFamily: template.designTokens?.fontFamily || "Inter",
                        },
                        resolvedTemplate: {
                          baseRendererId: template.baseRendererId,
                          designTokens: template.designTokens,
                        },
                      } as Partial<Portfolio>}
                      previewMode="desktop"
                    />
                  </Suspense>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AdminDeleteTemplateDialog({
  target,
  allSameTypeTemplates,
  onOpenChange,
  onDeleted,
}: {
  target: AdminTemplateRecord | null;
  allSameTypeTemplates: AdminTemplateRecord[];
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}) {
  const [migrateToSlug, setMigrateToSlug] = useState("");
  const [deleting, setDeleting] = useState(false);

  const alternatives = allSameTypeTemplates.filter((t) => t.id !== target?.id);

  useEffect(() => {
    setMigrateToSlug(alternatives[0]?.slug || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.id]);

  const requiresMigration = Boolean(target && target.usageCount > 0);
  const canSubmit = Boolean(target && (!requiresMigration || migrateToSlug));

  const handleDelete = async () => {
    if (!target || !canSubmit || deleting) return;
    setDeleting(true);
    try {
      const res = await adminApi.deleteTemplate(target.id, requiresMigration ? migrateToSlug : undefined);
      toast.success(
        res.migratedCount > 0
          ? `Migrated ${res.migratedCount} record(s) to "${res.migratedTo}" and deleted "${target.name}"`
          : `Deleted unused template "${target.name}"`,
      );
      onOpenChange(false);
      onDeleted();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive shrink-0" aria-hidden />
            {requiresMigration ? "Migrate References & Delete Template?" : "Delete Unused Template?"}
          </DialogTitle>
          <DialogDescription>
            {requiresMigration ? (
              <>
                <strong>{target?.name}</strong> (<code className="font-mono">{target?.slug}</code>) is actively referenced by{" "}
                <strong>{target?.usageCount}</strong> {target?.type}(s). Choose a replacement template so existing user records migrate cleanly without broken layouts.
              </>
            ) : (
              <>
                Permanently remove <strong>{target?.name}</strong> (<code className="font-mono">{target?.slug}</code>)? No resumes or portfolios reference it.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {requiresMigration && (
          <div className="space-y-1.5 py-1">
            <Label htmlFor="migrate-target-select">Replacement Target Template</Label>
            <select
              id="migrate-target-select"
              value={migrateToSlug}
              onChange={(e) => setMigrateToSlug(e.target.value)}
              className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
            >
              {alternatives.map((alt) => (
                <option key={alt.id} value={alt.slug}>
                  {alt.name} ({alt.slug})
                </option>
              ))}
            </select>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" disabled={deleting} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" disabled={!canSubmit || deleting} onClick={() => void handleDelete()}>
            {deleting ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : (
              <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            )}
            {requiresMigration ? "Migrate & Delete" : "Delete Template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
