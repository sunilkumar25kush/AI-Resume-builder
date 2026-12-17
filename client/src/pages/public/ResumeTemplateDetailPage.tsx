import { useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Monitor,
  Palette,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { ResumePreview } from "@/components/resumes/ResumePreview";
import { FaqAccordion } from "@/components/seo/FaqAccordion";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
import { RESUME_TEMPLATES_SEO } from "@/data/resumeTemplatesSeo";
import { useAuthStore } from "@/stores/auth";
import { TEMPLATES, findResumeTemplateBySlug, sampleResume } from "@/templates";

const ACCENT_PRESETS = [
  { label: "Default", hex: "" },
  { label: "Black", hex: "#000000" },
  { label: "Cobalt", hex: "#2563EB" },
  { label: "Emerald", hex: "#059669" },
  { label: "Crimson", hex: "#C2185B" },
] as const;

export default function ResumeTemplateDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [customAccent, setCustomAccent] = useState<string>("");
  const [trackedSlug, setTrackedSlug] = useState<string | undefined>(slug);

  if (trackedSlug !== slug) {
    setTrackedSlug(slug);
    setCustomAccent("");
  }

  const template = findResumeTemplateBySlug(slug);
  const seoProfile = template ? RESUME_TEMPLATES_SEO[template.id] : undefined;

  if (!template || !seoProfile) {
    return (
      <>
        <PageSeo
          title="Resume Template Not Found | ResumeBuddy"
          description="The requested resume template could not be found."
          path={`/resume-templates/${slug || "unknown"}`}
          noindex
        />
        <section className="mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center space-y-5">
          <Badge variant="outline">404 — Template Not Found</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            We could not find that resume template
          </h1>
          <p className="text-sm text-muted-foreground">
            Browse all {TEMPLATES.length} ATS-tested resume templates available in ResumeBuddy.
          </p>
          <Button asChild className="rounded-xl">
            <Link to="/resume-templates">Explore All Resume Templates</Link>
          </Button>
        </section>
      </>
    );
  }

  const related = TEMPLATES.filter((t) => t.id !== template.id).slice(0, 4);
  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://ai-resume-builder-client-three.vercel.app";

  const createHref =
    isAuthenticated || !REQUIRE_AUTH
      ? `/resumes/new?mode=scratch&template=${template.id}`
      : "/login";

  const activeAccent = customAccent || template.defaultTheme?.accentColor;

  return (
    <>
      <PageSeo
        title={seoProfile.seoTitle}
        description={seoProfile.seoDescription}
        path={`/resume-templates/${template.id}`}
        image="/blog/column-layouts-comparison.svg"
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: `${template.name} Resume Template`,
            description: seoProfile.seoDescription,
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: `${origin}/`,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Resume Templates",
                item: `${origin}/resume-templates`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: template.name,
                item: `${origin}/resume-templates/${template.id}`,
              },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: seoProfile.faqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.answer,
              },
            })),
          },
        ]}
      />

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-16 space-y-12">
        {/* Visible Semantic Breadcrumb Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <Link to="/resume-templates" className="hover:text-foreground transition-colors">
              Resume Templates
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="font-medium text-foreground">{template.name}</span>
          </nav>

          <Button asChild variant="ghost" size="sm" className="text-xs text-muted-foreground">
            <Link to="/resume-templates" className="inline-flex items-center gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              All {TEMPLATES.length} Resume Templates
            </Link>
          </Button>
        </div>

        {/* Hero + Live Preview */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.3fr] lg:items-start">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                Template {seoProfile.reference}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {seoProfile.layoutType}
              </Badge>
            </div>

            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
              {template.name} Resume Template
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed">
              {seoProfile.overview}
            </p>

            {/* ATS Compatibility Callout */}
            <div className="rounded-2xl border border-border/80 bg-muted/30 p-4 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" aria-hidden />
                <span>ATS &amp; Parsing Behavior</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">{seoProfile.atsCompatibilityNote}</p>
            </div>

            {/* Intended Audience */}
            <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <Users className="h-4 w-4 text-primary shrink-0" aria-hidden />
                <span>Best Suited For</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">{seoProfile.intendedAudience}</p>
            </div>

            {/* Primary CTAs */}
            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild size="lg" className="rounded-xl font-semibold">
                <Link to={createHref} className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4" aria-hidden />
                  <span>Create Using This Template</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-xl">
                <Link to="/ats-resume-checker">Run 17-Check ATS Audit</Link>
              </Button>
            </div>
          </div>

          {/* Interactive Desktop / Mobile A4 Preview Stage */}
          <div className="rounded-3xl border border-border/80 bg-muted/25 overflow-hidden shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/40 px-4 py-3">
              <div
                role="group"
                aria-label="Resume preview viewport width"
                className="inline-flex items-center rounded-lg border border-border/70 bg-background p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewport("desktop")}
                  aria-pressed={viewport === "desktop"}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    viewport === "desktop"
                      ? "bg-foreground text-background shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" aria-hidden />
                  <span>Desktop A4</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("mobile")}
                  aria-pressed={viewport === "mobile"}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    viewport === "mobile"
                      ? "bg-foreground text-background shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden />
                  <span>Mobile Width</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-muted-foreground hidden sm:inline">Accent:</span>
                {ACCENT_PRESETS.map((preset) => {
                  const isActive = customAccent === preset.hex;
                  const displayHex = preset.hex || template.defaultTheme?.accentColor || "#000000";
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setCustomAccent(preset.hex)}
                      title={`Preview with ${preset.label} accent`}
                      aria-label={`Apply ${preset.label} accent color`}
                      className={`h-6 w-6 rounded-full border border-border cursor-pointer transition-transform ${
                        isActive ? "ring-2 ring-foreground ring-offset-1 scale-110" : "hover:scale-110"
                      }`}
                      style={{ backgroundColor: displayHex }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="p-4 sm:p-6 flex justify-center">
              <div
                aria-hidden="true"
                inert
                className={`overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-all duration-300 ${
                  viewport === "mobile" ? "w-full max-w-[360px]" : "w-full max-w-[680px]"
                }`}
              >
                <ResumePreview
                  data={sampleResume}
                  template={template.id}
                  theme={{
                    ...template.defaultTheme,
                    accentColor: activeAccent,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Design Features & Customization Breakdown */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-foreground">
              {template.name} Design Features
            </h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {seoProfile.designFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">
                Customization &amp; Export Options
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {seoProfile.customizationNotes.map((note) => (
                <li key={note} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Template FAQs */}
        <div className="mx-auto max-w-4xl space-y-6">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground text-center">
            Frequently asked questions about {template.name}
          </h2>
          <FaqAccordion items={seoProfile.faqs} />
        </div>

        {/* Related Templates */}
        <div className="border-t border-border pt-10 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Explore more resume templates</h2>
            <Link to="/resume-templates" className="text-xs font-medium text-primary hover:underline">
              View all {TEMPLATES.length} →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`/resume-templates/${item.id}`}
                className="rounded-2xl border border-border/80 bg-card/60 p-5 transition-colors hover:border-primary/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{item.name}</span>
                  <Badge variant="outline" className="text-[11px]">{item.reference}</Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{item.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <LandingCta />
    </>
  );
}
