import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Code2,
  Cpu,
  FileText,
  FolderGit2,
  Globe,
  GraduationCap,
  Layers,
  MonitorSmartphone,
  Palette,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
} from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { PortfolioLiveStagePreview } from "@/components/portfolios/common/PortfolioLiveStagePreview";
import { SHOWCASE_TEMPLATES } from "@/components/portfolios/common/PortfolioTemplateShowcaseCard";
import { APPROVED_FONTS, COMMON_COLOR_PRESETS } from "@/components/portfolios/customization/templateCustomizationConfig";
import { FaqAccordion } from "@/components/seo/FaqAccordion";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
import {
  PORTFOLIO_BUILDER_FAQS,
  PORTFOLIO_EXTRACTION_SECTIONS,
  PORTFOLIO_TEMPLATES_SEO,
} from "@/data/portfolioTemplatesSeo";
import { useAuthStore } from "@/stores/auth";
import type { PortfolioTemplateId } from "@/types/portfolio";

const SECTION_ICONS = {
  skills: Cpu,
  experience: Briefcase,
  projects: FolderGit2,
  education: GraduationCap,
  certifications: Award,
} as const;

export default function PortfolioBuilderPublicPage() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
  const [selectedTemplateId, setSelectedTemplateId] = useState<PortfolioTemplateId>("spotlight");

  const startPortfolioHref = isAuthenticated || !REQUIRE_AUTH ? "/portfolios" : "/login";
  const selectedShowcase =
    SHOWCASE_TEMPLATES.find((item) => item.id === selectedTemplateId) || SHOWCASE_TEMPLATES[1];
  const selectedSeo = PORTFOLIO_TEMPLATES_SEO[selectedTemplateId] || PORTFOLIO_TEMPLATES_SEO.spotlight;

  return (
    <>
      <PageSeo
        title="AI Developer Portfolio Builder — Resume to Live Website | ResumeBuddy"
        description="Turn your existing resume or PDF into a responsive developer portfolio across 8 customizable themes. Customize sections, switch Light/Dark modes, publish to /p/your-slug, or export React and static HTML ZIP code."
        path="/portfolio-builder"
        image="/blog/resume-vs-portfolio.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Portfolio Builder", path: "/portfolio-builder" },
        ]}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "ResumeBuddy Developer Portfolio Builder",
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            description:
              "Convert existing resumes into customizable developer portfolio websites with hosted /p/slug publishing and React or static HTML code export.",
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: PORTFOLIO_BUILDER_FAQS.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
              },
            })),
          },
        ]}
      />

      {/* 1. Hero Section */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-14">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            <Globe className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Resume-to-Portfolio Generator
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance">
            Turn your existing resume into a live developer portfolio website
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed text-pretty">
            Import a saved resume or upload your PDF/DOCX, switch dynamically between {SHOWCASE_TEMPLATES.length} live themes, customize every section, preview Desktop and Mobile viewports, publish to a custom URL, or download clean React and static HTML code.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="w-full sm:w-auto rounded-xl px-6 font-semibold">
              <Link to={startPortfolioHref} className="inline-flex items-center justify-center gap-2">
                <span>Create Your Portfolio</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto rounded-xl px-6">
              <Link to="/portfolio-templates">Browse All {SHOWCASE_TEMPLATES.length} Templates</Link>
            </Button>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            Works seamlessly with saved resumes in your account, PDF/DOCX uploads, or blank drafts.
          </p>
        </div>
      </section>

      {/* 2 & 3. Generate From Existing Resume + Extraction Pipeline */}
      <section className="border-t border-border/70 bg-muted/20 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block">
                Zero Manual Re-Entry
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                Generate from a saved resume or uploaded file in one step
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                Inside the portfolio generator dialog, choose one of three supported creation paths. Whether starting from a resume already stored in ResumeBuddy or dropping a new document, your structured draft opens ready for real-time editing.
              </p>
              <div className="space-y-3 pt-1">
                <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-card p-3.5">
                  <FileText className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Use Existing Saved Resume</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Pick any resume created in your workspace and compile it directly into your chosen portfolio template.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-card p-3.5">
                  <UploadCloud className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Upload PDF or DOCX Resume</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Gemini AI extracts structured career data from your document into profile fields, tech stacks, projects, and work history.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-card p-3.5">
                  <Sparkles className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Start From Blank Draft</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Create an empty template-backed draft and fill out sections manually inside the split editor.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Resume Extraction Blueprint Card */}
            <div className="lg:col-span-7 rounded-3xl border border-border/80 bg-card p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-4">
                <div>
                  <h3 className="text-base font-semibold text-foreground">How Resume Extraction Maps to Your Site</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Every extracted field remains editable and switchable across all templates.
                  </p>
                </div>
                <Badge variant="outline" className="font-mono text-[11px]">
                  Structured Schema
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5 space-y-1">
                  <span className="font-semibold text-foreground block">1. Header, Bio &amp; Contact</span>
                  <span className="text-muted-foreground">
                    Maps <code className="text-foreground">fullName</code>, headline, bio summary, location, email, GitHub, and LinkedIn URLs.
                  </span>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5 space-y-1">
                  <span className="font-semibold text-foreground block">2. Categorized Skills</span>
                  <span className="text-muted-foreground">
                    Groups languages and tools into Frontend, Backend, Database, and DevOps competency items.
                  </span>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5 space-y-1">
                  <span className="font-semibold text-foreground block">3. Projects &amp; Links</span>
                  <span className="text-muted-foreground">
                    Extracts project summaries, stack tags, repository URLs, and live demo endpoints into interactive cards.
                  </span>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5 space-y-1">
                  <span className="font-semibold text-foreground block">4. Timeline &amp; Credentials</span>
                  <span className="text-muted-foreground">
                    Preserves work history highlights, university degrees, and verified certifications cleanly.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 & 12. Existing Templates Gallery + Live Responsive Desktop/Mobile Preview */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-1.5">
                {SHOWCASE_TEMPLATES.length} Registered Themes · Responsive Preview
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                Preview all {SHOWCASE_TEMPLATES.length} portfolio templates on Desktop &amp; Mobile
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground max-w-2xl">
                Switch any theme below, toggle Light/Dark modes or accent colors, and inspect responsive layout behavior before launching your draft.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="rounded-xl w-fit shrink-0">
              <Link to={`/portfolio-templates/${selectedShowcase.id}`} className="inline-flex items-center gap-1.5">
                <span>Inspect {selectedShowcase.name} Specs</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Button>
          </div>

          {/* Template Pill Selector */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose portfolio template to preview">
            {SHOWCASE_TEMPLATES.map((tpl) => {
              const active = tpl.id === selectedTemplateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                      : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: tpl.primaryColor }}
                  />
                  <span>{tpl.name}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Theme Summary + Live Renderer Stage */}
          <div className="rounded-2xl border border-border/70 bg-muted/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-foreground">{selectedSeo.name}:</span>{" "}
              <span className="text-muted-foreground">{selectedSeo.tagline}</span>
            </div>
            <Badge variant="outline" className="w-fit capitalize shrink-0">
              {selectedShowcase.category} · {selectedShowcase.tier}
            </Badge>
          </div>

          <PortfolioLiveStagePreview
            templateId={selectedTemplateId}
            templateName={selectedShowcase.name}
            initialTheme={selectedSeo.defaultTheme}
            initialColor={selectedSeo.defaultColor}
          />
        </div>
      </section>

      {/* 5–9. Supported Portfolio Sections (Skills, Experience, Projects, Education, Certifications & Achievements) */}
      <section className="border-t border-border/70 bg-muted/20 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-1.5">
              Complete Portfolio Structure
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Every career section structured, editable, and toggleable
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              Populate or reorder Skills, Work Experience, Projects, Education, and Certifications &amp; Achievements inside the portfolio editor without losing formatting across templates.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {PORTFOLIO_EXTRACTION_SECTIONS.map((sec) => {
              const Icon = SECTION_ICONS[sec.key];
              return (
                <article
                  key={sec.key}
                  className="rounded-2xl border border-border/80 bg-card p-6 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <Badge variant="secondary" className="text-[11px] capitalize">
                      Toggleable Section
                    </Badge>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{sec.title}</h3>
                  <p className="text-xs font-medium text-primary/90">{sec.sourceField}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{sec.description}</p>
                </article>
              );
            })}

            <article className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Layers className="h-5 w-5" aria-hidden />
                </div>
                <Badge variant="secondary" className="text-[11px]">Section Manager</Badge>
              </div>
              <h3 className="text-base font-semibold text-foreground">Custom Ordering &amp; Visibility</h3>
              <p className="text-xs font-medium text-primary/90">Drag-free up/down order + visibility eye toggle</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Move Projects ahead of Experience for product engineering roles, or hide optional sections cleanly from your live public page with one click.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* 10 & 11. Dynamic Customization + Administration & Editing */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Dynamic Portfolio Customization */}
            <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Palette className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Dynamic Design Customization</h2>
                  <p className="text-xs text-muted-foreground">Validated per template capability matrix</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Adapt typography, accent palettes, theme brightness, and template-specific controls dynamically while preserving layout integrity across all devices.
              </p>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <span>
                    <strong className="text-foreground">Theme &amp; Accent Colors:</strong> Light, Dark, or System detection paired with {COMMON_COLOR_PRESETS.length} color presets or any custom hex value.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <span>
                    <strong className="text-foreground">{APPROVED_FONTS.length} Approved Fonts:</strong> Inter, Roboto, Merriweather, Playfair, JetBrains, Geist, and Fira filtered per theme.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <span>
                    <strong className="text-foreground">Template Controls:</strong> Configure portrait halo glow, expertise trees, marquee ticker text, brutalist borders, and card grid density where supported.
                  </span>
                </li>
              </ul>
            </div>

            {/* Portfolio Administration & Editing */}
            <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <SlidersHorizontal className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Portfolio Administration &amp; Live Editor</h2>
                  <p className="text-xs text-muted-foreground">Content, Design &amp; Sections workspace</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Manage multiple drafts from your portfolio dashboard, edit structured sub-tabs side by side with a responsive preview canvas, and track save state automatically.
              </p>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <span>
                    <strong className="text-foreground">Tabbed Section Editors:</strong> Dedicated editors for Profile, Skills, Experience, Projects, Education, Certifications, and Social Links.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <span>
                    <strong className="text-foreground">Multi-Viewport Preview Bar:</strong> Switch the editor pane between Desktop, Tablet, and Mobile widths cleanly.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <span>
                    <strong className="text-foreground">Auto-Save &amp; Draft Control:</strong> Debounced auto-save plus one-click full-screen preview and publication management.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 13. Export & Publishing Capabilities */}
      <section className="border-t border-border/70 bg-muted/20 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-1.5">
              Own Your Output
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Publish to a custom URL or export production source code
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <Globe className="h-6 w-6 text-primary" aria-hidden />
              <h3 className="text-base font-semibold text-foreground">Hosted Custom URL (/p/:slug)</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Claim an alphanumeric URL slug, customize your page SEO title and meta description, and emit Schema.org Person metadata on your live portfolio.
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <Code2 className="h-6 w-6 text-primary" aria-hidden />
              <h3 className="text-base font-semibold text-foreground">React + Vite Source ZIP</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Download clean React source components, Tailwind styles, and configuration bundled as a ZIP archive ready to customize or self-host anywhere.
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <MonitorSmartphone className="h-6 w-6 text-primary" aria-hidden />
              <h3 className="text-base font-semibold text-foreground">Static Website ZIP</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Export a pre-built static HTML/CSS/JS archive compatible with GitHub Pages, Vercel, Netlify, or Cloudflare Pages with zero backend lock-in.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 14. FAQs */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Portfolio Builder Questions
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Answers on resume import, templates, customization controls, publishing, and code export.
            </p>
          </div>
          <FaqAccordion items={PORTFOLIO_BUILDER_FAQS} />

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-xs">
            <Link to="/portfolio-templates" className="text-primary hover:underline font-medium">
              View all {SHOWCASE_TEMPLATES.length} portfolio templates →
            </Link>
            <Link to="/ai-resume-builder" className="text-primary hover:underline font-medium">
              Build an ATS resume first →
            </Link>
            <Link to="/github-readme-generator" className="text-primary hover:underline font-medium">
              Create your GitHub Profile README →
            </Link>
          </div>
        </div>
      </section>

      {/* 15. Final CTA */}
      <LandingCta />
    </>
  );
}
