import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Crown,
  Edit3,
  FileText,
  Globe,
  Info,
  Layers,
  Loader2,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";

import {
  adminApi,
  type AdminSubscriberRecord,
  type AdminSubscriptionsResponse,
  type AdminUserRecord,
  type BillingIntervalOption,
  type SubscriberInterval,
  type SubscriberStatus,
  type SubscriptionCurrency,
  type SubscriptionPlanDto,
  type SubscriptionPlanTier,
} from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { AdminPageHeader, AdminStatCard } from "@/components/admin/AdminStatCard";
import { EmptyState } from "@/components/common/EmptyState";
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
import { hasAdminPermission } from "@/constants/roles";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";

const CURRENCY_SYMBOLS: Record<SubscriptionCurrency, string> = {
  USD: "$",
  INR: "₹",
  EUR: "€",
  GBP: "£",
};

function formatPriceCents(cents: number, currency: SubscriptionCurrency = "USD"): string {
  const sym = CURRENCY_SYMBOLS[currency] || "$";
  if (!cents || cents <= 0) return `${sym}0`;
  const val = cents / 100;
  return `${sym}${Number.isInteger(val) ? val : val.toFixed(2)}`;
}

function parseNullableLimit(val: string): number | null {
  const t = val.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

function parsePriceToCents(val: string): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * 100);
}

function slugifyPlan(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function statusBadgeVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "active":
    case "trialing":
    case "succeeded":
      return "default";
    case "failed":
    case "past_due":
    case "canceled":
    case "expired":
      return "destructive";
    default:
      return "outline";
  }
}

interface PlanFormState {
  editingId: string | null;
  isBuiltIn: boolean;
  slug: string;
  name: string;
  description: string;
  tier: SubscriptionPlanTier;
  currency: SubscriptionCurrency;
  monthlyPrice: string;
  yearlyPrice: string;
  monthlyEnabled: boolean;
  yearlyEnabled: boolean;
  maxResumes: string;
  maxPortfolios: string;
  aiDailyLimit: string;
  aiMonthlyLimit: string;
  allowPremiumTemplates: boolean;
  exportPdf: boolean;
  exportDocx: boolean;
  exportPortfolioSource: boolean;
  exportPortfolioStatic: boolean;
  featuresText: string;
  badge: string;
  isActive: boolean;
  isDefault: boolean;
  sortOrder: string;
}

const EMPTY_PLAN_FORM: PlanFormState = {
  editingId: null,
  isBuiltIn: false,
  slug: "",
  name: "",
  description: "",
  tier: "premium",
  currency: "USD",
  monthlyPrice: "19",
  yearlyPrice: "190",
  monthlyEnabled: true,
  yearlyEnabled: true,
  maxResumes: "25",
  maxPortfolios: "5",
  aiDailyLimit: "40",
  aiMonthlyLimit: "500",
  allowPremiumTemplates: true,
  exportPdf: true,
  exportDocx: true,
  exportPortfolioSource: true,
  exportPortfolioStatic: true,
  featuresText: "All premium resume & portfolio templates\nPriority AI optimization & tailoring\nUnlimited PDF and DOCX exports",
  badge: "",
  isActive: true,
  isDefault: false,
  sortOrder: "1",
};

interface SubscriberFormState {
  userId: string;
  userName: string;
  userEmail: string;
  planSlug: string;
  status: SubscriberStatus;
  billingInterval: SubscriberInterval;
  startsAt: string;
  expiresAt: string;
  adminNote: string;
}

export default function AdminSubscriptionsPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canManage = hasAdminPermission(currentUser?.role, "subscriptions:manage");

  const [data, setData] = useState<AdminSubscriptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & view state
  const [billingPreview, setBillingPreview] = useState<BillingIntervalOption>("monthly");
  const [search, setSearch] = useState("");
  const [planSlugFilter, setPlanSlugFilter] = useState("all");
  const [subStatusFilter, setSubStatusFilter] = useState("all");
  const [txStatusFilter, setTxStatusFilter] = useState("all");
  const [subPage, setSubPage] = useState(1);
  const [txPage, setTxPage] = useState(1);

  // Plan create/edit dialog
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [planForm, setPlanForm] = useState<PlanFormState>(EMPTY_PLAN_FORM);
  const [savingPlan, setSavingPlan] = useState(false);
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);

  // Assign / Manage subscriber dialog & quick user search
  const [assignQuery, setAssignQuery] = useState("");
  const [assignCandidates, setAssignCandidates] = useState<AdminUserRecord[]>([]);
  const [searchingAssign, setSearchingAssign] = useState(false);
  const [subDialogTarget, setSubDialogTarget] = useState<SubscriberFormState | null>(null);
  const [savingSub, setSavingSub] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getSubscriptions({
        search: search.trim() || undefined,
        planSlug: planSlugFilter,
        subStatus: subStatusFilter,
        txStatus: txStatusFilter,
        subPage,
        subLimit: 15,
        txPage,
        txLimit: 15,
      });
      setData(res);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [search, planSlugFilter, subStatusFilter, txStatusFilter, subPage, txPage]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  useEffect(() => {
    if (!assignQuery.trim()) {
      setAssignCandidates([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearchingAssign(true);
      try {
        const res = await adminApi.listUsers({ search: assignQuery.trim(), limit: 8 });
        setAssignCandidates(res.users);
      } catch {
        setAssignCandidates([]);
      } finally {
        setSearchingAssign(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [assignQuery]);

  const openCreatePlanDialog = () => {
    const nextOrder = (data?.plans.length ?? 0) + 1;
    setPlanForm({ ...EMPTY_PLAN_FORM, sortOrder: String(nextOrder) });
    setPlanDialogOpen(true);
  };

  const openEditPlanDialog = (p: SubscriptionPlanDto) => {
    setPlanForm({
      editingId: p.id,
      isBuiltIn: p.isBuiltIn,
      slug: p.slug,
      name: p.name,
      description: p.description || "",
      tier: p.tier,
      currency: p.pricing.currency || "USD",
      monthlyPrice: p.pricing.monthlyPriceCents ? String(p.pricing.monthlyPriceCents / 100) : "0",
      yearlyPrice: p.pricing.yearlyPriceCents ? String(p.pricing.yearlyPriceCents / 100) : "0",
      monthlyEnabled: p.pricing.billingIntervals.includes("monthly"),
      yearlyEnabled: p.pricing.billingIntervals.includes("yearly"),
      maxResumes: p.limits.maxResumes !== null ? String(p.limits.maxResumes) : "",
      maxPortfolios: p.limits.maxPortfolios !== null ? String(p.limits.maxPortfolios) : "",
      aiDailyLimit: p.limits.aiDailyLimit !== null ? String(p.limits.aiDailyLimit) : "",
      aiMonthlyLimit: p.limits.aiMonthlyLimit !== null ? String(p.limits.aiMonthlyLimit) : "",
      allowPremiumTemplates: p.limits.allowPremiumTemplates,
      exportPdf: p.limits.allowedExports.pdf,
      exportDocx: p.limits.allowedExports.docx,
      exportPortfolioSource: p.limits.allowedExports.portfolioSource,
      exportPortfolioStatic: p.limits.allowedExports.portfolioStatic,
      featuresText: (p.features || []).join("\n"),
      badge: p.badge || "",
      isActive: p.isActive,
      isDefault: p.isDefault,
      sortOrder: String(p.sortOrder ?? 0),
    });
    setPlanDialogOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || savingPlan) return;

    const intervals: BillingIntervalOption[] = [];
    if (planForm.monthlyEnabled) intervals.push("monthly");
    if (planForm.yearlyEnabled) intervals.push("yearly");
    if (intervals.length === 0) intervals.push("monthly");

    const features = planForm.featuresText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const payload = {
      name: planForm.name.trim(),
      description: planForm.description.trim(),
      tier: planForm.tier,
      pricing: {
        currency: planForm.currency,
        monthlyPriceCents: planForm.tier === "free" ? 0 : parsePriceToCents(planForm.monthlyPrice),
        yearlyPriceCents: planForm.tier === "free" ? 0 : parsePriceToCents(planForm.yearlyPrice),
        billingIntervals: intervals,
      },
      limits: {
        maxResumes: parseNullableLimit(planForm.maxResumes),
        maxPortfolios: parseNullableLimit(planForm.maxPortfolios),
        aiDailyLimit: parseNullableLimit(planForm.aiDailyLimit),
        aiMonthlyLimit: parseNullableLimit(planForm.aiMonthlyLimit),
        allowPremiumTemplates: planForm.allowPremiumTemplates,
        allowedExports: {
          pdf: planForm.exportPdf,
          docx: planForm.exportDocx,
          portfolioSource: planForm.exportPortfolioSource,
          portfolioStatic: planForm.exportPortfolioStatic,
        },
      },
      features,
      badge: planForm.badge.trim(),
      isActive: planForm.isActive,
      isDefault: planForm.isDefault,
      sortOrder: Math.max(0, Number(planForm.sortOrder) || 0),
    };

    setSavingPlan(true);
    try {
      if (planForm.editingId) {
        await adminApi.updateSubscriptionPlan(planForm.editingId, payload);
        toast.success(`Updated plan "${payload.name}"`);
      } else {
        await adminApi.createSubscriptionPlan({
          ...payload,
          slug: slugifyPlan(planForm.slug || planForm.name),
        });
        toast.success(`Created plan "${payload.name}"`);
      }
      setPlanDialogOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingPlan(false);
    }
  };

  const handleTogglePlanActive = async (plan: SubscriptionPlanDto) => {
    if (!canManage) return;
    try {
      await adminApi.updateSubscriptionPlan(plan.id, { isActive: !plan.isActive });
      toast.success(`${plan.name} ${plan.isActive ? "deactivated" : "activated"}`);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeletePlan = async (plan: SubscriptionPlanDto) => {
    if (!canManage || deletingPlanId) return;
    setDeletingPlanId(plan.id);
    try {
      await adminApi.deleteSubscriptionPlan(plan.id);
      toast.success(`Deleted plan "${plan.name}"`);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeletingPlanId(null);
    }
  };

  const openSubscriberDialog = (sub: AdminSubscriberRecord) => {
    if (!sub.user) return;
    setSubDialogTarget({
      userId: sub.user.id,
      userName: sub.user.name,
      userEmail: sub.user.email,
      planSlug: sub.planSlug,
      status: sub.status,
      billingInterval: sub.billingInterval,
      startsAt: sub.startsAt ? sub.startsAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
      expiresAt: sub.expiresAt ? sub.expiresAt.slice(0, 10) : "",
      adminNote: sub.adminNote || "",
    });
  };

  const openAssignNewUserDialog = (u: AdminUserRecord) => {
    const firstActivePlan = data?.plans.find((p) => p.isActive && p.tier === "premium") || data?.plans[0];
    setSubDialogTarget({
      userId: u.id,
      userName: u.name,
      userEmail: u.email,
      planSlug: firstActivePlan?.slug || "free",
      status: "active",
      billingInterval: firstActivePlan?.tier === "premium" ? "monthly" : "free",
      startsAt: new Date().toISOString().slice(0, 10),
      expiresAt: "",
      adminNote: "",
    });
  };

  const handleSaveSubscriber = async () => {
    if (!canManage || !subDialogTarget || savingSub) return;
    setSavingSub(true);
    try {
      await adminApi.upsertUserSubscription(subDialogTarget.userId, {
        planSlug: subDialogTarget.planSlug,
        status: subDialogTarget.status,
        billingInterval: subDialogTarget.billingInterval,
        startsAt: subDialogTarget.startsAt ? new Date(`${subDialogTarget.startsAt}T00:00:00Z`).toISOString() : undefined,
        expiresAt: subDialogTarget.expiresAt
          ? new Date(`${subDialogTarget.expiresAt}T23:59:59Z`).toISOString()
          : null,
        adminNote: subDialogTarget.adminNote.trim(),
      });
      toast.success(`Updated subscription for ${subDialogTarget.userEmail}`);
      setSubDialogTarget(null);
      setAssignQuery("");
      setAssignCandidates([]);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingSub(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Subscriptions & Pricing Management"
        description="Configure free and premium plans, enforce resume/portfolio/AI/template limits, and manage subscriber lifecycles."
        actions={
          canManage ? (
            <Button type="button" size="sm" onClick={openCreatePlanDialog}>
              <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Create Plan
            </Button>
          ) : null
        }
      />

      {/* Payment Gateway Transparency Banner (Zero Fake Revenue / Charges) */}
      <Card
        className={
          data?.paymentGateway.configured
            ? "border-emerald-500/30 bg-emerald-500/5 shadow-2xs"
            : "border-amber-500/30 bg-amber-500/5 shadow-2xs"
        }
      >
        <CardContent className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" aria-hidden />
            <div className="space-y-0.5 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm">
                  {data?.paymentGateway.label || "Payment Gateway Status"}
                </span>
                <Badge variant={data?.paymentGateway.configured ? "default" : "outline"} className="text-[10px]">
                  {data?.paymentGateway.configured ? "Live Gateway" : "Admin-Managed Mode"}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                {data?.paymentGateway.note ||
                  "Plan limits and template access rules are strictly enforced by the backend."}
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="text-[11px] shrink-0 self-start sm:self-center">
            Server Enforcement Active
          </Badge>
        </CardContent>
      </Card>

      {/* KPI Strip */}
      {loading && !data ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            label="Active Plans"
            value={data.overview.activePlans}
            sublabel={`${data.overview.totalPlans} total configured`}
            icon={Layers}
            tone="blue"
          />
          <AdminStatCard
            label="Assigned Subscriptions"
            value={data.overview.assignedSubscriptions}
            sublabel={`${data.overview.premiumSubscribers} premium · ${data.overview.expiringSoonCount} expiring (7d)`}
            icon={Users}
            tone="emerald"
          />
          <AdminStatCard
            label="Failed Payments"
            value={data.overview.failedPaymentsCount}
            sublabel={
              data.paymentGateway.configured
                ? `${data.overview.totalPaymentTransactions} gateway events`
                : "No payment gateway configured"
            }
            icon={AlertTriangle}
            tone={data.overview.failedPaymentsCount > 0 ? "amber" : "default"}
          />
          <AdminStatCard
            label="Tracked Usage Events"
            value={data.overview.totalUsageTransactions}
            sublabel={`${data.overview.freePlanUsers} users on Free tier`}
            icon={CreditCard}
            tone="violet"
          />
        </div>
      ) : null}

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      <Tabs defaultValue="plans" className="space-y-4">
        <TabsList className="grid w-full max-w-2xl grid-cols-2 sm:grid-cols-4 h-auto gap-1">
          <TabsTrigger value="plans">Plans &amp; Pricing ({data?.plans.length ?? 0})</TabsTrigger>
          <TabsTrigger value="subscribers">Subscribers ({data?.subscribersPagination.total ?? 0})</TabsTrigger>
          <TabsTrigger value="transactions">
            Transactions ({data?.transactionsPagination.total ?? 0})
          </TabsTrigger>
          <TabsTrigger value="matrix">Entitlement Matrix</TabsTrigger>
        </TabsList>

        {/* TAB 1: PLANS & PRICING CONFIGURATION */}
        <TabsContent value="plans" className="mt-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-lg border bg-muted/40 p-1 text-xs">
              <button
                type="button"
                onClick={() => setBillingPreview("monthly")}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                  billingPreview === "monthly" ? "bg-background shadow-2xs text-foreground" : "text-muted-foreground"
                }`}
              >
                Monthly Pricing
              </button>
              <button
                type="button"
                onClick={() => setBillingPreview("yearly")}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                  billingPreview === "yearly" ? "bg-background shadow-2xs text-foreground" : "text-muted-foreground"
                }`}
              >
                Yearly Pricing
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Backend enforces resume counts, portfolio counts, AI quotas, and premium templates on every API call.
            </p>
          </div>

          {!data || data.plans.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No subscription plans configured"
              description="Create your first subscription plan to manage limits and pricing."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.plans.map((plan) => {
                const displayPrice =
                  billingPreview === "yearly"
                    ? formatPriceCents(plan.pricing.yearlyPriceCents, plan.pricing.currency)
                    : formatPriceCents(plan.pricing.monthlyPriceCents, plan.pricing.currency);
                const intervalSupported = plan.pricing.billingIntervals.includes(billingPreview);

                return (
                  <Card
                    key={plan.id}
                    className={`flex flex-col border-border/75 shadow-2xs ${
                      !plan.isActive ? "opacity-75 bg-muted/20" : ""
                    }`}
                  >
                    <CardHeader className="pb-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <CardTitle className="text-base truncate">{plan.name}</CardTitle>
                            <Badge variant={plan.tier === "premium" ? "default" : "secondary"} className="text-[10px]">
                              {plan.tier === "premium" ? (
                                <>
                                  <Crown className="mr-1 h-2.5 w-2.5" aria-hidden />
                                  Premium
                                </>
                              ) : (
                                "Free"
                              )}
                            </Badge>
                            {plan.isDefault && (
                              <Badge variant="outline" className="text-[10px] border-primary/40 text-primary">
                                Default
                              </Badge>
                            )}
                            {!plan.isActive && (
                              <Badge variant="destructive" className="text-[10px]">
                                Inactive
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-muted-foreground mt-0.5">{plan.slug}</p>
                        </div>
                        {plan.badge && (
                          <Badge variant="outline" className="text-[10px] shrink-0">
                            {plan.badge}
                          </Badge>
                        )}
                      </div>
                      {plan.description && (
                        <CardDescription className="text-xs leading-relaxed">{plan.description}</CardDescription>
                      )}
                    </CardHeader>

                    <CardContent className="flex-1 flex flex-col justify-between space-y-4 text-xs">
                      <div className="space-y-3">
                        <div className="rounded-lg border bg-muted/30 px-3 py-2.5 flex items-baseline justify-between">
                          <div>
                            <span className="text-2xl font-bold tabular-nums">{displayPrice}</span>
                            <span className="text-muted-foreground ml-1">
                              /{billingPreview === "yearly" ? "year" : "month"}
                            </span>
                            {!intervalSupported && plan.tier === "premium" && (
                              <span className="ml-2 text-[10px] text-amber-600">(interval disabled)</span>
                            )}
                          </div>
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            {plan.subscriberCount} subscriber(s)
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div className="rounded-md border px-2.5 py-1.5 flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <FileText className="h-3 w-3" aria-hidden /> Resumes
                            </span>
                            <span className="font-semibold tabular-nums">
                              {plan.limits.maxResumes !== null ? plan.limits.maxResumes : "Unlimited"}
                            </span>
                          </div>
                          <div className="rounded-md border px-2.5 py-1.5 flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Globe className="h-3 w-3" aria-hidden /> Portfolios
                            </span>
                            <span className="font-semibold tabular-nums">
                              {plan.limits.maxPortfolios !== null ? plan.limits.maxPortfolios : "Unlimited"}
                            </span>
                          </div>
                          <div className="rounded-md border px-2.5 py-1.5 flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Sparkles className="h-3 w-3" aria-hidden /> AI Daily
                            </span>
                            <span className="font-semibold tabular-nums">
                              {plan.limits.aiDailyLimit !== null ? `${plan.limits.aiDailyLimit}/d` : "Unlimited"}
                            </span>
                          </div>
                          <div className="rounded-md border px-2.5 py-1.5 flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Sparkles className="h-3 w-3" aria-hidden /> AI Month
                            </span>
                            <span className="font-semibold tabular-nums">
                              {plan.limits.aiMonthlyLimit !== null ? `${plan.limits.aiMonthlyLimit}/mo` : "Unlimited"}
                            </span>
                          </div>
                        </div>

                        <div className="rounded-md border px-2.5 py-1.5 flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground">Premium Templates</span>
                          <Badge
                            variant={plan.limits.allowPremiumTemplates ? "default" : "outline"}
                            className="text-[10px]"
                          >
                            {plan.limits.allowPremiumTemplates ? "Allowed" : "Restricted"}
                          </Badge>
                        </div>

                        {plan.features.length > 0 && (
                          <ul className="space-y-1 pt-1 text-[11px] text-muted-foreground">
                            {plan.features.slice(0, 4).map((feat) => (
                              <li key={feat} className="flex items-start gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" aria-hidden />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {canManage && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => openEditPlanDialog(plan)}
                            >
                              <Edit3 className="mr-1 h-3 w-3" aria-hidden />
                              Edit Plan
                            </Button>
                            {!plan.isDefault && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => void handleTogglePlanActive(plan)}
                              >
                                {plan.isActive ? "Deactivate" : "Activate"}
                              </Button>
                            )}
                          </div>
                          {!plan.isBuiltIn && !plan.isDefault && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              disabled={deletingPlanId === plan.id}
                              onClick={() => void handleDeletePlan(plan)}
                              aria-label={`Delete ${plan.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden />
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: SUBSCRIBER LIFECYCLE MANAGEMENT */}
        <TabsContent value="subscribers" className="mt-0 space-y-4">
          {canManage && (
            <Card className="border-border/75 shadow-2xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-primary" aria-hidden />
                  Assign Plan to User
                </CardTitle>
                <CardDescription>
                  Search any registered user by name or email to assign a plan, set billing interval, and configure start/expiry dates.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative max-w-md">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
                  <Input
                    placeholder="Find user to assign plan…"
                    value={assignQuery}
                    onChange={(e) => setAssignQuery(e.target.value)}
                    className="pl-8 h-9 text-xs"
                  />
                </div>
                {searchingAssign && <p className="text-xs text-muted-foreground">Searching accounts…</p>}
                {assignCandidates.length > 0 && (
                  <ul className="divide-y rounded-lg border border-border/75 text-xs">
                    {assignCandidates.map((u) => (
                      <li key={u.id} className="p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-medium block truncate">{u.name}</span>
                          <span className="text-muted-foreground block truncate">{u.email}</span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openAssignNewUserDialog(u)}
                        >
                          Assign Plan
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3 space-y-3">
              <div>
                <CardTitle className="text-base">Subscribers ({data?.subscribersPagination.total ?? 0})</CardTitle>
                <CardDescription>
                  Users with explicit subscription assignments, dates, status, and server-verified usage totals.
                </CardDescription>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <div className="relative sm:col-span-2">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
                  <Input
                    placeholder="Filter subscribers by name or email…"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setSubPage(1);
                    }}
                    className="pl-8 h-9 text-xs"
                  />
                </div>
                <select
                  aria-label="Filter subscribers by plan"
                  value={planSlugFilter}
                  onChange={(e) => {
                    setPlanSlugFilter(e.target.value);
                    setSubPage(1);
                  }}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="all">All plans</option>
                  {data?.plans.map((p) => (
                    <option key={p.id} value={p.slug}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter subscribers by status"
                  value={subStatusFilter}
                  onChange={(e) => {
                    setSubStatusFilter(e.target.value);
                    setSubPage(1);
                  }}
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="trialing">Trialing</option>
                  <option value="past_due">Past Due</option>
                  <option value="canceled">Canceled</option>
                  <option value="expired">Expired</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </CardHeader>

            <CardContent>
              {!data || data.subscribers.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No assigned subscriber records"
                  description="Users without custom subscriptions run automatically on the default Free Open Access plan. Use 'Assign Plan to User' above to manage individual subscribers."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border/75">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground border-b border-border/75">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">Subscriber</th>
                        <th className="py-2.5 px-3 font-medium">Plan</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-3 font-medium">Billing</th>
                        <th className="py-2.5 px-3 font-medium">Start Date</th>
                        <th className="py-2.5 px-3 font-medium">Expiry Date</th>
                        <th className="py-2.5 px-3 font-medium text-right">Usage (R / P)</th>
                        <th className="py-2.5 px-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {data.subscribers.map((sub) => (
                        <tr key={sub.id} className="hover:bg-muted/20">
                          <td className="py-2.5 px-3">
                            {sub.user ? (
                              <div>
                                <Link
                                  to={`/admin/users/${sub.user.id}`}
                                  className="font-medium text-primary hover:underline block"
                                >
                                  {sub.user.name}
                                </Link>
                                <span className="text-[11px] text-muted-foreground">{sub.user.email}</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Removed user</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-medium block">{sub.planName}</span>
                            <span className="text-[10px] font-mono text-muted-foreground">{sub.planSlug}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <Badge variant={statusBadgeVariant(sub.status)} className="text-[10px] capitalize">
                              {sub.status.replace("_", " ")}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 capitalize text-muted-foreground">{sub.billingInterval}</td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground tabular-nums">
                            {new Date(sub.startsAt).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground tabular-nums">
                            {sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString() : "No expiry"}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums text-muted-foreground">
                            {sub.usage.resumesCount} / {sub.usage.portfoliosCount}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {canManage && sub.user && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => openSubscriberDialog(sub)}
                              >
                                Manage
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {data && data.subscribersPagination.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Page {data.subscribersPagination.page} of {data.subscribersPagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={subPage <= 1}
                      onClick={() => setSubPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={subPage >= data.subscribersPagination.totalPages}
                      onClick={() => setSubPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: TRANSACTIONS & FAILED PAYMENTS */}
        <TabsContent value="transactions" className="mt-0">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader className="pb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-primary" aria-hidden />
                  Payment Transactions &amp; Failed Payments
                </CardTitle>
                <CardDescription>
                  Authentic payment gateway transaction records (never fabricated when billing is not connected).
                </CardDescription>
              </div>
              <select
                aria-label="Filter transactions by status"
                value={txStatusFilter}
                onChange={(e) => {
                  setTxStatusFilter(e.target.value);
                  setTxPage(1);
                }}
                className="h-9 rounded-md border bg-background px-2.5 text-xs w-44"
              >
                <option value="all">All statuses</option>
                <option value="failed">Failed payments</option>
                <option value="succeeded">Succeeded</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
              </select>
            </CardHeader>

            <CardContent>
              {!data || data.transactions.length === 0 ? (
                <EmptyState
                  icon={Receipt}
                  title="No payment transactions recorded"
                  description={
                    data?.paymentGateway.configured
                      ? "No gateway payment events match the current filter."
                      : "No payment provider (Stripe or Razorpay) is configured yet, so zero charge or failed payment events exist."
                  }
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border/75">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground border-b border-border/75">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">User</th>
                        <th className="py-2.5 px-3 font-medium">Plan</th>
                        <th className="py-2.5 px-3 font-medium">Provider</th>
                        <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-3 font-medium">Failure Details</th>
                        <th className="py-2.5 px-3 font-medium">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {data.transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-2.5 px-3">
                            {tx.user ? (
                              <div>
                                <Link
                                  to={`/admin/users/${tx.user.id}`}
                                  className="font-medium text-primary hover:underline block"
                                >
                                  {tx.user.name}
                                </Link>
                                <span className="text-[11px] text-muted-foreground">{tx.user.email}</span>
                              </div>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px]">{tx.planSlug || "—"}</td>
                          <td className="py-2.5 px-3 capitalize">{tx.provider}</td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            {formatPriceCents(tx.amountCents, (tx.currency as SubscriptionCurrency) || "USD")}
                          </td>
                          <td className="py-2.5 px-3">
                            <Badge variant={statusBadgeVariant(tx.status)} className="text-[10px] capitalize">
                              {tx.status}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 text-muted-foreground">
                            {tx.status === "failed"
                              ? [tx.failureCode, tx.failureMessage].filter(Boolean).join(" — ") || "Failed"
                              : "—"}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground tabular-nums">
                            {new Date(tx.occurredAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: FEATURE ENTITLEMENT MATRIX */}
        <TabsContent value="matrix" className="mt-0">
          <Card className="border-border/75 shadow-2xs">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
                Feature Entitlement &amp; Export Rules
              </CardTitle>
              <CardDescription>
                Core workspace capability policy combined with server-enforced subscription plan quotas.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {data?.features.map((f) => (
                <div
                  key={f.id}
                  className="rounded-lg border p-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-sm">{f.label}</p>
                    <p className="text-muted-foreground">{f.whatYouReceive}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{f.rateLimit}</p>
                  </div>
                  <Badge variant="outline" className="self-start sm:self-center shrink-0">
                    {f.access.toUpperCase()} · {f.creditsRequired} credits
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* CREATE / EDIT SUBSCRIPTION PLAN DIALOG */}
      <Dialog open={planDialogOpen} onOpenChange={setPlanDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {planForm.editingId ? `Edit Plan — ${planForm.name}` : "Create Subscription Plan"}
            </DialogTitle>
            <DialogDescription>
              Configure billing intervals, pricing, creation limits, AI quotas, and premium template access.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSavePlan} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="plan-name">Plan Name</Label>
                <Input
                  id="plan-name"
                  required
                  placeholder="e.g. Pro"
                  value={planForm.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setPlanForm((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: !prev.editingId ? slugifyPlan(nextName) : prev.slug,
                    }));
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="plan-slug">Plan Slug</Label>
                <Input
                  id="plan-slug"
                  required
                  disabled={Boolean(planForm.editingId)}
                  placeholder="e.g. pro"
                  value={planForm.slug}
                  onChange={(e) => setPlanForm((prev) => ({ ...prev, slug: slugifyPlan(e.target.value) }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="plan-description">Description</Label>
              <Input
                id="plan-description"
                placeholder="Short plan summary for billing & admin reference"
                value={planForm.description}
                onChange={(e) => setPlanForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="plan-tier">Tier Type</Label>
                <select
                  id="plan-tier"
                  disabled={planForm.isBuiltIn}
                  value={planForm.tier}
                  onChange={(e) =>
                    setPlanForm((prev) => {
                      const t = e.target.value as SubscriptionPlanTier;
                      return {
                        ...prev,
                        tier: t,
                        monthlyPrice: t === "free" ? "0" : prev.monthlyPrice,
                        yearlyPrice: t === "free" ? "0" : prev.yearlyPrice,
                      };
                    })
                  }
                  className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="free">Free</option>
                  <option value="premium">Premium</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="plan-currency">Currency</Label>
                <select
                  id="plan-currency"
                  value={planForm.currency}
                  onChange={(e) =>
                    setPlanForm((prev) => ({ ...prev, currency: e.target.value as SubscriptionCurrency }))
                  }
                  className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                >
                  <option value="USD">USD ($)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="plan-monthly-price">Monthly Price</Label>
                <Input
                  id="plan-monthly-price"
                  type="number"
                  min={0}
                  step="0.01"
                  disabled={planForm.tier === "free"}
                  value={planForm.monthlyPrice}
                  onChange={(e) => setPlanForm((prev) => ({ ...prev, monthlyPrice: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="plan-yearly-price">Yearly Price</Label>
                <Input
                  id="plan-yearly-price"
                  type="number"
                  min={0}
                  step="0.01"
                  disabled={planForm.tier === "free"}
                  value={planForm.yearlyPrice}
                  onChange={(e) => setPlanForm((prev) => ({ ...prev, yearlyPrice: e.target.value }))}
                />
              </div>
            </div>

            {/* Quotas & Resource Limits */}
            <div className="rounded-lg border p-3.5 space-y-3 bg-muted/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Enforced Usage Limits</span>
                <span className="text-[11px] text-muted-foreground">Leave blank for Unlimited</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="space-y-1">
                  <Label htmlFor="plan-max-resumes" className="text-[11px]">Max Resumes</Label>
                  <Input
                    id="plan-max-resumes"
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    value={planForm.maxResumes}
                    onChange={(e) => setPlanForm((prev) => ({ ...prev, maxResumes: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="plan-max-portfolios" className="text-[11px]">Max Portfolios</Label>
                  <Input
                    id="plan-max-portfolios"
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    value={planForm.maxPortfolios}
                    onChange={(e) => setPlanForm((prev) => ({ ...prev, maxPortfolios: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="plan-ai-daily" className="text-[11px]">AI Daily Limit</Label>
                  <Input
                    id="plan-ai-daily"
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    value={planForm.aiDailyLimit}
                    onChange={(e) => setPlanForm((prev) => ({ ...prev, aiDailyLimit: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="plan-ai-monthly" className="text-[11px]">AI Monthly Limit</Label>
                  <Input
                    id="plan-ai-monthly"
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    value={planForm.aiMonthlyLimit}
                    onChange={(e) => setPlanForm((prev) => ({ ...prev, aiMonthlyLimit: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border p-3 space-y-2 text-xs">
                <span className="font-semibold block">Billing Intervals &amp; Template Access</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planForm.monthlyEnabled}
                    onChange={(e) => setPlanForm((prev) => ({ ...prev, monthlyEnabled: e.target.checked }))}
                  />
                  <span>Enable Monthly billing interval</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planForm.yearlyEnabled}
                    onChange={(e) => setPlanForm((prev) => ({ ...prev, yearlyEnabled: e.target.checked }))}
                  />
                  <span>Enable Yearly billing interval</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    id="plan-allow-premium-templates"
                    type="checkbox"
                    checked={planForm.allowPremiumTemplates}
                    onChange={(e) =>
                      setPlanForm((prev) => ({ ...prev, allowPremiumTemplates: e.target.checked }))
                    }
                  />
                  <span className="font-medium">Allow Premium Templates</span>
                </label>
              </div>

              <div className="rounded-lg border p-3 space-y-2 text-xs">
                <span className="font-semibold block">Status &amp; Exports</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={planForm.isDefault}
                    checked={planForm.isActive}
                    onChange={(e) => setPlanForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                  />
                  <span>Plan Active (available for assignment)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planForm.isDefault}
                    onChange={(e) =>
                      setPlanForm((prev) => ({
                        ...prev,
                        isDefault: e.target.checked,
                        isActive: e.target.checked ? true : prev.isActive,
                      }))
                    }
                  />
                  <span>Set as Default Workspace Plan</span>
                </label>
                <div className="flex flex-wrap gap-3 pt-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={planForm.exportPdf}
                      onChange={(e) => setPlanForm((prev) => ({ ...prev, exportPdf: e.target.checked }))}
                    />
                    <span>PDF</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={planForm.exportDocx}
                      onChange={(e) => setPlanForm((prev) => ({ ...prev, exportDocx: e.target.checked }))}
                    />
                    <span>DOCX</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={planForm.exportPortfolioSource}
                      onChange={(e) =>
                        setPlanForm((prev) => ({ ...prev, exportPortfolioSource: e.target.checked }))
                      }
                    />
                    <span>Portfolio Source</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={planForm.exportPortfolioStatic}
                      onChange={(e) =>
                        setPlanForm((prev) => ({ ...prev, exportPortfolioStatic: e.target.checked }))
                      }
                    />
                    <span>Static ZIP</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="plan-features">Feature Bullets (one per line)</Label>
                <textarea
                  id="plan-features"
                  rows={3}
                  className="w-full rounded-md border bg-background px-3 py-2 text-xs"
                  value={planForm.featuresText}
                  onChange={(e) => setPlanForm((prev) => ({ ...prev, featuresText: e.target.value }))}
                />
              </div>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="plan-badge">Badge (Optional)</Label>
                  <Input
                    id="plan-badge"
                    placeholder="e.g. Popular"
                    value={planForm.badge}
                    onChange={(e) => setPlanForm((prev) => ({ ...prev, badge: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="plan-sort">Sort Order</Label>
                  <Input
                    id="plan-sort"
                    type="number"
                    min={0}
                    value={planForm.sortOrder}
                    onChange={(e) => setPlanForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" disabled={savingPlan} onClick={() => setPlanDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingPlan}>
                {savingPlan && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
                {planForm.editingId ? "Save Plan Changes" : "Create Plan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MANAGE / ASSIGN SUBSCRIBER DIALOG */}
      <Dialog open={subDialogTarget !== null} onOpenChange={(o) => !o && setSubDialogTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Manage Subscription — {subDialogTarget?.userName}</DialogTitle>
            <DialogDescription>
              Assign plan, lifecycle status, billing interval, and start/expiry dates for{" "}
              <strong>{subDialogTarget?.userEmail}</strong>.
            </DialogDescription>
          </DialogHeader>
          {subDialogTarget && (
            <div className="space-y-3 py-1">
              <div className="space-y-1.5">
                <Label htmlFor="sub-plan-select">Subscription Plan</Label>
                <select
                  id="sub-plan-select"
                  value={subDialogTarget.planSlug}
                  onChange={(e) => setSubDialogTarget({ ...subDialogTarget, planSlug: e.target.value })}
                  className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                >
                  {data?.plans.map((p) => (
                    <option key={p.id} value={p.slug}>
                      {p.name} ({p.tier}){!p.isActive ? " [Inactive]" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sub-status-select">Status</Label>
                  <select
                    id="sub-status-select"
                    value={subDialogTarget.status}
                    onChange={(e) =>
                      setSubDialogTarget({ ...subDialogTarget, status: e.target.value as SubscriberStatus })
                    }
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                  >
                    <option value="active">Active</option>
                    <option value="trialing">Trialing</option>
                    <option value="past_due">Past Due</option>
                    <option value="canceled">Canceled</option>
                    <option value="expired">Expired</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sub-interval-select">Billing Interval</Label>
                  <select
                    id="sub-interval-select"
                    value={subDialogTarget.billingInterval}
                    onChange={(e) =>
                      setSubDialogTarget({
                        ...subDialogTarget,
                        billingInterval: e.target.value as SubscriberInterval,
                      })
                    }
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-xs"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="free">Free</option>
                    <option value="manual">Manual</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sub-starts-at">Start Date</Label>
                  <Input
                    id="sub-starts-at"
                    type="date"
                    value={subDialogTarget.startsAt}
                    onChange={(e) => setSubDialogTarget({ ...subDialogTarget, startsAt: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sub-expires-at">Expiry Date (Optional)</Label>
                  <Input
                    id="sub-expires-at"
                    type="date"
                    value={subDialogTarget.expiresAt}
                    onChange={(e) => setSubDialogTarget({ ...subDialogTarget, expiresAt: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sub-admin-note">Admin Note (Optional)</Label>
                <Input
                  id="sub-admin-note"
                  placeholder="Reason for plan change or expiry"
                  value={subDialogTarget.adminNote}
                  onChange={(e) => setSubDialogTarget({ ...subDialogTarget, adminNote: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={savingSub} onClick={() => setSubDialogTarget(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={savingSub} onClick={() => void handleSaveSubscriber()}>
              {savingSub && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
              Save Subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
