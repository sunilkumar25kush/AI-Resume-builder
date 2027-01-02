import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Eye,
  EyeOff,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  MoveHorizontal,
  Palette,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { githubReadmeApi } from "@/api/githubReadme";
import { getApiErrorMessage } from "@/api/client";
import { resolveVisualElements } from "@/components/githubReadme/compiler";
import { BUILTIN_README_ASSETS } from "@/components/githubReadme/templates/assetsCatalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { GithubReadme, ReadmeAssetItem, ReadmeVisualElement } from "@/types";

interface VisualElementsPanelProps {
  doc: Partial<GithubReadme>;
  selectedVisualId: string | null;
  onSelectVisualId: (id: string) => void;
  onUpdateDoc: (updates: Partial<GithubReadme>) => void;
}

const WIDTH_PERCENT_PRESETS = ["50%", "75%", "88%", "92%", "100%"];
const WIDTH_PIXEL_PRESETS = ["110px", "165px", "215px", "260px", "320px"];
const BACKGROUND_SWATCHES = ["", "#0d1117", "#161b22", "#1d2021", "#2b0909"];

export function VisualElementsPanel({
  doc,
  selectedVisualId,
  onSelectVisualId,
  onUpdateDoc,
}: VisualElementsPanelProps) {
  const elements = useMemo(() => resolveVisualElements(doc), [doc]);
  const activeElement = useMemo(
    () => elements.find((el) => el.id === selectedVisualId) || elements[0] || null,
    [elements, selectedVisualId],
  );

  const [uploading, setUploading] = useState(false);
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [assetTab, setAssetTab] = useState<"project" | "uploads">("project");
  const [assetCat, setAssetCat] = useState<"all" | "banners" | "illustrations" | "dividers">("all");
  const [userAssets, setUserAssets] = useState<ReadmeAssetItem[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (assetModalOpen && assetTab === "uploads") {
      setLoadingAssets(true);
      githubReadmeApi
        .listAssets()
        .then(setUserAssets)
        .catch(() => {})
        .finally(() => setLoadingAssets(false));
    }
  }, [assetModalOpen, assetTab]);

  const commitElementUpdate = (elementId: string, patch: Partial<ReadmeVisualElement>) => {
    const nextList = elements.map((el) => (el.id === elementId ? { ...el, ...patch } : el));
    const updates: Partial<GithubReadme> = { visualElements: nextList };
    const updatedTarget = nextList.find((el) => el.id === elementId);
    if (updatedTarget?.id === "banner") {
      updates.bannerUrl = updatedTarget.visible ? updatedTarget.url : "";
    }
    if (updatedTarget?.id === "mascot") {
      updates.gifUrl = updatedTarget.visible ? updatedTarget.url : "";
    }
    onUpdateDoc(updates);
  };

  const handleUploadImage = async (file: File) => {
    if (!activeElement) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size exceeds 5MB limit");
      return;
    }
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];
    if (!allowed.includes(file.type)) {
      toast.error("Unsupported format. Use PNG, JPG, WebP, GIF, or SVG.");
      return;
    }

    setUploading(true);
    try {
      const res = await githubReadmeApi.uploadAsset(file);
      commitElementUpdate(activeElement.id, { url: res.url, visible: true });
      toast.success(res.deduplicated ? "Reused existing uploaded asset!" : "Image uploaded cleanly!");
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err) || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleRestoreDefault = () => {
    if (!activeElement) return;
    commitElementUpdate(activeElement.id, {
      url: activeElement.defaultUrl,
      visible: true,
      opacity: 100,
      background: "",
      spacing: "normal",
      align: "center",
    });
    toast.success(`Restored default ${activeElement.label}`);
  };

  const handleDeleteUserAsset = async (assetId: string) => {
    try {
      await githubReadmeApi.deleteAsset(assetId);
      setUserAssets((prev) => prev.filter((a) => a._id !== assetId));
      toast.success("Asset removed from library");
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err) || "Could not remove asset");
    }
  };

  const filteredProjectAssets = useMemo(() => {
    if (assetCat === "all") return BUILTIN_README_ASSETS;
    return BUILTIN_README_ASSETS.filter((a) => a.category === assetCat);
  }, [assetCat]);

  if (elements.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-muted-foreground space-y-2">
        <ImageIcon className="h-8 w-8 mx-auto opacity-40" />
        <p className="font-semibold text-foreground">No Visual Elements Configured</p>
        <p>Select a template from the Template Switcher to customize banners and illustrations.</p>
      </div>
    );
  }

  const caps = activeElement?.capabilities || {};
  const isPixelSized = Boolean(activeElement?.width?.endsWith("px") || activeElement?.kind === "illustration" || activeElement?.kind === "badge_art");
  const sizePresets = isPixelSized ? WIDTH_PIXEL_PRESETS : WIDTH_PERCENT_PRESETS;

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 space-y-4 text-xs">
      {/* Element Selector List */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Template Visual Objects ({elements.length})
          </Label>
          <span className="text-[10px] text-muted-foreground">Tip: click objects in Preview</span>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {elements.map((el) => {
            const isSelected = activeElement?.id === el.id;
            return (
              <button
                key={el.id}
                type="button"
                onClick={() => onSelectVisualId(el.id)}
                className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-all cursor-pointer ${
                  isSelected
                    ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                    : "border-border/70 bg-card/70 hover:border-primary/40"
                }`}
              >
                <div className="h-9 w-12 rounded border border-border/60 bg-[#0d1117] flex items-center justify-center overflow-hidden shrink-0">
                  {el.url ? (
                    <img src={el.url} alt={el.alt} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <ImageIcon className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-foreground truncate">{el.label}</span>
                    {!el.visible && (
                      <Badge variant="outline" className="text-[9px] px-1 py-0 text-muted-foreground">
                        Hidden
                      </Badge>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground capitalize font-mono">
                    {el.kind} • {el.width || "auto"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Element Inspector */}
      {activeElement && (
        <div className="border-t border-border/70 pt-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-sm text-foreground">{activeElement.label}</h4>
              <p className="text-[11px] text-muted-foreground">Changes apply to this README only.</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Switch
                checked={activeElement.visible}
                onCheckedChange={(checked) =>
                  commitElementUpdate(activeElement.id, { visible: checked })
                }
              />
              {activeElement.visible ? (
                <Eye className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
              )}
            </div>
          </div>

          {/* Preview Box & Quick Actions */}
          <div className="rounded-lg border border-border/80 bg-[#0d1117] p-3 flex flex-col items-center gap-2.5">
            {activeElement.visible && activeElement.url ? (
              <img
                src={activeElement.url}
                alt={activeElement.alt}
                className="max-h-28 max-w-full object-contain rounded"
                style={{ opacity: (activeElement.opacity ?? 100) / 100 }}
              />
            ) : (
              <div className="py-5 text-center text-neutral-500 text-[11px]">
                Element currently hidden
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 w-full">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="h-7 text-[11px] gap-1 cursor-pointer"
              >
                {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                <span>{uploading ? "Uploading..." : "Upload Image"}</span>
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadImage(f);
                  e.target.value = "";
                }}
              />

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setAssetModalOpen(true)}
                className="h-7 text-[11px] gap-1 cursor-pointer"
              >
                <FolderOpen className="h-3 w-3" />
                <span>Asset Library</span>
              </Button>
            </div>
          </div>

          {/* URL & Alt Text */}
          <div className="space-y-2.5">
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Image URL</Label>
              <Input
                value={activeElement.url}
                onChange={(e) => commitElementUpdate(activeElement.id, { url: e.target.value })}
                placeholder="https://... or /readme-assets/..."
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Alt Text (Accessibility & SEO)</Label>
              <Input
                value={activeElement.alt}
                onChange={(e) => commitElementUpdate(activeElement.id, { alt: e.target.value })}
                placeholder="Describe this visual element"
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* Size Controls */}
          {caps.resize && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-semibold">Width & Scale</Label>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {activeElement.width || "auto"}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {sizePresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => commitElementUpdate(activeElement.id, { width: preset })}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                      activeElement.width === preset
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/50 hover:bg-muted border-border/70 text-foreground"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Input
                  value={activeElement.width || ""}
                  onChange={(e) => commitElementUpdate(activeElement.id, { width: e.target.value })}
                  placeholder="Width (e.g. 92% or 220px)"
                  className="h-7 text-[11px] font-mono"
                />
                <Input
                  value={activeElement.height || ""}
                  onChange={(e) => commitElementUpdate(activeElement.id, { height: e.target.value })}
                  placeholder="Height (optional, auto)"
                  className="h-7 text-[11px] font-mono"
                />
              </div>
            </div>
          )}

          {/* Alignment & Position */}
          {(caps.align || caps.position) && (
            <div className="grid grid-cols-2 gap-2.5">
              {caps.align && (
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold">Alignment</Label>
                  <div className="grid grid-cols-3 border border-border/70 rounded-md overflow-hidden">
                    {(["left", "center", "right"] as const).map((al) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() => commitElementUpdate(activeElement.id, { align: al })}
                        className={`h-7 flex items-center justify-center cursor-pointer transition-colors ${
                          (activeElement.align || "center") === al
                            ? "bg-primary text-primary-foreground"
                            : "bg-card hover:bg-muted text-muted-foreground"
                        }`}
                        title={`Align ${al}`}
                      >
                        {al === "left" ? (
                          <AlignLeft className="h-3.5 w-3.5" />
                        ) : al === "center" ? (
                          <AlignCenter className="h-3.5 w-3.5" />
                        ) : (
                          <AlignRight className="h-3.5 w-3.5" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {caps.position && (
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold flex items-center gap-1">
                    <MoveHorizontal className="h-3 w-3" />
                    <span>Column Side</span>
                  </Label>
                  <div className="grid grid-cols-2 border border-border/70 rounded-md overflow-hidden">
                    {(["left", "right"] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => commitElementUpdate(activeElement.id, { position: pos })}
                        className={`h-7 text-[11px] font-medium capitalize cursor-pointer transition-colors ${
                          (activeElement.position || "right") === pos
                            ? "bg-primary text-primary-foreground"
                            : "bg-card hover:bg-muted text-muted-foreground"
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Spacing */}
          {caps.spacing && (
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Spacing</Label>
              <Select
                value={activeElement.spacing || "normal"}
                onValueChange={(val: "compact" | "normal" | "relaxed") =>
                  commitElementUpdate(activeElement.id, { spacing: val })
                }
              >
                <SelectTrigger className="h-7 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="compact">Compact spacing</SelectItem>
                  <SelectItem value="normal">Normal spacing</SelectItem>
                  <SelectItem value="relaxed">Relaxed spacing</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Opacity & Background */}
          {(caps.opacity || caps.background) && (
            <div className="space-y-2.5 p-2.5 rounded-lg border border-border/60 bg-muted/20">
              {caps.opacity && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-[11px] font-semibold">Preview Opacity</Label>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {activeElement.opacity ?? 100}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={100}
                    step={5}
                    value={activeElement.opacity ?? 100}
                    onChange={(e) =>
                      commitElementUpdate(activeElement.id, { opacity: Number(e.target.value) })
                    }
                    className="w-full accent-primary cursor-pointer"
                  />
                </div>
              )}

              {caps.background && (
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold flex items-center gap-1">
                    <Palette className="h-3 w-3" />
                    <span>Frame Backdrop Tint</span>
                  </Label>
                  <div className="flex items-center gap-1.5">
                    {BACKGROUND_SWATCHES.map((hex) => (
                      <button
                        key={hex || "none"}
                        type="button"
                        onClick={() => commitElementUpdate(activeElement.id, { background: hex })}
                        className={`h-6 w-6 rounded border cursor-pointer flex items-center justify-center text-[9px] ${
                          (activeElement.background || "") === hex
                            ? "border-primary ring-2 ring-primary/30"
                            : "border-border"
                        }`}
                        style={{ backgroundColor: hex || "transparent" }}
                        title={hex || "Transparent / None"}
                      >
                        {!hex && "∅"}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[10px] text-muted-foreground leading-snug">
                Note: GitHub strips custom inline CSS (`opacity`, `background-color`) in rendered repos, while keeping width, alignment, and images intact.
              </p>
            </div>
          )}

          {/* Remove / Restore Default Buttons */}
          <div className="flex items-center gap-2 pt-1">
            {caps.remove && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  commitElementUpdate(activeElement.id, { visible: !activeElement.visible })
                }
                className="flex-1 h-7 text-[11px] gap-1 cursor-pointer"
              >
                {activeElement.visible ? (
                  <>
                    <EyeOff className="h-3 w-3" />
                    <span>Hide Element</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3" />
                    <span>Show Element</span>
                  </>
                )}
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRestoreDefault}
              className="flex-1 h-7 text-[11px] gap-1 cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Restore Default</span>
            </Button>
          </div>
        </div>
      )}

      {/* Asset Browser Modal (Project Assets + User Uploaded Cloudinary Library) */}
      <Dialog open={assetModalOpen} onOpenChange={setAssetModalOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[84vh] flex flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>Select Visual Asset</DialogTitle>
            <DialogDescription className="text-xs">
              Pick from curated project graphics or your own uploaded Cloudinary assets.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={assetTab === "project" ? "default" : "ghost"}
                onClick={() => setAssetTab("project")}
                className="h-7 text-xs cursor-pointer"
              >
                Project Assets ({BUILTIN_README_ASSETS.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={assetTab === "uploads" ? "default" : "ghost"}
                onClick={() => setAssetTab("uploads")}
                className="h-7 text-xs cursor-pointer"
              >
                My Uploaded Assets
              </Button>
            </div>

            {assetTab === "project" && (
              <div className="flex items-center gap-1">
                {(["all", "banners", "illustrations", "dividers"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAssetCat(cat)}
                    className={`px-2 py-0.5 rounded text-[11px] capitalize cursor-pointer ${
                      assetCat === cat ? "bg-primary/20 text-primary font-semibold" : "text-muted-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto py-2">
            {assetTab === "project" ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredProjectAssets.map((asset) => (
                  <div
                    key={asset.id}
                    onClick={() => {
                      if (!activeElement) return;
                      commitElementUpdate(activeElement.id, {
                        url: asset.url,
                        alt: asset.name,
                        visible: true,
                      });
                      setAssetModalOpen(false);
                      toast.success(`Applied "${asset.name}"`);
                    }}
                    className="group rounded-lg border border-border/80 bg-card hover:border-primary/60 overflow-hidden cursor-pointer transition-all"
                  >
                    <div className="h-24 bg-[#0d1117] flex items-center justify-center p-2">
                      <img
                        src={asset.url}
                        alt={asset.name}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="p-2">
                      <p className="text-[11px] font-semibold truncate">{asset.name}</p>
                      <p className="text-[10px] text-muted-foreground line-clamp-1">{asset.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : loadingAssets ? (
              <div className="py-12 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading your uploaded assets...</span>
              </div>
            ) : userAssets.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground space-y-2">
                <p>You haven't uploaded any custom README images yet.</p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-7 text-xs gap-1 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload First Image</span>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {userAssets.map((asset) => (
                  <div
                    key={asset._id}
                    className="group rounded-lg border border-border/80 bg-card hover:border-primary/60 overflow-hidden flex flex-col justify-between"
                  >
                    <div
                      onClick={() => {
                        if (!activeElement) return;
                        commitElementUpdate(activeElement.id, { url: asset.url, visible: true });
                        setAssetModalOpen(false);
                        toast.success("Custom asset applied!");
                      }}
                      className="h-24 bg-[#0d1117] flex items-center justify-center p-2 cursor-pointer"
                    >
                      <img src={asset.url} alt={asset.originalName || asset.filename} className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="p-2 flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono truncate text-muted-foreground">
                        {asset.originalName || asset.filename}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteUserAsset(asset._id)}
                        className="text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        title="Delete uploaded asset"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default VisualElementsPanel;
