import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Crown,
  Eye,
  FileText,
  Globe,
  Layers,
  Pencil,
  Plus,
  Power,
  Search,
  Star,
  Trash2,
} from "lucide-react";

import { adminApi, type AdminTemplateRecord } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminPageHeader, AdminStatCard } from "@/components/admin/AdminStatCard";
import {
  AdminDeleteTemplateDialog,
  AdminTemplateFormDialog,
  AdminTemplatePreviewDialog,
} from "@/components/admin/AdminTemplateModals";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasAdminPermission } from "@/constants/roles";
import { toast } from "@/lib/toast";
import { resolveAvatarUrl } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";
import { useTemplatesStore } from "@/stores/templates";

export default function AdminTemplatesPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canManage = hasAdminPermission(currentUser?.role, "templates:manage");
  const refreshPublicTemplates = useTemplatesStore((s) => s.fetchTemplates);

  const [activeTab, setActiveTab] = useState<"resume" | "portfolio">("resume");
  const [items, setItems] = useState<AdminTemplateRecord[]>([]);
  const [renderers, setRenderers] = useState<{ resume: string[]; portfolio: string[] }>({
    resume: [],
    portfolio: [],
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<AdminTemplateRecord | null>(null);
  const [previewTarget, setPreviewTarget] = useState<AdminTemplateRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminTemplateRecord | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getTemplates();
      setItems(res.items);
      setRenderers(res.renderers);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const reloadEverything = async () => {
    await Promise.all([loadAll(), refreshPublicTemplates(true)]);
  };

  const tabItems = useMemo(
    () =>
      items
        .filter((t) => t.type === activeTab)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [items, activeTab],
  );

  const categories = useMemo(
    () => Array.from(new Set(tabItems.map((t) => t.category).filter(Boolean))).sort(),
    [tabItems],
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tabItems.filter((t) => {
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
      if (tierFilter !== "all" && t.tier !== tierFilter) return false;
      if (statusFilter === "active" && !t.isActive) return false;
      if (statusFilter === "inactive" && t.isActive) return false;
      if (q) {
        const hay = `${t.name} ${t.slug} ${t.description} ${t.category} ${t.baseRendererId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tabItems, search, categoryFilter, tierFilter, statusFilter]);

  const handleToggleActive = async (tpl: AdminTemplateRecord) => {
    if (!canManage || busyId) return;
    setBusyId(tpl.id);
    try {
      await adminApi.updateTemplate(tpl.id, { isActive: !tpl.isActive });
      toast.success(`${tpl.name} ${tpl.isActive ? "disabled" : "enabled"}`);
      await reloadEverything();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleTier = async (tpl: AdminTemplateRecord) => {
    if (!canManage || busyId) return;
    setBusyId(tpl.id);
    try {
      const nextTier = tpl.tier === "premium" ? "free" : "premium";
      await adminApi.updateTemplate(tpl.id, { tier: nextTier });
      toast.success(`Marked "${tpl.name}" as ${nextTier}`);
      await reloadEverything();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleSetDefault = async (tpl: AdminTemplateRecord) => {
    if (!canManage || busyId || tpl.isDefault) return;
    setBusyId(tpl.id);
    try {
      await adminApi.setDefaultTemplate(tpl.id);
      toast.success(`"${tpl.name}" set as default ${tpl.type} template`);
      await reloadEverything();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!canManage || busyId) return;
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= tabItems.length) return;
    const ordered = [...tabItems];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(swapIndex, 0, moved);
    setBusyId(moved.id);
    try {
      await adminApi.reorderTemplates(
        activeTab,
        ordered.map((t) => t.id),
      );
      toast.success(`Updated ${activeTab} template display order`);
      await reloadEverything();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = tabItems.filter((t) => t.isActive).length;
  const premiumCount = tabItems.filter((t) => t.tier === "premium").length;
  const totalUsage = tabItems.reduce((sum, t) => sum + t.usageCount, 0);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <AdminPageHeader
          title="Dynamic Template Management"
          description="Create, configure, reorder, preview, and safely migrate resume and portfolio templates without editing source code."
        />
        {canManage && (
          <Button
            type="button"
            onClick={() => {
              setFormMode("create");
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" aria-hidden />
            Add {activeTab === "resume" ? "Resume" : "Portfolio"} Template
          </Button>
        )}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard
          label={`${activeTab === "resume" ? "Resume" : "Portfolio"} Templates`}
          value={tabItems.length}
          icon={activeTab === "resume" ? FileText : Globe}
          tone="blue"
        />
        <AdminStatCard
          label="Active / Enabled"
          value={activeCount}
          sublabel={`${tabItems.length - activeCount} disabled`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <AdminStatCard
          label="Premium / Free"
          displayText={`${premiumCount} / ${tabItems.length - premiumCount}`}
          icon={Crown}
          tone="amber"
        />
        <AdminStatCard
          label="Active References"
          value={totalUsage}
          icon={Layers}
          tone="violet"
        />
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v as "resume" | "portfolio");
          setCategoryFilter("all");
        }}
        className="space-y-4"
      >
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="resume">
            Resume Templates ({items.filter((i) => i.type === "resume").length})
          </TabsTrigger>
          <TabsTrigger value="portfolio">
            Portfolio Templates ({items.filter((i) => i.type === "portfolio").length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-0">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-4 space-y-3">
              <div className="flex flex-col gap-1">
                <CardTitle className="text-base capitalize">{activeTab} Templates Registry</CardTitle>
                <CardDescription>
                  Control visibility, tier, display order, preview images, default selection, and safe reference migration.
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <div className="relative lg:col-span-2">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
                  <Input
                    placeholder="Search template name, slug, or category…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 h-9 text-xs"
                  />
                </div>

                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="all">All categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by tier"
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value)}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="all">All tiers</option>
                  <option value="free">Free</option>
                  <option value="premium">Premium</option>
                </select>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Disabled</option>
                </select>
              </div>
            </CardHeader>

            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-16 w-full rounded-lg" />
                  <Skeleton className="h-16 w-full rounded-lg" />
                  <Skeleton className="h-16 w-full rounded-lg" />
                </div>
              ) : filteredItems.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="No matching templates"
                  description="Adjust your search or category/tier/status filters, or create a new template."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border/75">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground border-b border-border/75">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">Order</th>
                        <th className="py-2.5 px-3 font-medium">Template & Preview</th>
                        <th className="py-2.5 px-3 font-medium">Category</th>
                        <th className="py-2.5 px-3 font-medium">Engine</th>
                        <th className="py-2.5 px-3 font-medium">Tier</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-3 font-medium text-right">Uses</th>
                        <th className="py-2.5 px-3 font-medium">Created</th>
                        <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {filteredItems.map((tpl) => {
                        const globalIndex = tabItems.findIndex((i) => i.id === tpl.id);
                        const reorderEnabled = canManage && !search && categoryFilter === "all" && tierFilter === "all" && statusFilter === "all";
                        const swatch = tpl.designTokens?.accentColor || tpl.designTokens?.primaryColor || "#3b82f6";

                        return (
                          <tr key={tpl.id} className="hover:bg-muted/25 transition-colors">
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <span className="font-mono text-muted-foreground w-5 text-center tabular-nums">
                                  #{tpl.sortOrder}
                                </span>
                                {reorderEnabled && (
                                  <div className="flex flex-col">
                                    <button
                                      type="button"
                                      disabled={globalIndex <= 0 || busyId === tpl.id}
                                      aria-label={`Move ${tpl.name} up`}
                                      onClick={() => void handleMove(globalIndex, -1)}
                                      className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                                    >
                                      <ArrowUp className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={globalIndex >= tabItems.length - 1 || busyId === tpl.id}
                                      aria-label={`Move ${tpl.name} down`}
                                      onClick={() => void handleMove(globalIndex, 1)}
                                      className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                                    >
                                      <ArrowDown className="h-3 w-3" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </td>

                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-3 min-w-[230px]">
                                {tpl.previewImage ? (
                                  <img
                                    src={resolveAvatarUrl(tpl.previewImage)}
                                    alt={tpl.name}
                                    className="h-11 w-9 rounded border object-cover shrink-0 bg-white"
                                  />
                                ) : (
                                  <div
                                    className="h-11 w-9 rounded border shrink-0 flex items-center justify-center text-[9px] font-bold text-white shadow-2xs"
                                    style={{ backgroundColor: swatch }}
                                    title="Live renderer swatch"
                                  >
                                    {tpl.type === "resume" ? "A4" : "WEB"}
                                  </div>
                                )}
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-semibold text-foreground truncate max-w-[160px]">
                                      {tpl.name}
                                    </span>
                                    {tpl.isDefault && (
                                      <Badge className="text-[9.5px] px-1.5 py-0">Default</Badge>
                                    )}
                                  </div>
                                  <span className="text-[11px] font-mono text-muted-foreground block truncate max-w-[190px]">
                                    {tpl.slug}
                                  </span>
                                  {tpl.description && (
                                    <span className="text-[11px] text-muted-foreground block truncate max-w-[230px]">
                                      {tpl.description}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <Badge variant="outline" className="text-[10px]">
                                {tpl.category}
                              </Badge>
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                              {tpl.baseRendererId}
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <button
                                type="button"
                                disabled={!canManage || busyId === tpl.id}
                                onClick={() => void handleToggleTier(tpl)}
                                title={canManage ? "Toggle Free / Premium" : undefined}
                                className="cursor-pointer disabled:cursor-default"
                              >
                                {tpl.tier === "premium" ? (
                                  <Badge className="text-[10px] bg-amber-500/90 hover:bg-amber-600 text-white">
                                    <Crown className="mr-1 h-2.5 w-2.5" aria-hidden />
                                    Premium
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary" className="text-[10px]">
                                    Free
                                  </Badge>
                                )}
                              </button>
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              {tpl.isActive ? (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                                >
                                  Active
                                </Badge>
                              ) : (
                                <Badge variant="destructive" className="text-[10px]">
                                  Inactive
                                </Badge>
                              )}
                            </td>

                            <td className="py-2.5 px-3 text-right tabular-nums">{tpl.usageCount}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap tabular-nums text-muted-foreground">
                              {tpl.createdAt ? new Date(tpl.createdAt).toLocaleDateString() : "—"}
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  title="Live template preview"
                                  aria-label={`Preview ${tpl.name}`}
                                  onClick={() => setPreviewTarget(tpl)}
                                >
                                  <Eye className="h-3.5 w-3.5" aria-hidden />
                                </Button>

                                {canManage && (
                                  <>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7"
                                      title="Edit template metadata"
                                      aria-label={`Edit ${tpl.name}`}
                                      onClick={() => {
                                        setFormMode("edit");
                                        setEditing(tpl);
                                        setFormOpen(true);
                                      }}
                                    >
                                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                                    </Button>

                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      disabled={tpl.isDefault || busyId === tpl.id}
                                      className="h-7 w-7 text-amber-600 hover:text-amber-700"
                                      title={tpl.isDefault ? "Current default template" : "Set as default template"}
                                      aria-label={`Set ${tpl.name} as default`}
                                      onClick={() => void handleSetDefault(tpl)}
                                    >
                                      <Star
                                        className={`h-3.5 w-3.5 ${tpl.isDefault ? "fill-amber-500" : ""}`}
                                        aria-hidden
                                      />
                                    </Button>

                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      disabled={tpl.isDefault || busyId === tpl.id}
                                      className={`h-7 w-7 ${tpl.isActive ? "text-emerald-600" : "text-muted-foreground"}`}
                                      title={tpl.isActive ? "Disable template" : "Enable template"}
                                      aria-label={`${tpl.isActive ? "Disable" : "Enable"} ${tpl.name}`}
                                      onClick={() => void handleToggleActive(tpl)}
                                    >
                                      <Power className="h-3.5 w-3.5" aria-hidden />
                                    </Button>

                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      disabled={tpl.isDefault || tabItems.length <= 1 || busyId === tpl.id}
                                      className="h-7 w-7 text-destructive hover:text-destructive"
                                      title={
                                        tpl.isDefault
                                          ? "Cannot delete default template"
                                          : tpl.usageCount > 0
                                            ? "Migrate references & delete template"
                                            : "Delete template"
                                      }
                                      aria-label={`Delete ${tpl.name}`}
                                      onClick={() => setDeleteTarget(tpl)}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AdminTemplateFormDialog
        open={formOpen}
        mode={formMode}
        defaultType={activeTab}
        editing={editing}
        renderers={renderers}
        onOpenChange={setFormOpen}
        onSaved={() => void reloadEverything()}
      />

      <AdminTemplatePreviewDialog
        template={previewTarget}
        onOpenChange={(open) => !open && setPreviewTarget(null)}
      />

      <AdminDeleteTemplateDialog
        target={deleteTarget}
        allSameTypeTemplates={tabItems}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onDeleted={() => void reloadEverything()}
      />
    </div>
  );
}
