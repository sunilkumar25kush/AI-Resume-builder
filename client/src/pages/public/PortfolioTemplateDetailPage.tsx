import { useMemo } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Code2,
  ExternalLink,
  Layers,
  Palette,
  Sparkles,
} from "lucide-react";

import { TEMPLATE_FIELD_CONTRACTS } from "@/components/portfolios/adapters/resumePortfolioAdapter";
import { PortfolioLiveStagePreview } from "@/components/portfolios/common/PortfolioLiveStagePreview";
import { SHOWCASE_TEMPLATES } from "@/components/portfolios/common/PortfolioTemplateShowcaseCard";
import { getTemplateCustomizationConfig } from "@/components/portfolios/customization/templateCustomizationConfig";
import { TEMPLATE_METADATA } from "@/components/portfolios/templates/registry";
import { LandingCta } from "@/components/landing/LandingCta";
import { FaqAccordion, type PublicFaqItem } from "@/components/seo/FaqAccordion";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
import { PORTFOLIO_TEMPLATES_SEO } from "@/data/portfolioTemplatesSeo";
import { useAuthStore } from "@/stores/auth";
import type { PortfolioTemplateId } from "@/types/portfolio";

const TEMPLATE_ALIASES: Record<string, PortfolioTemplateId> = {
  modern: "creative",
  executive: "minimal",
};

const FIELD_LABELS: Record<string, string> = {
  "profile.fullName": "Full Name",
  "profile.headline": "Professional Headline",
  "profile.bio": "About / Bio Summary",
  "profile.email": "Email Contact",
  "profile.phone": "Phone Number",
  "profile.location": "Location",
  "profile.avatarUrl": "Portrait / Avatar",
  socialLinks: "GitHub, LinkedIn & Social Links",
  skills: "Categorized Tech Stack",
  experience: "Work Experience Timeline",
  education: "Education Credentials",
  projects: "Featured Projects & Demos",
  certifications: "Certifications & Awards",
};

export default function PortfolioTemplateDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  const normalizedSlug = (slug || "").toLowerCase().trim();
  const canonicalId = TEMPLATE_ALIASES[normalizedSlug] || normalizedSlug;
  const seoProfile = PORTFOLIO_TEMPLATES_SEO[canonicalId];
  const registryMeta = TEMPLATE_METADATA.find((t) => t.id === canonicalId);
  const showcaseItem = SHOWCASE_TEMPLATES.find((t) => t.id === canonicalId);

  const capability = useMemo(
    () => (seoProfile ? getTemplateCustomizationConfig(seoProfile.id) : null),
    [seoProfile],
  );
  const fieldContract = seoProfile ? TEMPLATE_FIELD_CONTRACTS[seoProfile.id] : null;

  if (!seoProfile || !registryMeta || !showcaseItem || !capability || !fieldContract) {
    return (
      <>
        <PageSeo
          title="Portfolio Template Not Found | ResumeBuddy"
          description="The requested portfolio template could not be found."
          path={`/portfolio-templates/${normalizedSlug || "unknown"}`}
          noindex
        />
        <section className="mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center space-y-5">
          <Badge variant="outline">Template Not Found</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            We could not find that portfolio template
          </h1>
          <p className="text-sm text-muted-foreground">
            Browse all {SHOWCASE_TEMPLATES.length} live developer portfolio templates supported by ResumeBuddy.
          </p>
          <Button asChild className="rounded-xl">
            <Link to="/portfolio-templates">Explore Portfolio Templates</Link>
          </Button>
        </section>
      </>
    );
  }

  const related = SHOWCASE_TEMPLATES.filter((t) => t.id !== seoProfile.id).slice(0, 4);
  const createHref =
    isAuthenticated || !REQUIRE_AUTH ? `/portfolios?template=${seoProfile.id}` : "/login";

  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://ai-resume-builder-client-three.vercel.app";

  const templateFaqs: PublicFaqItem[] = [
    {
      question: `How does ${seoProfile.name} populate from my existing resume?`,
      answer: `When creating a portfolio with ${seoProfile.name}, you can import a saved resume or upload a PDF/DOCX file. ResumeBuddy extracts your bio, social links, ${fieldContract.supportedFields.length} career fields, projects, experience, and skills automatically into the template without re-typing.`,
    },
    {
      question: `What visual customizations does ${seoProfile.name} support?`,
      answer: `${seoProfile.name} supports ${capability.supportedThemes.join("/")} color modes, ${capability.supportedFonts.length} font families (${capability.supportedFonts.join(", ")}), custom hex accent colors, reorderable sections, and ${capability.templateSettings.length > 0 ? capability.templateSettings.map((s) => s.label).join(", ") : "custom section visibility toggles"}.`,
    },
    {
      question: `Can I export or self-host my ${seoProfile.name} portfolio?`,
      answer: seoProfile.exportNote,
    },
  ];

  return (
    <>
      <PageSeo
        title={seoProfile.seoTitle}
        description={seoProfile.seoDescription}
        path={`/portfolio-templates/${seoProfile.slug}`}
        image="/blog/resume-vs-portfolio.svg"
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: `${seoProfile.name} Developer Portfolio Template`,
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
                name: "Portfolio Templates",
                item: `${origin}/portfolio-templates`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: seoProfile.name,
                item: `${origin}/portfolio-templates/${seoProfile.slug}`,
              },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: templateFaqs.map((faq) => ({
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

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-16 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <Link to="/portfolio-templates" className="hover:text-foreground transition-colors">
              Portfolio Templates
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="font-medium text-foreground">{seoProfile.name}</span>
          </nav>

          <Button asChild variant="ghost" size="sm" className="text-xs text-muted-foreground">
            <Link to="/portfolio-templates" className="inline-flex items-center gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              All {SHOWCASE_TEMPLATES.length} Portfolio Templates
            </Link>
          </Button>
        </div>

        {/* Hero Summary */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="capitalize text-xs">
                {showcaseItem.category} Theme
              </Badge>
              {registryMeta.badge && (
                <Badge variant="outline" className="text-xs">
                  {registryMeta.badge}
                </Badge>
              )}
              <Badge variant="outline" className="font-mono text-[11px]">
                Tier: {showcaseItem.tier}
              </Badge>
            </div>

            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
              {seoProfile.name} Portfolio Template
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              {seoProfile.overview}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="lg" className="rounded-xl font-semibold">
                <Link to={createHref} className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4" aria-hidden />
                  <span>Create Portfolio with {seoProfile.name}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-xl">
                <Link
                  to={`/portfolio-templates/${seoProfile.slug}/preview`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden />
                  <span>Open Full-Screen Preview</span>
                </Link>
              </Button>
            </div>
          </div>

          {/* Aesthetic & Audience Spec Card */}
          <div className="lg:col-span-5 rounded-2xl border border-border/80 bg-muted/30 p-6 space-y-4 text-sm">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground block">
                Visual System
              </span>
              <p className="mt-1 text-foreground leading-relaxed">{seoProfile.visualSystem}</p>
            </div>
            <div className="border-t border-border/60 pt-3">
              <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground block">
                Ideal For
              </span>
              <p className="mt-1 text-foreground">{seoProfile.bestFor}</p>
            </div>
            <div className="border-t border-border/60 pt-3">
              <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground block">
                Export &amp; Hosting
              </span>
              <p className="mt-1 text-muted-foreground text-xs leading-relaxed">{seoProfile.exportNote}</p>
            </div>
          </div>
        </div>

        {/* Live Desktop & Mobile Stage */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              Interactive Desktop &amp; Mobile Live Preview
            </h2>
            <span className="text-xs text-muted-foreground">
              Switch viewport, brightness, accent swatch &amp; typography live
            </span>
          </div>
          <PortfolioLiveStagePreview
            templateId={seoProfile.id}
            templateName={seoProfile.name}
            initialTheme={seoProfile.defaultTheme}
            initialColor={seoProfile.defaultColor}
          />
        </div>

        {/* Sections & Customization Capabilities from Real Registry */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">Supported Sections &amp; Resume Mapping</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Automatically extracted from your uploaded resume and toggleable in any order inside the editor.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {fieldContract.supportedFields.map((field) => (
                <div key={field} className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/25 px-3 py-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden />
                  <span className="text-foreground">{FIELD_LABELS[field] || field}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">Template Customization Controls</h2>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <span className="font-semibold text-foreground block mb-1">Supported Color Modes</span>
                <div className="flex flex-wrap gap-1.5">
                  {capability.supportedThemes.map((mode) => (
                    <Badge key={mode} variant="outline" className="capitalize">
                      {mode}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <span className="font-semibold text-foreground block mb-1">Approved Fonts</span>
                <div className="flex flex-wrap gap-1.5">
                  {capability.supportedFonts.map((font) => (
                    <Badge key={font} variant="secondary">
                      {font}
                    </Badge>
                  ))}
                </div>
              </div>
              {capability.supportedBackgroundEffects.length > 0 && (
                <div>
                  <span className="font-semibold text-foreground block mb-1">Background Presets</span>
                  <div className="flex flex-wrap gap-1.5">
                    {capability.supportedBackgroundEffects.map((bg) => (
                      <Badge key={bg.id} variant="outline">
                        {bg.label}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {capability.templateSettings.length > 0 && (
                <div>
                  <span className="font-semibold text-foreground block mb-1">Template-Specific Toggles</span>
                  <ul className="space-y-1 text-muted-foreground">
                    {capability.templateSettings.map((setting) => (
                      <li key={setting.key} className="flex items-center gap-1.5">
                        <Code2 className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden />
                        <span>
                          <strong className="text-foreground">{setting.label}</strong>
                          {setting.description ? ` — ${setting.description}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Template FAQs */}
        <div className="mx-auto max-w-4xl space-y-6 pt-2">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground text-center">
            Frequently asked questions about {seoProfile.name}
          </h2>
          <FaqAccordion items={templateFaqs} />
        </div>

        {/* Related Portfolio Templates */}
        <div className="border-t border-border pt-10 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Explore more developer portfolio templates
            </h2>
            <Link to="/portfolio-templates" className="text-xs font-medium text-primary hover:underline">
              View all {SHOWCASE_TEMPLATES.length} →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`/portfolio-templates/${item.id}`}
                className="rounded-2xl border border-border/80 bg-card/70 p-5 transition-colors hover:border-primary/50 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-foreground">{item.name}</span>
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.primaryColor }}
                  />
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                  Inspect theme <ArrowRight className="h-3 w-3" aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <LandingCta />
    </>
  );
}
