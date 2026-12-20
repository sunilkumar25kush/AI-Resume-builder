import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Database,
  Flag,
  LayoutTemplate,
  Lock,
  Mail,
  Palette,
  RefreshCw,
  Save,
  ShieldCheck,
  Upload,
  UserPlus,
  Wrench,
} from "lucide-react";

import { adminApi, type AdminSystemSettingsResponse } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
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
import { Textarea } from "@/components/ui/textarea";
import { hasAdminPermission } from "@/constants/roles";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";
import { useSystemSettingsStore } from "@/stores/systemSettings";

const FEATURE_FLAG_META: Array<{
  key: keyof AdminSystemSettingsResponse["settings"]["featureFlags"];
  label: string;
  desc: string;
}> = [
  { key: "aiResumeBuilder", label: "AI Resume Builder", desc: "AI-guided wizard and smart resume drafting tools" },
  { key: "atsChecker", label: "ATS Checker", desc: "Applicant Tracking System score & formatting analysis" },
  { key: "aiOptimization", label: "AI Resume Optimization", desc: "JD keyword tailoring and bullet improvements" },
  { key: "portfolioBuilder", label: "Portfolio Builder", desc: "Developer portfolio generator and live /p/:slug publishing" },
  { key: "githubReadmeGenerator", label: "GitHub README Generator", desc: "Markdown profile README generator and themes" },
  { key: "publicBlog", label: "Public Blog", desc: "Public blog articles and editorial routes" },
];

export default function AdminSettingsPage() {
  const user = useAuthStore((s) => s.user);
  const canManage = hasAdminPermission(user?.role, "settings:manage");
  const refreshPublicSettings = useSystemSettingsStore((s) => s.fetchPublicSettings);

  const [data, setData] = useState<AdminSystemSettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<"logo" | "favicon" | null>(null);

  // Editable form state
  const [appName, setAppName] = useState("ResumeBuddy");
  const [appTagline, setAppTagline] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [faviconUrl, setFaviconUrl] = useState("");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [allowGoogleSignUp, setAllowGoogleSignUp] = useState(true);
  const [featureFlags, setFeatureFlags] = useState<AdminSystemSettingsResponse["settings"]["featureFlags"]>({
    aiResumeBuilder: true,
    atsChecker: true,
    aiOptimization: true,
    portfolioBuilder: true,
    githubReadmeGenerator: true,
    publicBlog: true,
  });
  const [defaultResumeSlug, setDefaultResumeSlug] = useState("");
  const [defaultPortfolioSlug, setDefaultPortfolioSlug] = useState("");
  const [activeModel, setActiveModel] = useState("gemini-2.5-flash");
  const [globalDailyLimit, setGlobalDailyLimit] = useState<string>("");
  const [globalMonthlyLimit, setGlobalMonthlyLimit] = useState<string>("");
  const [defaultUserDailyLimit, setDefaultUserDailyLimit] = useState<string>("");
  const [defaultUserMonthlyLimit, setDefaultUserMonthlyLimit] = useState<string>("");
  const [perUserRateLimitPerMin, setPerUserRateLimitPerMin] = useState<string>("20");

  // Confirmation modal state for dangerous actions
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [dangerousReasons, setDangerousReasons] = useState<string[]>([]);

  const applyResponseToForm = useCallback((res: AdminSystemSettingsResponse) => {
    setData(res);
    setAppName(res.settings.branding.appName);
    setAppTagline(res.settings.branding.appTagline);
    setLogoUrl(res.settings.branding.logoUrl);
    setFaviconUrl(res.settings.branding.faviconUrl);
    setMaintenanceMode(res.settings.maintenanceMode);
    setMaintenanceMessage(res.settings.maintenanceMessage);
    setRegistrationEnabled(res.settings.registrationEnabled);
    setAllowGoogleSignUp(res.settings.allowGoogleSignUp);
    setFeatureFlags(res.settings.featureFlags);
    setDefaultResumeSlug(res.templates.defaultResumeTemplateSlug);
    setDefaultPortfolioSlug(res.templates.defaultPortfolioTemplateSlug);
    setActiveModel(res.aiLimits.activeModel);
    setGlobalDailyLimit(res.aiLimits.globalDailyLimit !== null ? String(res.aiLimits.globalDailyLimit) : "");
    setGlobalMonthlyLimit(res.aiLimits.globalMonthlyLimit !== null ? String(res.aiLimits.globalMonthlyLimit) : "");
    setDefaultUserDailyLimit(res.aiLimits.defaultUserDailyLimit !== null ? String(res.aiLimits.defaultUserDailyLimit) : "");
    setDefaultUserMonthlyLimit(res.aiLimits.defaultUserMonthlyLimit !== null ? String(res.aiLimits.defaultUserMonthlyLimit) : "");
    setPerUserRateLimitPerMin(String(res.aiLimits.perUserRateLimitPerMin ?? 20));
  }, []);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getSettings();
      applyResponseToForm(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [applyResponseToForm]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const parseNullableInt = (val: string): number | null => {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : null;
  };

  const executeSave = async () => {
    if (!canManage) return;
    setSaving(true);
    try {
      const updated = await adminApi.updateSettings({
        branding: {
          appName: appName.trim(),
          appTagline: appTagline.trim(),
          logoUrl: logoUrl.trim(),
          faviconUrl: faviconUrl.trim(),
        },
        maintenanceMode,
        maintenanceMessage: maintenanceMessage.trim(),
        registrationEnabled,
        allowGoogleSignUp,
        featureFlags,
        defaultResumeTemplateSlug: defaultResumeSlug || undefined,
        defaultPortfolioTemplateSlug: defaultPortfolioSlug || undefined,
        aiLimits: {
          activeModel,
          globalDailyLimit: parseNullableInt(globalDailyLimit),
          globalMonthlyLimit: parseNullableInt(globalMonthlyLimit),
          defaultUserDailyLimit: parseNullableInt(defaultUserDailyLimit),
          defaultUserMonthlyLimit: parseNullableInt(defaultUserMonthlyLimit),
          perUserRateLimitPerMin: Math.max(1, Math.min(500, Number(perUserRateLimitPerMin) || 20)),
        },
      });
      applyResponseToForm(updated);
      setConfirmOpen(false);
      await refreshPublicSettings(true);
      toast.success("System settings saved and logged to the audit trail");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleRequestSave = () => {
    if (!data || !canManage) return;
    const warnings: string[] = [];

    if (maintenanceMode && !data.settings.maintenanceMode) {
      warnings.push("Enabling Maintenance Mode blocks non-admin API traffic with HTTP 503.");
    }
    if (!registrationEnabled && data.settings.registrationEnabled) {
      warnings.push("Disabling User Registration prevents new users from signing up.");
    }
    const disabledFlags = FEATURE_FLAG_META.filter(
      (f) => !featureFlags[f.key] && data.settings.featureFlags[f.key],
    ).map((f) => f.label);
    if (disabledFlags.length > 0) {
      warnings.push(`Disabling core feature flag(s): ${disabledFlags.join(", ")}.`);
    }
    if (globalDailyLimit.trim() === "0" || globalMonthlyLimit.trim() === "0") {
      warnings.push("Setting global AI daily or monthly limit to 0 pauses all AI requests.");
    }

    if (warnings.length > 0) {
      setDangerousReasons(warnings);
      setConfirmOpen(true);
      return;
    }

    void executeSave();
  };

  const handleAssetUpload = async (file: File | undefined, assetType: "logo" | "favicon") => {
    if (!file || !canManage) return;
    setUploadingAsset(assetType);
    try {
      const res = await adminApi.uploadSettingsAsset(file, assetType);
      if (assetType === "logo") setLogoUrl(res.url);
      else setFaviconUrl(res.url);
      await refreshPublicSettings(true);
      toast.success(`Uploaded system ${assetType} (${res.storage})`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setUploadingAsset(null);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <AdminPageHeader
        title="System Settings & Security Policy"
        description="Configure platform branding, maintenance mode, registration controls, feature flags, default templates, and global AI limits."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => void loadSettings()} disabled={loading}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Reload
            </Button>
            {canManage && (
              <Button type="button" size="sm" onClick={handleRequestSave} disabled={loading || saving}>
                <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                {saving ? "Saving..." : "Save Configuration"}
              </Button>
            )}
          </div>
        }
      />

      {!canManage && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0" aria-hidden />
          Read-only access: Only a Super Admin can modify global system configuration.
        </div>
      )}

      {loading || !data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* 1. Application Branding */}
          <Card className="lg:col-span-6 border-border/75 shadow-2xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Palette className="h-4 w-4 text-primary" aria-hidden />
                Application Name &amp; Branding
              </CardTitle>
              <CardDescription>Platform identity, logo, and browser favicon assets.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="sys-app-name" className="text-xs">Application Name</Label>
                <Input
                  id="sys-app-name"
                  disabled={!canManage}
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  maxLength={80}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sys-app-tagline" className="text-xs">Platform Tagline</Label>
                <Input
                  id="sys-app-tagline"
                  disabled={!canManage}
                  value={appTagline}
                  onChange={(e) => setAppTagline(e.target.value)}
                  maxLength={200}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="sys-logo-url" className="text-xs">Logo URL</Label>
                  <div className="flex gap-1.5">
                    <Input
                      id="sys-logo-url"
                      disabled={!canManage}
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="/logo.png or https://..."
                      className="text-xs"
                    />
                    {canManage && (
                      <label className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md border px-2.5 text-xs hover:bg-accent">
                        <Upload className="h-3.5 w-3.5" aria-hidden />
                        <span className="sr-only">Upload logo</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          disabled={uploadingAsset === "logo"}
                          onChange={(e) => void handleAssetUpload(e.target.files?.[0], "logo")}
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sys-favicon-url" className="text-xs">Favicon URL</Label>
                  <div className="flex gap-1.5">
                    <Input
                      id="sys-favicon-url"
                      disabled={!canManage}
                      value={faviconUrl}
                      onChange={(e) => setFaviconUrl(e.target.value)}
                      placeholder="/favicon.ico or https://..."
                      className="text-xs"
                    />
                    {canManage && (
                      <label className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md border px-2.5 text-xs hover:bg-accent">
                        <Upload className="h-3.5 w-3.5" aria-hidden />
                        <span className="sr-only">Upload favicon</span>
                        <input
                          type="file"
                          accept="image/png,image/x-icon,image/svg+xml,image/webp"
                          className="hidden"
                          disabled={uploadingAsset === "favicon"}
                          onChange={(e) => void handleAssetUpload(e.target.files?.[0], "favicon")}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2. Maintenance & Registration Controls */}
          <Card className="lg:col-span-6 border-border/75 shadow-2xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wrench className="h-4 w-4 text-primary" aria-hidden />
                Maintenance Mode &amp; Registration Controls
              </CardTitle>
              <CardDescription>Server-enforced access controls (confirmation required for restrictive changes).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start justify-between gap-3 rounded-lg border p-3">
                <div className="space-y-0.5">
                  <label htmlFor="sys-maintenance-toggle" className="text-sm font-medium cursor-pointer flex items-center gap-2">
                    Maintenance Mode
                    {maintenanceMode && <Badge variant="destructive" className="text-[10px]">ACTIVE (503)</Badge>}
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Blocks public &amp; workspace API traffic with HTTP 503 while keeping Admin Console and health checks online.
                  </p>
                </div>
                <input
                  id="sys-maintenance-toggle"
                  type="checkbox"
                  disabled={!canManage}
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="h-4 w-4 mt-1 accent-destructive cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sys-maintenance-msg" className="text-xs">Maintenance Banner / API Message</Label>
                <Textarea
                  id="sys-maintenance-msg"
                  rows={2}
                  disabled={!canManage}
                  value={maintenanceMessage}
                  onChange={(e) => setMaintenanceMessage(e.target.value)}
                  className="text-xs"
                  maxLength={400}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex items-start justify-between gap-2 rounded-lg border p-3 cursor-pointer">
                  <div>
                    <span className="text-xs font-medium flex items-center gap-1.5">
                      <UserPlus className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                      Allow User Registration
                    </span>
                    <span className="text-[11px] text-muted-foreground block mt-0.5">
                      Email/password signups at /register
                    </span>
                  </div>
                  <input
                    id="sys-registration-toggle"
                    type="checkbox"
                    disabled={!canManage}
                    checked={registrationEnabled}
                    onChange={(e) => setRegistrationEnabled(e.target.checked)}
                    className="h-4 w-4 mt-0.5 cursor-pointer"
                  />
                </label>

                <label className="flex items-start justify-between gap-2 rounded-lg border p-3 cursor-pointer">
                  <div>
                    <span className="text-xs font-medium block">Allow Google Sign-Up</span>
                    <span className="text-[11px] text-muted-foreground block mt-0.5">
                      Create new accounts via Google OAuth
                    </span>
                  </div>
                  <input
                    id="sys-google-signup-toggle"
                    type="checkbox"
                    disabled={!canManage || !registrationEnabled}
                    checked={allowGoogleSignUp && registrationEnabled}
                    onChange={(e) => setAllowGoogleSignUp(e.target.checked)}
                    className="h-4 w-4 mt-0.5 cursor-pointer"
                  />
                </label>
              </div>
            </CardContent>
          </Card>

          {/* 3. Default Templates & Global AI Usage Limits */}
          <Card className="lg:col-span-6 border-border/75 shadow-2xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <LayoutTemplate className="h-4 w-4 text-primary" aria-hidden />
                Default Templates &amp; Global AI Limits
              </CardTitle>
              <CardDescription>Synced with active Template Registry and Gemini AI Control Config.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="sys-default-resume-tpl" className="text-xs">Default Resume Template</Label>
                  <select
                    id="sys-default-resume-tpl"
                    disabled={!canManage}
                    value={defaultResumeSlug}
                    onChange={(e) => setDefaultResumeSlug(e.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                  >
                    {data.templates.resumeTemplates.map((t) => (
                      <option key={t.id} value={t.slug}>
                        {t.name} ({t.tier})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sys-default-portfolio-tpl" className="text-xs">Default Portfolio Template</Label>
                  <select
                    id="sys-default-portfolio-tpl"
                    disabled={!canManage}
                    value={defaultPortfolioSlug}
                    onChange={(e) => setDefaultPortfolioSlug(e.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                  >
                    {data.templates.portfolioTemplates.map((t) => (
                      <option key={t.id} value={t.slug}>
                        {t.name} ({t.tier})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
                <div className="space-y-1">
                  <Label htmlFor="sys-ai-model" className="text-xs">Gemini Model</Label>
                  <select
                    id="sys-ai-model"
                    disabled={!canManage}
                    value={activeModel}
                    onChange={(e) => setActiveModel(e.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                  >
                    {data.aiLimits.supportedModels.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="sys-ai-global-daily" className="text-xs">Global Daily Limit</Label>
                  <Input
                    id="sys-ai-global-daily"
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    disabled={!canManage}
                    value={globalDailyLimit}
                    onChange={(e) => setGlobalDailyLimit(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="sys-ai-global-monthly" className="text-xs">Global Monthly Limit</Label>
                  <Input
                    id="sys-ai-global-monthly"
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    disabled={!canManage}
                    value={globalMonthlyLimit}
                    onChange={(e) => setGlobalMonthlyLimit(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="sys-ai-user-daily" className="text-xs">User Daily Cap</Label>
                  <Input
                    id="sys-ai-user-daily"
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    disabled={!canManage}
                    value={defaultUserDailyLimit}
                    onChange={(e) => setDefaultUserDailyLimit(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="sys-ai-user-monthly" className="text-xs">User Monthly Cap</Label>
                  <Input
                    id="sys-ai-user-monthly"
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    disabled={!canManage}
                    value={defaultUserMonthlyLimit}
                    onChange={(e) => setDefaultUserMonthlyLimit(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="sys-ai-rpm" className="text-xs">User Req / Min</Label>
                  <Input
                    id="sys-ai-rpm"
                    type="number"
                    min={1}
                    max={500}
                    disabled={!canManage}
                    value={perUserRateLimitPerMin}
                    onChange={(e) => setPerUserRateLimitPerMin(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 4. Feature Flags */}
          <Card className="lg:col-span-6 border-border/75 shadow-2xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Flag className="h-4 w-4 text-primary" aria-hidden />
                Platform Feature Flags
              </CardTitle>
              <CardDescription>Toggle availability of major workspace modules across the product.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {FEATURE_FLAG_META.map((flag) => {
                const enabled = featureFlags[flag.key];
                return (
                  <label
                    key={flag.key}
                    className="flex items-start justify-between gap-2 rounded-lg border p-3 cursor-pointer hover:bg-muted/30"
                  >
                    <div className="space-y-0.5">
                      <span className="text-xs font-medium block">{flag.label}</span>
                      <span className="text-[11px] text-muted-foreground block leading-snug">{flag.desc}</span>
                    </div>
                    <input
                      type="checkbox"
                      aria-label={`Toggle ${flag.label}`}
                      disabled={!canManage}
                      checked={enabled}
                      onChange={(e) =>
                        setFeatureFlags((prev) => ({ ...prev, [flag.key]: e.target.checked }))
                      }
                      className="h-4 w-4 mt-0.5 shrink-0 cursor-pointer"
                    />
                  </label>
                );
              })}
            </CardContent>
          </Card>

          {/* 5. Read-Only Integration & Security Policy Snapshot (Secrets Never Exposed) */}
          <Card className="lg:col-span-12 border-border/75 shadow-2xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
                Integration &amp; Security Configuration Status (Read-Only · Secrets Redacted)
              </CardTitle>
              <CardDescription>
                Live server environment checks. API keys, database URIs, and signing secrets are never sent to the browser.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Bot className="h-4 w-4 text-primary" aria-hidden />
                    Gemini AI Integration
                  </span>
                  <Badge variant={data.integrations.gemini.configured ? "default" : "destructive"} className="text-[10px]">
                    {data.integrations.gemini.configured ? "Configured" : "Missing Key"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Model: <strong className="text-foreground">{data.integrations.gemini.activeModel}</strong>
                </p>
                {data.integrations.gemini.maskedKey && (
                  <p className="text-[11px] font-mono text-muted-foreground">
                    Key: {data.integrations.gemini.maskedKey}
                  </p>
                )}
              </div>

              <div className="rounded-xl border p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Database className="h-4 w-4 text-primary" aria-hidden />
                    File Storage Status
                  </span>
                  <Badge variant={data.integrations.storage.configured ? "default" : "secondary"} className="text-[10px]">
                    {data.integrations.storage.configured ? "Cloudinary Active" : "Local Fallback"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{data.integrations.storage.provider}</p>
                {data.integrations.storage.cloudName && (
                  <p className="text-[11px] text-muted-foreground">
                    Cloud: <strong className="text-foreground">{data.integrations.storage.cloudName}</strong>
                  </p>
                )}
              </div>

              <div className="rounded-xl border p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Mail className="h-4 w-4 text-primary" aria-hidden />
                    Email Configuration Status
                  </span>
                  <Badge variant={data.integrations.email.configured ? "default" : "secondary"} className="text-[10px]">
                    {data.integrations.email.configured ? data.integrations.email.provider : "Not Configured"}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">{data.integrations.email.note}</p>
              </div>

              <div className="md:col-span-3 rounded-xl border bg-muted/30 p-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div>
                  <span className="text-muted-foreground">Environment:</span>{" "}
                  <strong>{data.nodeEnv}</strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Require User Auth:</span>{" "}
                  <strong>{String(data.requireAuth)}</strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Admin Lockout:</span>{" "}
                  <strong>
                    {data.lockoutPolicy.MAX_FAILED_ATTEMPTS} failed / {Math.round(data.lockoutPolicy.LOCK_WINDOW_MS / 60000)}m
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Admin Auth Rate Limit:</span>{" "}
                  <strong>
                    {data.rateLimits.ADMIN_AUTH.max} req / {Math.round(data.rateLimits.ADMIN_AUTH.windowMs / 60000)}m
                  </strong>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Dangerous Action Confirmation Modal */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" aria-hidden />
              Confirm Sensitive System Configuration Change
            </DialogTitle>
            <DialogDescription>
              You are about to apply high-impact system changes affecting live users and API access. This action will be recorded in the Admin Audit Log.
            </DialogDescription>
          </DialogHeader>

          <ul className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs">
            {dangerousReasons.map((r) => (
              <li key={r} className="flex items-start gap-2">
                <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0 mt-0.5" aria-hidden />
                <span>{r}</span>
              </li>
            ))}
          </ul>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void executeSave()} disabled={saving}>
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              {saving ? "Applying..." : "Confirm & Apply Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
