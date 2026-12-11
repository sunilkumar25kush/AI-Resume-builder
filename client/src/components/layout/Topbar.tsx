import { Menu } from "lucide-react";
import { useLocation } from "react-router";

import { NotificationsBell } from "@/components/layout/NotificationsBell";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { UserMenu } from "@/components/layout/UserMenu";
import { Button } from "@/components/ui/button";
import { NAV_GROUPS } from "@/constants/nav";
import { useUiStore } from "@/stores/ui";

const ROUTE_TITLES: { prefix: string; title: string }[] = [
  { prefix: "/resumes/new", title: "Create New Resume" },
  { prefix: "/resumes", title: "My Resumes" },
  { prefix: "/portfolios", title: "My Portfolios" },
  { prefix: "/github-readme", title: "GitHub README Generator" },
  { prefix: "/intelligence", title: "Resume Intelligence" },
  { prefix: "/ats-check", title: "ATS Checker" },
  { prefix: "/optimize", title: "AI Job Optimization" },
  { prefix: "/jds", title: "Job Descriptions" },
  { prefix: "/wizard", title: "AI Resume Wizard" },
  { prefix: "/build", title: "Scratch Builder" },
  { prefix: "/plans", title: "Plans & Billing" },
  { prefix: "/usage", title: "Usage & Analytics" },
  { prefix: "/settings", title: "Settings" },
  { prefix: "/support", title: "Help & Support" },
  { prefix: "/profile", title: "Profile" },
  { prefix: "/notifications", title: "Notifications" },
  { prefix: "/dashboard", title: "Dashboard" },
];

/** Current page title derived from nav config and nested route prefixes. */
function usePageTitle(): string {
  const { pathname } = useLocation();
  if (pathname === "/") return "Dashboard";
  for (const group of NAV_GROUPS) {
    const match = group.items.find((item) => item.href && item.href === pathname);
    if (match) return match.label;
  }
  const routeMatch = ROUTE_TITLES.find((r) => pathname.startsWith(r.prefix));
  return routeMatch?.title ?? "";
}

export function Topbar() {
  const setDrawerOpen = useUiStore((state) => state.setDrawerOpen);
  const title = usePageTitle();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </Button>
          <span className="truncate text-sm font-medium text-muted-foreground">{title}</span>
        </div>
        <div className="flex h-9 items-center gap-1 shrink-0">
          <NotificationsBell />
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
