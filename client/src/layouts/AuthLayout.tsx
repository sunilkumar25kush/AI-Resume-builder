import { Outlet } from "react-router";

import { BrandMark } from "@/components/common/BrandLogo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { PageSeo } from "@/components/seo/PageSeo";
import { APP_NAME } from "@/constants";

/** Centered, card-based shell for authentication pages. */
export function AuthLayout() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10">
      <PageSeo
        title="Sign In | ResumeBuddy"
        description="Sign in or create a ResumeBuddy account."
        noindex
      />
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="mb-8 flex items-center gap-2.5">
        <BrandMark className="h-10 w-10 shadow-sm" />
        <span className="text-xl font-semibold tracking-tight">{APP_NAME}</span>
      </div>
      <main className="w-full max-w-md">
        <Outlet />
      </main>
    </div>
  );
}
