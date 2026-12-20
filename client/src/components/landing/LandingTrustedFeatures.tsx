import { Link } from "react-router";
import { ArrowRight, Brain, FileSearch, FileText, GitPullRequest, Globe, Sparkles } from "lucide-react";

import { usePublicContentStore } from "@/stores/publicContent";

const DEFAULT_PILLARS = [
  {
    id: "feat-resume",
    title: "Resume Creation",
    description: "Upload PDF/DOCX, start from scratch, or use the guided wizard with 10 print-accurate templates.",
    to: "/ai-resume-builder",
    cta: "Explore Resume Builder",
  },
  {
    id: "feat-ats",
    title: "ATS Analysis",
    description: "Deterministic 17-check audit across Impact, Brevity, Style, and Parsing Compatibility.",
    to: "/ats-resume-checker",
    cta: "Run ATS Check",
  },
  {
    id: "feat-ai",
    title: "AI Optimization",
    description: "Compare before/after bullet suggestions against target job descriptions without invented facts.",
    to: "/ai-resume-optimizer",
    cta: "Try AI Optimizer",
  },
  {
    id: "feat-portfolio",
    title: "Portfolio Generation",
    description: "Turn parsed resume achievements into live developer sites across interactive themes.",
    to: "/portfolio-builder",
    cta: "Build Portfolio",
  },
  {
    id: "feat-readme",
    title: "GitHub README Studio",
    description: "Design GitHub profile READMEs from 17 templates, validate Markdown, and publish via API.",
    to: "/github-readme-generator",
    cta: "Create README",
  },
];

function iconForFeature(to: string, title: string) {
  const s = `${to} ${title}`.toLowerCase();
  if (s.includes("ats")) return FileSearch;
  if (s.includes("optim") || s.includes("ai")) return Brain;
  if (s.includes("portfolio")) return Globe;
  if (s.includes("github") || s.includes("readme")) return GitPullRequest;
  if (s.includes("resume")) return FileText;
  return Sparkles;
}

export function LandingTrustedFeatures() {
  const hp = usePublicContentStore((s) => s.content?.homepage);
  const heading = hp?.featuresHeading || "Every tool engineered to take you from draft to interview";
  const subheading =
    hp?.featuresSubheading ||
    "One structured career profile powers your ATS resume, skill gap analysis, live portfolio site, and GitHub profile README.";
  const pillars = hp?.features && hp.features.length > 0 ? hp.features : DEFAULT_PILLARS;
  const stats = hp?.stats || [];

  return (
    <section
      id="features"
      className="py-16 sm:py-22 px-4 sm:px-6 max-w-7xl mx-auto scroll-mt-20"
      aria-labelledby="trusted-features-heading"
    >
      <div className="max-w-2xl mx-auto text-center mb-12">
        <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-2">
          Complete Career Stack
        </span>
        <h2
          id="trusted-features-heading"
          className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-foreground text-balance"
        >
          {heading}
        </h2>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground text-pretty">
          {subheading}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {pillars.map((item) => {
          const Icon = iconForFeature(item.to, item.title);
          return (
            <Link
              key={item.id || item.to}
              to={item.to}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card dark:bg-[#181818] p-5 transition-colors hover:border-primary/50 shadow-2xs"
            >
              <div className="space-y-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-105 transition-transform">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>

      {stats.length > 0 && (
        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((st) => (
            <div
              key={st.id}
              className="rounded-2xl border border-border/75 bg-muted/25 dark:bg-[#181818]/70 px-5 py-4 space-y-1"
            >
              <p className="text-xl font-bold tracking-tight text-foreground">{st.value}</p>
              <p className="text-xs font-semibold text-foreground">{st.label}</p>
              {st.caption && <p className="text-[11px] text-muted-foreground">{st.caption}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
