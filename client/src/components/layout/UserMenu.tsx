import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { CreditCard, LogOut, Settings as SettingsIcon, User as UserIcon } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
import { resolveAvatarUrl } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthStore } from "@/stores/auth";
import { useBillingStore } from "@/stores/billing";

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** Avatar dropdown with account links + logout. */
export function UserMenu() {
  const { user, status, logout } = useAuthStore();
  const billingStatus = useBillingStore((state) => state.status);
  const fetchBillingStatus = useBillingStore((state) => state.fetchStatus);
  const navigate = useNavigate();

  useEffect(() => {
    void fetchBillingStatus();
  }, [fetchBillingStatus]);

  if (status === "loading" && !user) {
    return (
      <div className="flex size-8 items-center justify-center shrink-0">
        <div className="size-8 rounded-full bg-muted/60 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    if (!REQUIRE_AUTH) {
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8 rounded-full p-0 shrink-0" aria-label="Explorer menu">
              <Avatar className="size-8 shrink-0 bg-muted">
                <AvatarFallback>G</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col gap-1">
                <span className="truncate font-medium">Guest Explorer</span>
                <span className="truncate text-xs font-normal text-muted-foreground">Open workspace access</span>
                <Badge variant="secondary" className="w-fit text-[10px]">
                  {billingStatus?.planName ?? "Free Plan (Open Access)"}
                </Badge>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("/plans")}>
              <CreditCard className="mr-2 h-4 w-4" aria-hidden />
              Plans &amp; Credits
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/profile")}>
              <UserIcon className="mr-2 h-4 w-4" aria-hidden />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/settings")}>
              <SettingsIcon className="mr-2 h-4 w-4" aria-hidden />
              Settings
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    return (
      <Button asChild size="sm" className="h-8 shrink-0">
        <Link to="/login">Sign in</Link>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8 rounded-full p-0 shrink-0" aria-label="Account menu">
          <Avatar className="size-8 shrink-0 bg-muted">
            {user.avatar ? (
              <img
                src={resolveAvatarUrl(user.avatar, 32)}
                alt={user.name}
                width={32}
                height={32}
                loading="eager"
                decoding="async"
                className="size-full object-cover rounded-full"
              />
            ) : (
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            )}
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col gap-1">
            <span className="truncate font-medium">{user.name}</span>
            <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
            <Badge variant="secondary" className="w-fit text-[10px]">
              {billingStatus?.planName ?? "Free Plan (Open Access)"}
            </Badge>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate("/plans")}>
          <CreditCard className="mr-2 h-4 w-4" aria-hidden />
          Plans &amp; Credits
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/profile")}>
          <UserIcon className="mr-2 h-4 w-4" aria-hidden />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/settings")}>
          <SettingsIcon className="mr-2 h-4 w-4" aria-hidden />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => {
            void logout();
            navigate("/login");
          }}
        >
          <LogOut className="mr-2 h-4 w-4" aria-hidden />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
