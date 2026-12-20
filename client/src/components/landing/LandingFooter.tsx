import { Link } from "react-router";
import { ArrowUp, ExternalLink, Sparkles } from "lucide-react";

import { usePublicContentStore } from "@/stores/publicContent";

export function LandingFooter() {
  const contact = usePublicContentStore((s) => s.content?.contact);
  const companyName = contact?.companyName || "ResumeBuddy";
  const tagline =
    contact?.tagline ||
    "Deterministic ATS resume optimization, developer portfolio generator, and GitHub profile README studio built for engineers and technical talent.";
  const socialLinks = contact?.socialLinks || [];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card/40 dark:bg-[#131209] text-foreground transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-6 md:gap-10">
          {/* Brand info */}
          <div className="sm:col-span-2 flex flex-col gap-4">
            <Link to="/" className="flex items-center gap-2 select-none group w-fit">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs group-hover:scale-105 transition-transform">
                <Sparkles className="h-4 w-4" aria-hidden />
              </div>
              <span className="font-semibold text-base tracking-tight text-foreground">
                {companyName}
              </span>
            </Link>

            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm text-pretty">
              {tagline}
            </p>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {socialLinks.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <span>{s.label || s.platform}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden />
                  </a>
                ))}
              </div>
            )}

            <span className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 font-medium pt-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden />
              Systems fully operational
            </span>
          </div>

          {/* Resume Tools */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Resume Tools
            </h2>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <Link to="/ai-resume-builder" className="text-muted-foreground hover:text-foreground transition-colors">
                  AI Resume Builder
                </Link>
              </li>
              <li>
                <Link to="/ats-resume-checker" className="text-muted-foreground hover:text-foreground transition-colors">
                  ATS Resume Checker
                </Link>
              </li>
              <li>
                <Link to="/ai-resume-optimizer" className="text-muted-foreground hover:text-foreground transition-colors">
                  AI Resume Optimizer
                </Link>
              </li>
              <li>
                <Link to="/resume-templates" className="text-muted-foreground hover:text-foreground transition-colors">
                  Resume Templates
                </Link>
              </li>
            </ul>
          </div>

          {/* Portfolio & GitHub Tools */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Portfolio &amp; GitHub
            </h2>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <Link to="/portfolio-builder" className="text-muted-foreground hover:text-foreground transition-colors">
                  Portfolio Builder
                </Link>
              </li>
              <li>
                <Link to="/portfolio-templates" className="text-muted-foreground hover:text-foreground transition-colors">
                  Portfolio Templates
                </Link>
              </li>
              <li>
                <Link to="/github-readme-generator" className="text-muted-foreground hover:text-foreground transition-colors">
                  GitHub README Generator
                </Link>
              </li>
            </ul>
          </div>

          {/* Product & Resources */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Resources
            </h2>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <Link to="/pricing" className="text-muted-foreground hover:text-foreground transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/blog" className="text-muted-foreground hover:text-foreground transition-colors">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="/faq" className="text-muted-foreground hover:text-foreground transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-muted-foreground hover:text-foreground transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-muted-foreground hover:text-foreground transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Crawl */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Legal &amp; Sitemap
            </h2>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <Link to="/privacy-policy" className="text-muted-foreground hover:text-foreground transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="text-muted-foreground hover:text-foreground transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <a href="/sitemap.xml" className="text-muted-foreground hover:text-foreground transition-colors">
                  XML Sitemap
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {currentYear} {companyName}. All rights reserved.</p>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-background dark:bg-[#181818] hover:text-foreground hover:border-foreground/30 transition-colors cursor-pointer"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </div>
    </footer>
  );
}
