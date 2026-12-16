import { Link } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Gauge,
  GitPullRequest,
  Globe,
  PenLine,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function LandingFeatureSpotlights() {
  return (
    <div className="divide-y divide-border/60">
      {/* 4. AI Resume Builder Section */}
      <section className="py-18 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 space-y-5">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block">
              AI Resume Builder
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground text-balance">
              Live A4 resume editor with instant PDF and DOCX export
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed text-pretty">
              Upload your existing PDF or Word document, edit sections side by side with pixel-accurate A4 preview, customize fonts and spacing, and track revisions with full version history.
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden />
                <span>Unified upload, scratch builder, and 8-step AI wizard</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden />
                <span>Single-column ATS export mode alongside 10 visual layouts</span>
              </li>
            </ul>
            <Button asChild className="rounded-xl">
              <Link to="/ai-resume-builder" className="inline-flex items-center gap-2">
                <span>Explore AI Resume Builder</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>

          <div className="lg:col-span-7 rounded-3xl border border-border/80 bg-card dark:bg-[#181818] p-4 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-border/70 pb-3 text-xs">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <PenLine className="h-4 w-4 text-primary" aria-hidden />
                <span>Resume Editor · Classic ATS Executive</span>
              </div>
              <Badge variant="outline" className="text-[11px] font-mono">
                Version v3 Saved
              </Badge>
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-2xl border border-border/70 bg-muted/30 p-4 space-y-3">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-primary" aria-hidden />
                  Structured Sections
                </p>
                <div className="space-y-2 text-[11px] text-muted-foreground">
                  <div className="rounded-lg bg-background p-2.5 border border-border/60">
                    <span className="font-semibold text-foreground block">Work Experience</span>
                    <span>Architected distributed caching layer cutting p95 latency by 38%.</span>
                  </div>
                  <div className="rounded-lg bg-background p-2.5 border border-border/60">
                    <span className="font-semibold text-foreground block">Skills &amp; Stack</span>
                    <span>TypeScript, React, Node.js, PostgreSQL, Docker</span>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-border/70 bg-white text-neutral-900 p-4 space-y-2 shadow-2xs">
                <p className="text-center font-serif font-bold tracking-wide text-sm border-b border-neutral-300 pb-1.5">
                  ALEX MERCER
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-600">
                  Summary
                </p>
                <p className="text-[10.5px] leading-relaxed text-neutral-700">
                  Senior Full Stack Engineer specializing in resilient web platforms, TypeScript tooling, and automated observability.
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-600 pt-1">
                  Experience
                </p>
                <p className="text-[10.5px] font-medium text-neutral-900">
                  Staff Platform Engineer · 2022–Present
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. ATS Checker Section */}
      <section className="py-18 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 order-2 lg:order-1 rounded-3xl border border-[#D6D9EA] bg-[#ECF1F8] p-4 sm:p-6 text-[#1B1C1F] shadow-sm">
            <div className="rounded-2xl border border-[#DBE3EF] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-[#9A6700] tabular-nums">72</span>
                  <span className="text-xs text-[#565D7A]">now →</span>
                  <span className="text-3xl font-extrabold text-[#1B1C1F] tabular-nums">95+</span>
                  <span className="text-xs text-[#82858E]">/ 100</span>
                  <span className="text-xs font-bold text-[#177245]">Potential</span>
                </div>
                <span className="rounded-full border border-[#CBEBDA] bg-[#E9F6EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#177245]">
                  Solid · Room to Improve
                </span>
              </div>

              <div className="relative h-3 w-full rounded-full bg-[#E8EEF7]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: "95%",
                    backgroundImage:
                      "linear-gradient(90deg, #D9535F 0%, #E7746B 18%, #EC9750 40%, #E3C152 62%, #A6C853 82%, #479B46 100%)",
                  }}
                />
                <div
                  className="absolute top-1/2 h-5 w-[4px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-1 ring-black/20"
                  style={{ left: "72%" }}
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <span className="rounded-full border border-[#CBEBDA] bg-[#E9F6EF] px-3 py-1 text-[11px] font-medium text-[#177245]">
                  ✓ Buzzwords 10/10
                </span>
                <span className="rounded-full border border-[#CBEBDA] bg-[#E9F6EF] px-3 py-1 text-[11px] font-medium text-[#177245]">
                  ✓ Repetition 10/10
                </span>
                <span className="rounded-full border border-[#F3DFB1] bg-[#FDF5E6] px-3 py-1 text-[11px] font-medium text-[#9A6700]">
                  6/10 Quantify impact (+8 pts)
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-5">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block">
              ATS Resume Checker
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground text-balance">
              17-check recruiter &amp; ATS compatibility analysis without guesswork
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed text-pretty">
              Check any resume in seconds—with or without a job description. See exactly where your score stands across Impact, Brevity, Style, and Parsing, highlight weak lines, and rewrite bullets on the spot.
            </p>
            <Button asChild className="rounded-xl">
              <Link to="/ats-resume-checker" className="inline-flex items-center gap-2">
                <span>Check ATS Compatibility</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 6. Portfolio Generator Section */}
      <section id="portfolio-generator" className="py-18 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 space-y-5">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block">
              AI Portfolio Builder
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground text-balance">
              Go from PDF resume to live developer portfolio website
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed text-pretty">
              Automatically extract projects, tech skills, and experience into interactive portfolio themes. Publish on your custom /p/slug URL with Open Graph + Schema.org SEO or export React source code.
            </p>
            <Button asChild className="rounded-xl">
              <Link to="/portfolio-builder" className="inline-flex items-center gap-2">
                <span>Explore Portfolio Builder</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-border/80 bg-card dark:bg-[#181818] p-5 space-y-2">
              <Gauge className="h-5 w-5 text-primary" aria-hidden />
              <h3 className="text-sm font-semibold">1. Parse Career Data</h3>
              <p className="text-xs text-muted-foreground">Pulls bio, projects, links, and stack straight from your resume.</p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card dark:bg-[#181818] p-5 space-y-2">
              <Sparkles className="h-5 w-5 text-primary" aria-hidden />
              <h3 className="text-sm font-semibold">2. Customize Theme</h3>
              <p className="text-xs text-muted-foreground">Switch themes, colors, dark mode, and SEO metadata live.</p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card dark:bg-[#181818] p-5 space-y-2">
              <Globe className="h-5 w-5 text-primary" aria-hidden />
              <h3 className="text-sm font-semibold">3. Publish or Export</h3>
              <p className="text-xs text-muted-foreground">Host at /p/yourname or download a standalone React bundle.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 9. GitHub README Generator Section */}
      <section className="py-18 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="rounded-3xl border border-border/80 bg-card/70 dark:bg-[#181818] p-6 sm:p-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-primary font-semibold">
              <GitPullRequest className="h-4 w-4" aria-hidden />
              GitHub Profile README Generator
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground text-balance">
              17 developer README templates with link validation and direct GitHub publishing
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed text-pretty">
              Reorder profile sections, customize tech badges and stat widgets with live Markdown preview, download a complete ZIP asset package, or push directly to your GitHub profile repository.
            </p>
            <Button asChild variant="outline" className="rounded-xl">
              <Link to="/github-readme-generator" className="inline-flex items-center gap-2">
                <span>Explore GitHub README Generator</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-border bg-neutral-950 p-4 font-mono text-xs text-neutral-200 space-y-2">
            <div className="text-[11px] text-neutral-400 border-b border-neutral-800 pb-2">
              username / README.md · Validated
            </div>
            <p className="text-emerald-400"># Hi, I&apos;m Alex Mercer</p>
            <p className="text-neutral-300">Building TypeScript platforms &amp; developer tools.</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="rounded bg-neutral-800 px-2 py-0.5 text-[10px]">TypeScript</span>
              <span className="rounded bg-neutral-800 px-2 py-0.5 text-[10px]">React</span>
              <span className="rounded bg-neutral-800 px-2 py-0.5 text-[10px]">Node.js</span>
              <span className="rounded bg-neutral-800 px-2 py-0.5 text-[10px]">Docker</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
