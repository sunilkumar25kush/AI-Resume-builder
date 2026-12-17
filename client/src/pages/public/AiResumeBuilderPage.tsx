import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  CloudUpload,
  Download,
  FilePlus2,
  FileText,
  Palette,
  Route,
  SlidersHorizontal,
  Sparkles,
  Wand2,
} from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { ResumePreview } from "@/components/resumes/ResumePreview";
import { FaqAccordion, type PublicFaqItem } from "@/components/seo/FaqAccordion";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";
import { TEMPLATES, sampleResume } from "@/templates";

const BUILDER_FAQS: PublicFaqItem[] = [
  {
    question: "Can I upload an existing PDF or DOCX resume and edit every section?",
    answer:
      "Yes. Upload any selectable-text PDF or Microsoft Word (.docx) file up to 10 MB. The parser extracts contact details, links, summary, skills, work experience, education, projects, certifications, and awards into an editable review screen before saving.",
  },
  {
    question: "How many resume templates are included, and can I switch later?",
    answer:
      "All 10 resume templates (Classic Rose Serif, Navy Sidebar Timeline, Classic ATS Executive, Photo Header Split Timeline, Dense Analyst Serif, Right Sidebar Light, Banner Header, Compact Fresher ATS, Creative Blocks, and Elegant Serif Gold) are available and can be switched anytime in the editor without re-entering your content.",
  },
  {
    question: "Does PDF export preserve fonts, margins, and selectable text?",
    answer:
      "Yes. Server-side PDF export renders your exact React template to an A4 document via headless Chromium with selectable text, clickable links, and an optional Clean Single-Column ATS Export mode. You can also download editable DOCX and JSON files.",
  },
  {
    question: "Will AI overwrite my real companies, job titles, or dates?",
    answer:
      "No. Truth-preservation merge rules keep companies, job titles, institutions, dates, and existing facts strictly grounded in your source data, and every edit creates a reversible snapshot in version history.",
  },
];

const CUSTOMIZATION_CONTROLS = [
  "Base font size & scale notch sliders",
  "Font family selection across serif, sans & monospace pairs",
  "Accent color palette presets & custom hex themes",
  "Spacing, line height & page margin density controls",
  "Section ordering & visibility toggles",
  "Header alignment & contact link formatting",
];

export default function AiResumeBuilderPage() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
  const [selectedTplId, setSelectedTplId] = useState(TEMPLATES[2].id); // Classic ATS Executive default
  const activeTemplate = TEMPLATES.find((t) => t.id === selectedTplId) ?? TEMPLATES[0];

  const appCreateHref = (mode?: string) => {
    if (!isAuthenticated && REQUIRE_AUTH) return "/login";
    return mode ? `/resumes/new?mode=${mode}` : "/resumes/new";
  };

  const wizardHref = isAuthenticated || !REQUIRE_AUTH ? "/wizard" : "/login";

  return (
    <>
      <PageSeo
        title="AI Resume Builder — Parse, Customize & Export ATS Resumes | ResumeBuddy"
        description="Online AI Resume Builder: upload PDF/DOCX, start from scratch, or tailor to a job description. Edit live across 10 templates with font/color controls and A4 PDF/DOCX export."
        path="/ai-resume-builder"
        image="/blog/ats-parsing-guide.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "AI Resume Builder", path: "/ai-resume-builder" },
        ]}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "ResumeBuddy AI Resume Builder",
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            description:
              "Build, parse, customize, and export ATS-friendly resumes across 10 templates with live A4 preview and version history.",
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: BUILDER_FAQS.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          },
        ]}
      />

      {/* 1. Hero Section */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-14">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            AI Resume Builder
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance leading-tight">
            Build, parse, and export an ATS-safe resume with real-time A4 preview
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground text-pretty leading-relaxed">
            Start from an existing PDF or DOCX, draft from scratch across 10 templates, or run our guided AI Resume Wizard—with full font, color, spacing, and section control.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="h-11 px-6 rounded-xl text-sm font-semibold">
              <Link to={appCreateHref()} className="inline-flex items-center gap-2">
                <span>Create Resume Now</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-11 px-6 rounded-xl text-sm font-medium">
              <Link to="/resume-templates">Browse All 10 Templates</Link>
            </Button>
          </div>
        </div>

        {/* 2. Resume Creation Workflow (Unified Entry Options) */}
        <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          <Link
            to={appCreateHref("upload")}
            className="group rounded-2xl border border-border/80 bg-card/60 p-5 transition-colors hover:border-primary/50 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <CloudUpload className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-base font-semibold">Upload Existing Resume</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Import PDF or DOCX up to 10 MB with contact, dates, bullet hierarchy, and links extracted into an editable review screen.
              </p>
            </div>
            <span className="text-xs font-semibold text-primary inline-flex items-center gap-1">
              Upload PDF / DOCX <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </span>
          </Link>

          <Link
            to={appCreateHref("scratch")}
            className="group rounded-2xl border border-border/80 bg-card/60 p-5 transition-colors hover:border-primary/50 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <FilePlus2 className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-base font-semibold">Start From Scratch</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Begin with a clean structured draft, pick from all 10 templates, and enter your experience with AI writing assist per section.
              </p>
            </div>
            <span className="text-xs font-semibold text-primary inline-flex items-center gap-1">
              Start Blank Draft <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </span>
          </Link>

          <Link
            to={appCreateHref("tailor")}
            className="group rounded-2xl border border-border/80 bg-card/60 p-5 transition-colors hover:border-primary/50 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <Wand2 className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-base font-semibold">Job Description Tailoring</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Paste a job posting, compute skill &amp; keyword match, and generate tailored resume copy without altering real facts.
              </p>
            </div>
            <span className="text-xs font-semibold text-primary inline-flex items-center gap-1">
              Tailor to Job <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </span>
          </Link>

          <Link
            to={wizardHref}
            className="group rounded-2xl border border-border/80 bg-card/60 p-5 transition-colors hover:border-primary/50 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <Route className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-base font-semibold">8-Step AI Resume Wizard</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Guided flow supporting career level selection, optional saved or pasted JDs, ATS check, and instant template selection.
              </p>
            </div>
            <span className="text-xs font-semibold text-primary inline-flex items-center gap-1">
              Open AI Wizard <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </span>
          </Link>
        </div>
      </section>

      {/* 3. Live Template Switcher + Interactive A4 Preview (All 10 Existing Templates) */}
      <section className="border-y border-border/60 bg-muted/20 py-16 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-2">
                10 Print-Ready Templates · Live Preview
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                Switch across all 10 templates with zero reformatting
              </h2>
            </div>
            <Button asChild variant="outline" size="sm" className="rounded-xl w-fit">
              <Link to="/resume-templates">Inspect Full Template Gallery</Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.3fr] lg:items-start">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {TEMPLATES.map((tpl) => {
                const active = tpl.id === activeTemplate.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTplId(tpl.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border/80 bg-card hover:border-primary/40"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{tpl.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{tpl.description}</p>
                    </div>
                    <Badge variant={active ? "default" : "outline"} className="shrink-0 text-[10px] font-mono">
                      {tpl.reference}
                    </Badge>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-border/80 bg-background p-4 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3 mb-4 text-xs">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-primary" aria-hidden />
                  {activeTemplate.name} ({activeTemplate.reference})
                </span>
                <div className="flex items-center gap-2">
                  <Button asChild variant="outline" size="sm" className="h-7 text-xs rounded-lg">
                    <Link to={`/resume-templates/${activeTemplate.id}`}>Inspect Template</Link>
                  </Button>
                  <Button asChild size="sm" className="h-7 text-xs rounded-lg">
                    <Link
                      to={
                        isAuthenticated || !REQUIRE_AUTH
                          ? `/resumes/new?mode=scratch&template=${activeTemplate.id}`
                          : "/login"
                      }
                    >
                      Use Template
                    </Link>
                  </Button>
                </div>
              </div>
              <div
                aria-hidden="true"
                inert
                className="mx-auto max-w-[640px] overflow-hidden rounded-lg border border-border bg-white shadow-xs"
              >
                <ResumePreview
                  data={sampleResume}
                  template={activeTemplate.id}
                  theme={activeTemplate.defaultTheme}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Customization, Format Preservation & Export Capabilities */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 space-y-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <SlidersHorizontal className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">Design &amp; Typography Studio</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {CUSTOMIZATION_CONTROLS.slice(0, 3).map((item) => (
                <p key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>{item}</span>
                </p>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Palette className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">Format &amp; Data Preservation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {CUSTOMIZATION_CONTROLS.slice(3).map((item) => (
                <p key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>{item}</span>
                </p>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Download className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">PDF, DOCX &amp; ATS Export</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span>Server-rendered A4 PDF matching the live preview</span>
              </p>
              <p className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span>Optional clean single-column ATS PDF mode</span>
              </p>
              <p className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span>Editable Word (.docx) &amp; structured JSON downloads</span>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* How It Works */}
        <div className="rounded-3xl border border-border/80 bg-muted/30 p-6 sm:p-10">
          <h2 className="text-2xl font-semibold tracking-tight text-center mb-8">
            How the AI Resume Builder works
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-border/70 bg-background p-6">
              <span className="font-mono text-xs font-semibold text-primary">01</span>
              <h3 className="mt-2 text-base font-semibold">Import or Enter Details</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Upload your existing PDF/DOCX into an editable review step or start clean from any template.
              </p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-background p-6">
              <span className="font-mono text-xs font-semibold text-primary">02</span>
              <h3 className="mt-2 text-base font-semibold">Refine Content &amp; Styling</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Use per-section AI writing assist, drag/reorder sections, and adjust fonts, colors, and spacing live.
              </p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-background p-6">
              <span className="font-mono text-xs font-semibold text-primary">03</span>
              <h3 className="mt-2 text-base font-semibold">Audit ATS &amp; Export</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Run an instant <Link to="/ats-resume-checker" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">ATS check</Link>, then download print-ready PDF or DOCX files.
              </p>
            </div>
          </div>
        </div>

        {/* FAQs */}
        <div className="mx-auto max-w-3xl space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-center">
            AI Resume Builder FAQs
          </h2>
          <FaqAccordion items={BUILDER_FAQS} />
        </div>
      </section>

      <LandingCta />
    </>
  );
}
