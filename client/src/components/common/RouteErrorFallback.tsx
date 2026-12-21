import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { attemptChunkReloadOnce, isChunkLoadError } from "@/utils/lazyWithRetry";

export function RouteErrorFallback() {
  const error = useRouteError();
  const chunkError = isChunkLoadError(error);

  useEffect(() => {
    if (chunkError) {
      attemptChunkReloadOnce();
    }
  }, [chunkError]);

  let title = "Something went wrong";
  let description = "An unexpected error occurred while loading this page.";

  if (chunkError) {
    title = "A newer version is available";
    description =
      "Your browser tried to load an outdated page bundle from an earlier deployment. Reload to fetch the latest version.";
  } else if (isRouteErrorResponse(error)) {
    title = `${error.status} — ${error.statusText || "Request Error"}`;
    if (typeof error.data === "string" && error.data.trim()) {
      description = error.data;
    }
  } else if (error instanceof Error && import.meta.env.DEV && error.message) {
    description = error.message;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm text-center space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-6 w-6" aria-hidden />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Button type="button" onClick={() => window.location.reload()} className="gap-2">
            <RefreshCw className="h-4 w-4" aria-hidden />
            Reload Page
          </Button>
          <Button type="button" variant="outline" asChild className="gap-2">
            <Link to="/">
              <Home className="h-4 w-4" aria-hidden />
              Go Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
