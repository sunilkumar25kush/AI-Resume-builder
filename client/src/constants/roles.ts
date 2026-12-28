import {
  Activity,
  BarChart3,
  Bot,
  CreditCard,
  FileCode2,
  FileText,
  Globe,
  LayoutDashboard,
  LayoutGrid,
  LifeBuoy,
  Newspaper,
  Settings,
  ShieldAlert,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { AdminRole, UserRole } from "@/types";

export const ADMIN_ROLES: readonly AdminRole[] = [
  "super_admin",
  "admin",
  "support_admin",
  "content_manager",
];

export const ALL_USER_ROLES: readonly UserRole[] = [
  "user",
  "super_admin",
  "admin",
  "support_admin",
  "content_manager",
];

export const PLAN_TIERS = ["free", "pro", "enterprise"] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const PLAN_LABELS: Record<PlanTier, string> = {
  free: "Free Plan",
  pro: "Pro Plan",
  enterprise: "Enterprise",
};

export type AdminPermission =
  | "dashboard:read"
  | "users:read"
  | "users:edit"
  | "users:suspend"
  | "users:role"
  | "users:delete"
  | "resumes:read"
  | "resumes:moderate"
  | "portfolios:read"
  | "portfolios:moderate"
  | "templates:read"
  | "templates:manage"
  | "ai_usage:read"
  | "ai_usage:manage"
  | "subscriptions:read"
  | "subscriptions:manage"
  | "analytics:read"
  | "support:manage"
  | "content:manage"
  | "settings:read"
  | "settings:manage"
  | "audit:read";

export const ROLE_LABELS: Record<UserRole, string> = {
  user: "User",
  super_admin: "Super Admin",
  admin: "Admin",
  support_admin: "Support Admin",
  content_manager: "Content Manager",
};

export const ROLE_PERMISSIONS: Record<UserRole, readonly AdminPermission[]> = {
  user: [],
  super_admin: [
    "dashboard:read",
    "users:read",
    "users:edit",
    "users:suspend",
    "users:role",
    "users:delete",
    "resumes:read",
    "resumes:moderate",
    "portfolios:read",
    "portfolios:moderate",
    "templates:read",
    "templates:manage",
    "ai_usage:read",
    "ai_usage:manage",
    "subscriptions:read",
    "subscriptions:manage",
    "analytics:read",
    "support:manage",
    "content:manage",
    "settings:read",
    "settings:manage",
    "audit:read",
  ],
  admin: [
    "dashboard:read",
    "users:read",
    "users:edit",
    "users:suspend",
    "resumes:read",
    "resumes:moderate",
    "portfolios:read",
    "portfolios:moderate",
    "templates:read",
    "templates:manage",
    "ai_usage:read",
    "ai_usage:manage",
    "subscriptions:read",
    "subscriptions:manage",
    "analytics:read",
    "support:manage",
    "content:manage",
    "audit:read",
  ],
  support_admin: [
    "dashboard:read",
    "users:read",
    "resumes:read",
    "portfolios:read",
    "support:manage",
  ],
  content_manager: [
    "dashboard:read",
    "templates:read",
    "templates:manage",
    "content:manage",
  ],
};

export const ADMIN_ALLOWED_EMAIL = "sunilkumar25@navgurukul.org";

export function isAllowedAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_ALLOWED_EMAIL);
}

export function isAdminRole(role?: UserRole | null): role is AdminRole {
  return Boolean(role && (ADMIN_ROLES as readonly string[]).includes(role));
}

export function hasAdminPermission(role: UserRole | undefined | null, permission: AdminPermission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: AdminPermission;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard, permission: "dashboard:read" },
  { label: "Users", href: "/admin/users", icon: Users, permission: "users:read" },
  { label: "Resumes", href: "/admin/resumes", icon: FileText, permission: "resumes:read" },
  { label: "Portfolios", href: "/admin/portfolios", icon: Globe, permission: "portfolios:read" },
  { label: "GitHub READMEs", href: "/admin/readmes", icon: FileCode2, permission: "portfolios:read" },
  { label: "Templates", href: "/admin/templates", icon: LayoutGrid, permission: "templates:read" },
  { label: "AI Usage", href: "/admin/ai-usage", icon: Bot, permission: "ai_usage:read" },
  { label: "Subscriptions", href: "/admin/subscriptions", icon: CreditCard, permission: "subscriptions:read" },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3, permission: "analytics:read" },
  { label: "Support & Feedback", href: "/admin/support", icon: LifeBuoy, permission: "support:manage" },
  { label: "Website Content", href: "/admin/content", icon: Newspaper, permission: "content:manage" },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: ShieldAlert, permission: "audit:read" },
  { label: "Settings", href: "/admin/settings", icon: Settings, permission: "settings:read" },
];

export const ADMIN_HEALTH_ICON = Activity;
