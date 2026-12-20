import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, ChevronDown, Megaphone, Menu, Sparkles, X } from "lucide-react";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";
import { usePublicContentStore } from "@/stores/publicContent";

const RESUME_ITEMS = [
  { label: "AI Resume Builder", to: "/ai-resume-builder", desc: "Upload PDF/DOCX, start from scratch, or build via wizard" },
  { label: "ATS Resume Checker", to: "/ats-resume-checker", desc: "17-check recruiter & ATS screening audit" },
  { label: "AI Resume Optimizer", to: "/ai-resume-optimizer", desc: "Tailor bullets & keywords to any job description" },
  { label: "Resume Templates", to: "/resume-templates", desc: "Explore all 10 ATS-safe & executive designs" },
];

const PORTFOLIO_ITEMS = [
  { label: "Portfolio Builder", to: "/portfolio-builder", desc: "Turn your resume into a live developer site" },
  { label: "Portfolio Templates", to: "/portfolio-templates", desc: "Preview all 8 interactive themes" },
];

const RESOURCE_ITEMS = [
  { label: "Blog", to: "/blog", desc: "Guides on ATS scoring, bullets & developer branding" },
  { label: "FAQ", to: "/faq", desc: "Answers on ATS scoring, exports & privacy" },
  { label: "About", to: "/about", desc: "How ResumeBuddy is built" },
  { label: "Contact", to: "/contact", desc: "Reach support & share feedback" },
];

export function LandingNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<string | null>("resume");
  const status = useAuthStore((state) => state.status);
  const isAuthenticated = status === "authenticated";
  const publicContent = usePublicContentStore((s) => s.content);
  const dismissedIds = usePublicContentStore((s) => s.dismissedAnnouncementIds);
  const fetchPublicContent = usePublicContentStore((s) => s.fetchPublicContent);
  const dismissAnnouncement = usePublicContentStore((s) => s.dismissAnnouncement);

  useEffect(() => {
    void fetchPublicContent();
  }, [fetchPublicContent]);

  const activeAnnouncement = (publicContent?.announcements || []).find(
    (a) => a.enabled && !dismissedIds.includes(a.id),
  );
  const companyName = publicContent?.contact?.companyName || "ResumeBuddy";

  const closeMobile = () => setMobileOpen(false);

  const toggleGroup = (key: string) =>
    setMobileGroup((prev) => (prev === key ? null : key));

  return (
    <>
      <header
        aria-label="Main Navigation"
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-6xl space-y-2"
      >
        {activeAnnouncement && (
          <div
            role="region"
            aria-label="Site Announcement"
            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium backdrop-blur-md shadow-xs ${
              activeAnnouncement.variant === "warning"
                ? "border-amber-500/40 bg-amber-500/15 text-amber-950 dark:text-amber-200"
                : activeAnnouncement.variant === "success"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-950 dark:text-emerald-200"
                  : "border-primary/30 bg-primary/10 text-foreground"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Megaphone className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
              <span className="truncate">{activeAnnouncement.message}</span>
              {activeAnnouncement.ctaLabel && activeAnnouncement.ctaUrl && (
                activeAnnouncement.ctaUrl.startsWith("/") ? (
                  <Link
                    to={activeAnnouncement.ctaUrl}
                    className="shrink-0 font-semibold underline underline-offset-2 text-primary hover:opacity-80"
                  >
                    {activeAnnouncement.ctaLabel}
                  </Link>
                ) : (
                  <a
                    href={activeAnnouncement.ctaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 font-semibold underline underline-offset-2 text-primary hover:opacity-80"
                  >
                    {activeAnnouncement.ctaLabel}
                  </a>
                )
              )}
            </div>
            {activeAnnouncement.dismissible && (
              <button
                type="button"
                aria-label="Dismiss announcement"
                onClick={() => dismissAnnouncement(activeAnnouncement.id)}
                className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-5 py-2 rounded-2xl border border-border/80 bg-background/90 dark:bg-[#181818]/90 backdrop-blur-md shadow-xs transition-colors">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 group select-none py-1 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs group-hover:scale-105 transition-transform">
              <Sparkles className="h-4 w-4" aria-hidden />
            </div>
            <span className="font-semibold text-sm tracking-tight text-foreground">
              {companyName}
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Desktop Navigation">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                >
                  <span>Resume</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-72 p-1.5">
                {RESUME_ITEMS.map((item) => (
                  <DropdownMenuItem key={item.to} asChild className="cursor-pointer rounded-lg p-2.5">
                    <Link to={item.to} className="flex flex-col items-start gap-0.5">
                      <span className="text-xs font-semibold text-foreground">{item.label}</span>
                      <span className="text-[11px] text-muted-foreground">{item.desc}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                >
                  <span>Portfolio</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64 p-1.5">
                {PORTFOLIO_ITEMS.map((item) => (
                  <DropdownMenuItem key={item.to} asChild className="cursor-pointer rounded-lg p-2.5">
                    <Link to={item.to} className="flex flex-col items-start gap-0.5">
                      <span className="text-xs font-semibold text-foreground">{item.label}</span>
                      <span className="text-[11px] text-muted-foreground">{item.desc}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Link
              to="/github-readme-generator"
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap"
            >
              GitHub README Generator
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                >
                  <span>Resources</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64 p-1.5">
                {RESOURCE_ITEMS.map((item) => (
                  <DropdownMenuItem key={item.to} asChild className="cursor-pointer rounded-lg p-2.5">
                    <Link to={item.to} className="flex flex-col items-start gap-0.5">
                      <span className="text-xs font-semibold text-foreground">{item.label}</span>
                      <span className="text-[11px] text-muted-foreground">{item.desc}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Link
              to="/pricing"
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              Pricing
            </Link>
          </nav>

          {/* Actions & Theme */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <ThemeToggle />

            {isAuthenticated ? (
              <Button
                asChild
                size="sm"
                className="h-8 px-3 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-all"
              >
                <Link to="/dashboard" className="flex items-center gap-1.5">
                  <span>Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </Button>
            ) : (
              <>
                {REQUIRE_AUTH && (
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="hidden sm:inline-flex h-8 px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    <Link to="/login">Login</Link>
                  </Button>
                )}

                <Button
                  asChild
                  size="sm"
                  className="h-8 px-3 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-all shadow-2xs"
                >
                  <Link to={REQUIRE_AUTH ? "/login" : "/dashboard"}>
                    <span>Get Started</span>
                  </Link>
                </Button>
              </>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              {mobileOpen ? <X className="h-4 w-4" aria-hidden /> : <Menu className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Panel */}
      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="animate-in fade-in slide-in-from-top-2 duration-200 fixed inset-x-3 top-20 z-40 max-h-[calc(100vh-5.75rem)] overflow-y-auto p-4 rounded-2xl border border-border bg-background/95 dark:bg-[#181818]/95 backdrop-blur-xl shadow-xl flex flex-col gap-3 lg:hidden"
        >
          {/* Resume Accordion */}
          <div className="border-b border-border/60 pb-2">
            <button
              type="button"
              aria-expanded={mobileGroup === "resume"}
              onClick={() => toggleGroup("resume")}
              className="flex w-full items-center justify-between py-2 px-2 text-sm font-semibold text-foreground"
            >
              <span>Resume</span>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform ${
                  mobileGroup === "resume" ? "rotate-180" : ""
                }`}
                aria-hidden
              />
            </button>
            {mobileGroup === "resume" ? (
              <div className="flex flex-col gap-1 pl-2 pt-1">
                {RESUME_ITEMS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={closeMobile}
                    className="rounded-lg px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          {/* Portfolio Accordion */}
          <div className="border-b border-border/60 pb-2">
            <button
              type="button"
              aria-expanded={mobileGroup === "portfolio"}
              onClick={() => toggleGroup("portfolio")}
              className="flex w-full items-center justify-between py-2 px-2 text-sm font-semibold text-foreground"
            >
              <span>Portfolio</span>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform ${
                  mobileGroup === "portfolio" ? "rotate-180" : ""
                }`}
                aria-hidden
              />
            </button>
            {mobileGroup === "portfolio" ? (
              <div className="flex flex-col gap-1 pl-2 pt-1">
                {PORTFOLIO_ITEMS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={closeMobile}
                    className="rounded-lg px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          {/* Direct Links */}
          <Link
            to="/github-readme-generator"
            onClick={closeMobile}
            className="rounded-lg px-2 py-2 text-sm font-semibold text-foreground hover:bg-muted/70"
          >
            GitHub README Generator
          </Link>

          {/* Resources Accordion */}
          <div className="border-y border-border/60 py-2">
            <button
              type="button"
              aria-expanded={mobileGroup === "resources"}
              onClick={() => toggleGroup("resources")}
              className="flex w-full items-center justify-between py-2 px-2 text-sm font-semibold text-foreground"
            >
              <span>Resources</span>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform ${
                  mobileGroup === "resources" ? "rotate-180" : ""
                }`}
                aria-hidden
              />
            </button>
            {mobileGroup === "resources" ? (
              <div className="flex flex-col gap-1 pl-2 pt-1">
                {RESOURCE_ITEMS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={closeMobile}
                    className="rounded-lg px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          <Link
            to="/pricing"
            onClick={closeMobile}
            className="rounded-lg px-2 py-2 text-sm font-semibold text-foreground hover:bg-muted/70"
          >
            Pricing
          </Link>

          <div className="pt-2 border-t border-border flex flex-col gap-2">
            {isAuthenticated ? (
              <Button asChild className="w-full rounded-xl text-xs font-semibold">
                <Link to="/dashboard" onClick={closeMobile}>
                  Go to Dashboard
                </Link>
              </Button>
            ) : (
              <>
                {REQUIRE_AUTH && (
                  <Button asChild variant="outline" className="w-full rounded-xl text-xs font-medium">
                    <Link to="/login" onClick={closeMobile}>
                      Login
                    </Link>
                  </Button>
                )}
                <Button asChild className="w-full rounded-xl text-xs font-semibold">
                  <Link to={REQUIRE_AUTH ? "/login" : "/dashboard"} onClick={closeMobile}>
                    Get Started
                  </Link>
                </Button>
              </>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
