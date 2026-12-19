import {
  BarChart3,
  Brain,
  CreditCard,
  FileSearch,
  FileText,
  GitPullRequest,
  Globe,
  HelpCircle,
  LayoutDashboard,
  Newspaper,
  Route,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href?: string;
  icon: LucideIcon;
  soon?: boolean;
  adminOnly?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/** Restructured application sidebar navigation (MAIN + ACCOUNT). */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: "main",
    label: "Main",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "AI Resume Wizard", href: "/wizard", icon: Route },
      { label: "My Resumes", href: "/resumes", icon: FileText },
      { label: "ATS Check", href: "/ats-check", icon: FileSearch },
      { label: "My Portfolios", href: "/portfolios", icon: Globe },
      { label: "GitHub README Generator", href: "/github-readme", icon: GitPullRequest },
      { label: "Resume Intelligence", href: "/intelligence", icon: Brain },
    ],
  },
  {
    id: "account",
    label: "Account",
    items: [
      { label: "Plans & Billing", href: "/plans", icon: CreditCard },
      { label: "Usage & Analytics", href: "/usage", icon: BarChart3 },
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Help & Support", href: "/support", icon: HelpCircle },
    ],
  },
  {
    id: "admin",
    label: "Admin",
    items: [
      { label: "Admin Panel", href: "/admin/dashboard", icon: ShieldCheck, adminOnly: true },
      { label: "Blog CMS", href: "/admin/content", icon: Newspaper, adminOnly: true },
    ],
  },
];

export const MAIN_NAV = NAV_GROUPS.find((g) => g.id === "main")!;
export const ACCOUNT_NAV = NAV_GROUPS.find((g) => g.id === "account")!;
