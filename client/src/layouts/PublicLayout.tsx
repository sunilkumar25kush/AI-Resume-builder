import { type ReactNode, Suspense } from "react";
import { Outlet } from "react-router";

import { MaintenanceNoticeBanner } from "@/components/common/MaintenanceNoticeBanner";
import { LandingNav } from "@/components/landing/LandingNav";
import { lazyWithRetry } from "@/utils/lazyWithRetry";

const LandingFooter = lazyWithRetry(() =>
  import("@/components/landing/LandingBelowFold").then((m) => ({ default: m.LandingFooter })),
);

/**
 * Shared marketing layout for all public SEO routes.
 * Reuses LandingNav and LandingFooter cleanly without duplicating headers or footers.
 */
export function PublicLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background dark:bg-[#131209] text-foreground antialiased selection:bg-primary/20 selection:text-primary transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 z-50 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs shadow-md"
      >
        Skip to main content
      </a>

      <LandingNav />
      <MaintenanceNoticeBanner />

      <main id="main-content" className="flex-1 pt-24 pb-16">
        {children ?? <Outlet />}
      </main>

      <Suspense fallback={null}>
        <LandingFooter />
      </Suspense>
    </div>
  );
}
