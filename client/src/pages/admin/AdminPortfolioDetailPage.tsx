import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  Activity,
  ArrowLeft,
  Ban,
  Download,
  ExternalLink,
  Eye,
  FolderGit2,
  Globe,
  Laptop,
  Palette,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  User as UserIcon,
} from "lucide-react";

import { adminApi, type AdminPortfolioDetailsResponse } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminModerationDialog, type ModerateContentTarget } from "@/components/admin/AdminModerationModal";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { PortfolioRenderer } from "@/components/portfolios/PortfolioRenderer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasAdminPermission, ROLE_LABELS } from "@/constants/roles";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";

function fmtDateTime(value?: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

export default function AdminPortfolioDetailPage() {
  const { id } = useParams<{ id: string }>();
  const currentUser = useAuthStore((s) => s.user);
  const canModerate = hasAdminPermission(currentUser?.role, "portfolios:moderate");

  const [details, setDetails] = useState<AdminPortfolioDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modTarget, setModTarget] = useState<ModerateContentTarget | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getPortfolioDetails(id);
      setDetails(data);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/portfolios">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Back to Portfolios
          </Link>
        </Button>
        <EmptyState
          icon={Globe}
          title="Unable to load portfolio metadata"
          description={error || "The requested portfolio record could not be found."}
        />
      </div>
    );
  }

  const { metadata, owner, usageActivity, previewPortfolio } = details;
  const generationsCount = usageActivity.filter((u) => u.operation === "portfolio_generation" && u.status !== "failed").length;
  const exportsCount = usageActivity.filter((u) => u.operation === "portfolio_export" && u.status !== "failed").length;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/portfolios">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Back to Portfolios
          </Link>
        </Button>
        <span className="font-mono text-[11px] text-muted-foreground">ID: {metadata.id}</span>
      </div>

      {/* Header & Action Bar */}
      <Card className="border-border/75 shadow-2xs">
        <CardContent className="p-5 sm:p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight truncate">{metadata.title}</h1>
              <Badge variant="secondary" className="text-[11px] font-mono">
                {metadata.design.template}
              </Badge>
              {metadata.moderation.isRemoved ? (
                <Badge variant="destructive" className="text-[11px]">
                  Removed (Moderated)
                </Badge>
              ) : metadata.status === "published" ? (
                <Badge
                  variant="outline"
                  className="text-[11px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                >
                  Published
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[11px] capitalize">
                  {metadata.status}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground font-mono truncate">
              Slug: /p/{metadata.slug} · Created {fmtDateTime(metadata.createdAt)}
            </p>
            {metadata.moderation.isRemoved && metadata.moderation.reason && (
              <p className="text-xs text-destructive flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Removal reason: {metadata.moderation.reason}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {metadata.status === "published" && metadata.isPublic && !metadata.moderation.isRemoved && (
              <Button asChild variant="outline" size="sm">
                <a href={`/p/${metadata.slug}`} target="_blank" rel="noreferrer">
                  <ExternalLink className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Open Public Page
                </a>
              </Button>
            )}

            {owner && (
              <Button asChild variant="outline" size="sm">
                <Link to={`/admin/users/${owner.id}`}>
                  <UserIcon className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  View Owner
                </Link>
              </Button>
            )}

            {canModerate &&
              (metadata.moderation.isRemoved ? (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() =>
                    setModTarget({
                      kind: "portfolio",
                      mode: "restore",
                      id: metadata.id,
                      title: metadata.title,
                      ownerEmail: owner?.email,
                    })
                  }
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Restore Record
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() =>
                    setModTarget({
                      kind: "portfolio",
                      mode: "remove",
                      id: metadata.id,
                      title: metadata.title,
                      ownerEmail: owner?.email,
                    })
                  }
                >
                  <Ban className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Remove Content
                </Button>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard label="Projects Count" value={metadata.sectionStats.projectsCount} icon={FolderGit2} tone="blue" />
        <AdminStatCard
          label="Skills / Experience"
          displayText={`${metadata.sectionStats.skillsCount} / ${metadata.sectionStats.experienceCount}`}
          icon={Palette}
          tone="default"
        />
        <AdminStatCard label="Generations Logged" value={generationsCount} icon={Sparkles} tone="violet" />
        <AdminStatCard label="ZIP Exports Logged" value={exportsCount} icon={Download} tone="emerald" />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="preview" className="space-y-4">
        <TabsList className="grid w-full max-w-xl grid-cols-3 h-auto">
          <TabsTrigger value="preview" className="gap-1.5">
            <Eye className="h-3.5 w-3.5" aria-hidden />
            Full Portfolio Preview
          </TabsTrigger>
          <TabsTrigger value="metadata">Metadata &amp; Design</TabsTrigger>
          <TabsTrigger value="activity">Activity ({usageActivity.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="preview">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Live Rendered Portfolio Preview</CardTitle>
                <CardDescription className="text-xs">
                  Exact interactive website preview rendered using template{" "}
                  <span className="font-mono">{metadata.design.template}</span>.
                </CardDescription>
              </div>
              <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1 w-fit">
                <Button
                  type="button"
                  size="sm"
                  variant={previewDevice === "desktop" ? "secondary" : "ghost"}
                  onClick={() => setPreviewDevice("desktop")}
                  className="h-7 px-2.5 text-xs gap-1"
                >
                  <Laptop className="h-3.5 w-3.5" aria-hidden />
                  Desktop
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={previewDevice === "mobile" ? "secondary" : "ghost"}
                  onClick={() => setPreviewDevice("mobile")}
                  className="h-7 px-2.5 text-xs gap-1"
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden />
                  Mobile
                </Button>
              </div>
            </CardHeader>
            <CardContent className="bg-muted/25 p-3 sm:p-5 flex justify-center overflow-x-auto rounded-b-xl">
              {previewPortfolio ? (
                <div
                  className={
                    previewDevice === "mobile"
                      ? "w-full max-w-[420px] rounded-2xl border shadow-xl overflow-hidden bg-background"
                      : "w-full rounded-xl border shadow-sm overflow-hidden bg-background"
                  }
                >
                  <PortfolioRenderer portfolio={previewPortfolio} previewMode={previewDevice} />
                </div>
              ) : (
                <EmptyState
                  icon={Globe}
                  title="No portfolio content to render"
                  description="This portfolio record does not have renderable section content."
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metadata" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Design & Publication Metadata</CardTitle>
              <CardDescription>Configuration only — private bio and profile fields are omitted.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-4 border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Template</span>
                <span className="font-mono">{metadata.design.template}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Theme / Font</span>
                <span>
                  {metadata.design.theme} · {metadata.design.fontFamily}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Layout / Hero</span>
                <span>
                  {metadata.design.layout} · {metadata.design.heroStyle}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Published At</span>
                <span>{fmtDateTime(metadata.publishedAt)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Source Resume</span>
                {metadata.linkedResumeId ? (
                  <Link to={`/admin/resumes/${metadata.linkedResumeId}`} className="font-mono text-primary hover:underline">
                    {metadata.linkedResumeId}
                  </Link>
                ) : (
                  <span>—</span>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Owner & Moderation Trail</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {owner ? (
                <div className="space-y-2 border-b border-border/60 pb-3">
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Owner</span>
                    <Link to={`/admin/users/${owner.id}`} className="font-medium text-primary hover:underline">
                      {owner.name}
                    </Link>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Email</span>
                    <span>{owner.email}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Role / Plan</span>
                    <span>
                      {owner.role ? ROLE_LABELS[owner.role] : "User"} · {owner.planTier || "free"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Owner account no longer exists.</p>
              )}

              <div className="space-y-2">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Moderation State</span>
                  <span>{metadata.moderation.isRemoved ? "Removed" : "Active"}</span>
                </div>
                {metadata.moderation.removedAt && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Removed At</span>
                    <span>{fmtDateTime(metadata.moderation.removedAt)}</span>
                  </div>
                )}
                {metadata.moderation.restoredAt && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Last Restored</span>
                    <span>{fmtDateTime(metadata.moderation.restoredAt)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Generation & Export Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {usageActivity.length === 0 ? (
                <EmptyState icon={Activity} title="No generation or export logs" description="No generation or export events recorded for this portfolio." />
              ) : (
                <ul className="divide-y divide-border/70">
                  {usageActivity.map((u) => (
                    <li key={u.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{u.operation}</span>
                          <Badge variant={u.status === "failed" ? "destructive" : "outline"} className="text-[10px]">
                            {u.status}
                          </Badge>
                        </div>
                        {u.description && <p className="text-muted-foreground truncate">{u.description}</p>}
                      </div>
                      <span className="text-muted-foreground shrink-0">{fmtDateTime(u.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AdminModerationDialog
        target={modTarget}
        onOpenChange={(open) => !open && setModTarget(null)}
        onCompleted={() => void loadDetails()}
      />
    </div>
  );
}
