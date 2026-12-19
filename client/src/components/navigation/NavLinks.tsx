import { Sparkles, type LucideIcon } from "lucide-react";
import { Link, NavLink } from "react-router";

import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { isAdminRole } from "@/constants/roles";
import { cn } from "@/lib/utils";
import { NAV_GROUPS } from "@/constants/nav";
import { useAuthStore } from "@/stores/auth";

interface NavLinksProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

interface BottomNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/** Shared nav renderer used by the desktop/tablet sidebar and the mobile drawer. */
export function NavLinks({ collapsed = false, onNavigate }: NavLinksProps) {
  const role = useAuthStore((state) => state.user?.role);

  return (
    <div className="flex flex-col gap-5">
      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((item) => !item.adminOnly || isAdminRole(role));
        if (items.length === 0) return null;
        return (
          <div key={group.id} className="flex flex-col gap-1">
            <p
              className={cn(
                "px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground",
                collapsed && "hidden",
              )}
            >
              {group.label}
            </p>
            {items.map((item) =>
              item.soon || !item.href ? (
                <Tooltip key={item.label}>
                  <TooltipTrigger asChild>
                    <span
                      className={cn(
                        "flex h-9 cursor-not-allowed items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground/60",
                        collapsed && "justify-center px-0",
                      )}
                      aria-disabled="true"
                    >
                      <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                      <span className={cn("flex-1 truncate", collapsed && "hidden")}>{item.label}</span>
                      <Badge variant="secondary" className={cn("px-1.5 text-[10px]", collapsed && "hidden")}>
                        Soon
                      </Badge>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="right">{item.label} — coming soon</TooltipContent>
                </Tooltip>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.href}
                  end={item.href === "/" || item.href === "/dashboard"}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                      isActive && "bg-primary/10 font-medium text-primary hover:bg-primary/10 hover:text-primary",
                      collapsed && "justify-center px-0",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon
                        className={cn("h-[18px] w-[18px] shrink-0", isActive && "text-primary")}
                        aria-hidden
                      />
                      <span className={cn("flex-1 truncate", collapsed && "hidden")}>{item.label}</span>
                    </>
                  )}
                </NavLink>
              ),
            )}
          </div>
        );
      })}
    </div>
  );
}

const findNavByHref = (href: string) =>
  NAV_GROUPS.flatMap((g) => g.items).find((item) => item.href === href)!;

/** Bottom navigation (mobile < md only) — keep to essential destinations. */
const BOTTOM_NAV: BottomNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: findNavByHref("/dashboard").icon },
  { label: "Resumes", href: "/resumes", icon: findNavByHref("/resumes").icon },
  { label: "Intelligence", href: "/intelligence", icon: findNavByHref("/intelligence").icon },
  { label: "Settings", href: "/settings", icon: findNavByHref("/settings").icon },
];

export function BottomNav() {
  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 h-14 border-t bg-background/95 backdrop-blur md:hidden"
      style={{ contain: "layout size style" }}
    >
      <div className="grid h-full grid-cols-4 pb-[env(safe-area-inset-bottom,0px)]">
        {BOTTOM_NAV.map((item) => (
          <NavLink
            key={item.label}
            to={item.href}
            end={item.href === "/dashboard"}
            className={({ isActive }) =>
              cn(
                "flex h-full flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium leading-none text-muted-foreground transition-colors hover:text-foreground select-none",
                isActive && "text-primary font-semibold",
              )
            }
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden />
            <span className="truncate max-w-full leading-none">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

/** Brand lockup used in sidebar + drawer. */
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/dashboard" className={cn("flex items-center gap-2 px-3", compact && "justify-center px-0")}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Sparkles className="h-5 w-5" aria-hidden />
      </span>
      {!compact ? (
        <span className="truncate text-base font-semibold tracking-tight">AI Resume Builder</span>
      ) : null}
    </Link>
  );
}
