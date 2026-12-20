import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
  ArrowLeft,
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  ShieldOff,
  User as UserIcon,
} from "lucide-react";

import { AdminCommandSearch } from "@/components/admin/AdminCommandSearch";
import { PageLoader } from "@/components/common/PageLoader";
import { NotificationsBell } from "@/components/layout/NotificationsBell";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { PageSeo } from "@/components/seo/PageSeo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ADMIN_NAV_ITEMS, hasAdminPermission, ROLE_LABELS } from "@/constants/roles";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";
import { useNotificationsStore } from "@/stores/notifications";
import { useUiStore } from "@/stores/ui";

function getInitials(name?: string): string {
  if (!name?.trim()) return "AD";
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useAuthStore((state) => state.user);
  const adminLogout = useAuthStore((state) => state.adminLogout);
  const fetchNotifications = useNotificationsStore((state) => state.fetch);
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const setCollapsed = useUiStore((state) => state.setSidebarCollapsed);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  const visibleNav = ADMIN_NAV_ITEMS.filter((item) => hasAdminPermission(user?.role, item.permission));
  const activeNav =
    visibleNav.find((item) => pathname === item.href) ||
    visibleNav.find((item) => item.href !== "/admin/dashboard" && pathname.startsWith(`${item.href}/`)) ||
    (pathname === "/admin/blog" ? visibleNav.find((i) => i.href === "/admin/content") : undefined) ||
    visibleNav[0];
  const nestedDetailBreadcrumb = /^\/admin\/users\/[^/]+$/.test(pathname)
    ? { parentHref: "/admin/users", parentLabel: "Users", currentLabel: "User Profile" }
    : /^\/admin\/resumes\/[^/]+$/.test(pathname)
      ? { parentHref: "/admin/resumes", parentLabel: "Resumes", currentLabel: "Resume Record" }
      : /^\/admin\/portfolios\/[^/]+$/.test(pathname)
        ? { parentHref: "/admin/portfolios", parentLabel: "Portfolios", currentLabel: "Portfolio Record" }
        : /^\/admin\/readmes\/[^/]+$/.test(pathname)
          ? { parentHref: "/admin/readmes", parentLabel: "GitHub READMEs", currentLabel: "README Preview" }
          : null;

  const handleLogout = async (allDevices = false) => {
    setLoggingOut(true);
    try {
      await adminLogout(allDevices);
      toast.success(allDevices ? "Revoked all active sessions across devices" : "Signed out of Admin Console");
      setRevokeDialogOpen(false);
      navigate("/admin/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const renderNavItems = (compact: boolean, onClickItem?: () => void) => (
    <nav className="flex flex-col gap-1 px-2.5 py-3" aria-label="Admin sidebar navigation">
      {visibleNav.map((item) => {
        const isBlogAlias = item.href === "/admin/content" && pathname === "/admin/blog";
        const linkEl = (
          <NavLink
            key={item.href}
            to={item.href}
            onClick={onClickItem}
            className={({ isActive }) =>
              cn(
                "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors",
                compact && "justify-center px-0",
                isActive || isBlogAlias
                  ? "bg-foreground text-background font-medium shadow-2xs"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0" aria-hidden />
            <span className={cn("truncate", compact && "hidden")}>{item.label}</span>
          </NavLink>
        );

        if (compact) {
          return (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          );
        }
        return linkEl;
      })}
    </nav>
  );

  return (
    <TooltipProvider delayDuration={180}>
      <div className="min-h-dvh bg-background text-foreground flex flex-col md:flex-row">
        <PageSeo
          title={`${activeNav?.label ?? "Admin Console"} | Admin · ResumeBuddy`}
          description="Protected SaaS control plane for platform analytics, RBAC governance, templates, and audit trails."
          noindex
        />

        {/* Desktop / Tablet Collapsible Left Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-30 hidden md:flex flex-col border-r border-border/75 bg-card/60 backdrop-blur-sm transition-[width] duration-200 w-16",
            collapsed ? "lg:w-16" : "lg:w-60",
          )}
        >
          <div className={cn("flex h-14 items-center border-b border-border/75 px-3", collapsed && "lg:justify-center")}>
            <Link to="/admin/dashboard" className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-foreground text-background shadow-2xs">
                <ShieldCheck className="h-4 w-4" aria-hidden />
              </div>
              <div className={cn("min-w-0 hidden lg:block", collapsed && "lg:hidden")}>
                <p className="text-xs font-semibold leading-tight tracking-tight truncate">ResumeBuddy</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {user?.role ? ROLE_LABELS[user.role] : "Admin"}
                </p>
              </div>
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="hidden lg:block">{renderNavItems(collapsed)}</div>
            <div className="lg:hidden">{renderNavItems(true)}</div>
          </div>

          <div className="border-t border-border/75 p-2 space-y-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className={cn("w-full justify-start h-8 text-xs text-muted-foreground", collapsed && "lg:justify-center lg:px-0")}
                >
                  <Link to="/dashboard">
                    <ArrowLeft className={cn("h-3.5 w-3.5 shrink-0", !collapsed && "lg:mr-2")} aria-hidden />
                    <span className={cn("hidden lg:inline truncate", collapsed && "lg:hidden")}>Back to App</span>
                  </Link>
                </Button>
              </TooltipTrigger>
              {collapsed && <TooltipContent side="right">Back to App</TooltipContent>}
            </Tooltip>

            <div className="hidden lg:flex justify-center pt-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-full text-muted-foreground"
                    onClick={() => setCollapsed(!collapsed)}
                    aria-label={collapsed ? "Expand admin sidebar" : "Collapse admin sidebar"}
                  >
                    {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden /> : <PanelLeftClose className="h-4 w-4" aria-hidden />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {collapsed ? "Expand sidebar" : "Collapse sidebar"}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div
          className={cn(
            "flex flex-1 flex-col min-w-0 transition-[padding] duration-200 md:pl-16",
            collapsed ? "lg:pl-16" : "lg:pl-60",
          )}
        >
          {/* Sticky Top Navigation Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border/75 bg-background/85 backdrop-blur-md px-3 sm:px-6">
            {/* Left: Mobile Trigger + Breadcrumb Navigation */}
            <div className="flex items-center gap-2 min-w-0">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="md:hidden h-9 w-9 shrink-0"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open admin navigation"
              >
                <Menu className="h-5 w-5" aria-hidden />
              </Button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
                <Link
                  to="/admin/dashboard"
                  className="hidden sm:inline text-muted-foreground hover:text-foreground transition-colors"
                >
                  Admin
                </Link>
                <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-muted-foreground/70 shrink-0" aria-hidden />
                {nestedDetailBreadcrumb ? (
                  <>
                    <Link
                      to={nestedDetailBreadcrumb.parentHref}
                      className="text-muted-foreground hover:text-foreground transition-colors truncate"
                    >
                      {nestedDetailBreadcrumb.parentLabel}
                    </Link>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" aria-hidden />
                    <span className="font-medium text-foreground truncate">{nestedDetailBreadcrumb.currentLabel}</span>
                  </>
                ) : (
                  <span className="font-medium text-foreground truncate">
                    {activeNav?.label ?? "Console"}
                  </span>
                )}
              </nav>
            </div>

            {/* Right: Global Search, Theme Toggle, Notifications, Admin Profile Dropdown */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <AdminCommandSearch />
              <ThemeToggle />
              <NotificationsBell />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-9 gap-2 rounded-full pl-1 pr-2 hover:bg-accent"
                    aria-label="Open admin profile menu"
                  >
                    <Avatar className="h-7 w-7 border border-border">
                      <AvatarFallback className="text-[11px] font-semibold bg-muted text-foreground">
                        {getInitials(user?.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden xl:inline text-xs font-medium max-w-[110px] truncate">
                      {user?.name}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-medium text-foreground truncate">{user?.name}</span>
                      <span className="text-xs text-muted-foreground truncate">{user?.email}</span>
                      {user?.role && (
                        <Badge variant="secondary" className="w-fit mt-1 text-[10px]">
                          {ROLE_LABELS[user.role]}
                        </Badge>
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/dashboard")}>
                    <ArrowLeft className="mr-2 h-3.5 w-3.5" aria-hidden />
                    Workspace Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate("/profile")}>
                    <UserIcon className="mr-2 h-3.5 w-3.5" aria-hidden />
                    Account Profile
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setRevokeDialogOpen(true)}>
                    <ShieldOff className="mr-2 h-3.5 w-3.5" aria-hidden />
                    Revoke All Sessions
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={loggingOut}
                    onSelect={() => void handleLogout(false)}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-3.5 w-3.5" aria-hidden />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex h-8 text-xs text-destructive hover:text-destructive"
                disabled={loggingOut}
                onClick={() => void handleLogout(false)}
              >
                <LogOut className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Logout
              </Button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </main>
        </div>

        {/* Mobile Drawer Navigation */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="w-72 p-0 flex flex-col">
            <SheetHeader className="border-b px-4 py-3 text-left">
              <SheetTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
                <span>ResumeBuddy Admin</span>
                {user?.role && (
                  <Badge variant="secondary" className="text-[10px]">
                    {ROLE_LABELS[user.role]}
                  </Badge>
                )}
              </SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto">{renderNavItems(false, () => setMobileMenuOpen(false))}</div>
            <div className="border-t p-3 space-y-2">
              <Button asChild variant="outline" size="sm" className="w-full justify-start">
                <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                  <ArrowLeft className="mr-2 h-3.5 w-3.5" aria-hidden />
                  Back to Workspace
                </Link>
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="w-full justify-start"
                disabled={loggingOut}
                onClick={() => void handleLogout(false)}
              >
                <LogOut className="mr-2 h-3.5 w-3.5" aria-hidden />
                Sign Out
              </Button>
            </div>
          </SheetContent>
        </Sheet>

        {/* Confirm Revoke All Sessions Dialog */}
        <Dialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Revoke All Active Sessions?</DialogTitle>
              <DialogDescription>
                This immediately invalidates your current session tokens across all browsers and devices, requiring a fresh sign-in.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" disabled={loggingOut} onClick={() => setRevokeDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="button" variant="destructive" disabled={loggingOut} onClick={() => void handleLogout(true)}>
                Revoke &amp; Sign Out
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
