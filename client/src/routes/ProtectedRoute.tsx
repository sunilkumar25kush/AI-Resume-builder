import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router";

import { PageLoader } from "@/components/common/PageLoader";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
import {
  ADMIN_ALLOWED_EMAIL,
  hasAdminPermission,
  isAdminRole,
  isAllowedAdminEmail,
  ROLE_LABELS,
  type AdminPermission,
} from "@/constants/roles";
import { useAuthStore } from "@/stores/auth";

/**
 * Blocks guests from protected pages.
 *
 * While the session is still being verified (`status === "loading"`) we render
 * optimistically when a user was persisted from a previous visit, so the app
 * shell paints immediately instead of waiting on the `/auth/me` round-trip
 * (which can take seconds on a cold backend). If verification fails the store
 * flips to "guest" and this redirects to /login.
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const hasPersistedUser = useAuthStore((state) => state.user !== null);
  const location = useLocation();

  if (!REQUIRE_AUTH) {
    return <>{children}</>;
  }

  if (status === "loading" && !hasPersistedUser) return <PageLoader />;
  if (status === "guest") return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <>{children}</>;
}

/**
 * Keeps authenticated users away from auth pages (login/register/...).
 * Visitors without a persisted session see the form immediately.
 */
export function GuestOnlyRoute({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const hasPersistedUser = useAuthStore((state) => state.user !== null);

  if (!REQUIRE_AUTH) {
    return <Navigate to="/dashboard" replace />;
  }

  if (status === "loading" && hasPersistedUser) return <PageLoader />;
  if (status === "authenticated") return <Navigate to="/" replace />;
  return <>{children}</>;
}

/**
 * Strictly restricts access to authenticated staff accounts with optional permission checking.
 * Note: This UI guard never replaces backend `protectAdmin` / `requirePermission` enforcement.
 */
export function AdminRoute({
  children,
  permission,
}: {
  children: ReactNode;
  permission?: AdminPermission;
}) {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (status === "loading" && !user) return <PageLoader fullScreen />;

  if (status === "guest" || !user) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  if (!isAdminRole(user.role) || !isAllowedAdminEmail(user.email)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Administrator Access Required</h1>
        <p className="text-sm text-muted-foreground">
          {!isAdminRole(user.role)
            ? `Your account (${user.email}) is signed in as a standard user and does not have permission to view the Admin Panel.`
            : `Admin Panel access is restricted exclusively to ${ADMIN_ALLOWED_EMAIL}.`}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/dashboard">Back to Workspace</Link>
          </Button>
          <Button asChild className="rounded-xl">
            <Link to="/admin/login">Sign In as Admin</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (permission && !hasAdminPermission(user.role, permission)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Insufficient Role Permissions</h1>
        <p className="text-sm text-muted-foreground">
          Your current role (<strong>{ROLE_LABELS[user.role]}</strong>) cannot access this section. Contact a Super Admin if you need elevated privileges.
        </p>
        <Button asChild variant="outline" className="rounded-xl">
          <Link to="/admin/dashboard">Back to Admin Overview</Link>
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
