import { Link } from "react-router";
import { ArrowRight, Brain, FileSearch, FileText, GitPullRequest, Globe } from "lucide-react";

const PILLARS = [
  {
    icon: FileText,
    title: "Resume Creation",
    desc: "Upload PDF/DOCX, start from scratch, or use the guided wizard with 10 print-accurate templates.",
    to: "/ai-resume-builder",
    cta: "Explore Resume Builder",
  },
  {
    icon: FileSearch,
    title: "ATS Analysis",
    desc: "Deterministic 17-check audit across Impact, Brevity, Style, and Parsing Compatibility.",
    to: "/ats-resume-checker",
    cta: "Run ATS Check",
  },
  {
    icon: Brain,
    title: "AI Optimization",
    desc: "Compare before/after bullet suggestions against target job descriptions without invented facts.",
    to: "/ai-resume-optimizer",
    cta: "Try AI Optimizer",
  },
  {
    icon: Globe,
    title: "Portfolio Generation",
    desc: "Turn parsed resume achievements into live developer sites across interactive themes.",
    to: "/portfolio-builder",
    cta: "Build Portfolio",
  },
  {
    icon: GitPullRequest,
    title: "GitHub README Studio",
    desc: "Design GitHub profile READMEs from 17 templates, validate Markdown, and publish via API.",
    to: "/github-readme-generator",
    cta: "Create README",
  },
];

export function LandingTrustedFeatures() {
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
          Every tool engineered to take you from draft to interview
        </h2>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground text-pretty">
          One structured career profile powers your ATS resume, skill gap analysis, live portfolio site, and GitHub profile README.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {PILLARS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card dark:bg-[#181818] p-5 transition-colors hover:border-primary/50 shadow-2xs"
            >
              <div className="space-y-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-105 transition-transform">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
