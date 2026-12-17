import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router";

import { PageLoader } from "@/components/common/PageLoader";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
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
 * Strictly restricts access to authenticated administrator accounts (`role === "admin"`).
 */
export function AdminRoute({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (status === "loading" && !user) return <PageLoader />;

  if (status === "guest" || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (user.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Administrator Access Required</h1>
        <p className="text-sm text-muted-foreground">
          You need an administrator account to create or manage published blog articles.
        </p>
        <Button asChild variant="outline" className="rounded-xl">
          <Link to="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
