import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, CheckCircle2, Globe, Layers, Palette, Sparkles } from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { PortfolioLiveStagePreview } from "@/components/portfolios/common/PortfolioLiveStagePreview";
import {
  PortfolioTemplateShowcaseCard,
  SHOWCASE_TEMPLATES,
} from "@/components/portfolios/common/PortfolioTemplateShowcaseCard";
import {
  APPROVED_FONTS,
  COMMON_COLOR_PRESETS,
} from "@/components/portfolios/customization/templateCustomizationConfig";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
import { PORTFOLIO_EXTRACTION_SECTIONS, PORTFOLIO_TEMPLATES_SEO } from "@/data/portfolioTemplatesSeo";
import { useAuthStore } from "@/stores/auth";
import type { PortfolioDesignSettings } from "@/types";
import type { PortfolioTemplateId } from "@/types/portfolio";

const CATEGORIES = [
  { id: "all", label: "All Templates" },
  { id: "creative", label: "Creative" },
  { id: "technical", label: "Technical" },
  { id: "minimal", label: "Minimal" },
] as const;

export default function PortfolioTemplatesPublicPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["id"]>("all");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [stageTemplateId, setStageTemplateId] = useState<PortfolioTemplateId>("editorial");

  const filtered = useMemo(() => {
    if (category === "all") return SHOWCASE_TEMPLATES;
    return SHOWCASE_TEMPLATES.filter((t) => t.category === category);
  }, [category]);

  const toggleId = (list: string[], id: string) =>
    list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

  const handleUseTemplate = (id: PortfolioDesignSettings["template"]) => {
    if (isAuthenticated || !REQUIRE_AUTH) {
      navigate(`/portfolios?template=${id}`);
    } else {
      navigate("/login");
    }
  };

  const activeStageTemplate =
    SHOWCASE_TEMPLATES.find((t) => t.id === stageTemplateId) || SHOWCASE_TEMPLATES[0];
  const activeStageSeo =
    PORTFOLIO_TEMPLATES_SEO[stageTemplateId] || PORTFOLIO_TEMPLATES_SEO.editorial;

  return (
    <>
      <PageSeo
        title={`Developer Portfolio Templates — ${SHOWCASE_TEMPLATES.length} Interactive Themes | ResumeBuddy`}
        description="Preview all 8 developer portfolio website templates with Desktop and Mobile viewports, available career sections, customization controls, and full-page live demos."
        path="/portfolio-templates"
        image="/blog/resume-vs-portfolio.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Portfolio Templates", path: "/portfolio-templates" },
        ]}
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "ResumeBuddy Developer Portfolio Templates",
          description:
            "Interactive showcase of 8 developer portfolio templates with desktop/mobile preview and resume import support.",
        }}
      />

      {/* Hero + Showcase Grid */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-14">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            <Globe className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            {SHOWCASE_TEMPLATES.length} Registered Portfolio Templates
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance">
            Developer portfolio website templates ready in one click
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground text-pretty">
            Compare all {SHOWCASE_TEMPLATES.length} live themes, inspect full-page desktop and mobile previews, review supported sections, and generate a customized portfolio straight from your resume.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="rounded-xl font-semibold">
              <Link
                to={isAuthenticated || !REQUIRE_AUTH ? "/portfolios" : "/login"}
                className="inline-flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4" aria-hidden />
                <span>Create Portfolio</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="rounded-xl">
              <Link to="/portfolio-builder">How Generation Works</Link>
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {CATEGORIES.map((cat) => (
              <Button
                key={cat.id}
                type="button"
                variant={category === cat.id ? "default" : "outline"}
                size="sm"
                onClick={() => setCategory(cat.id)}
                className="rounded-full text-xs"
              >
                {cat.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isLiked = likedIds.includes(item.id);
            const isBookmarked = bookmarkedIds.includes(item.id);
            return (
              <PortfolioTemplateShowcaseCard
                key={item.id}
                template={item}
                liked={isLiked}
                likeCount={item.defaultLikes + (isLiked ? 1 : 0)}
                bookmarked={isBookmarked}
                onToggleLike={(id) => setLikedIds((prev) => toggleId(prev, id))}
                onToggleBookmark={(id) => setBookmarkedIds((prev) => toggleId(prev, id))}
                onUseTemplate={handleUseTemplate}
                showDescription
              />
            );
          })}
        </div>
      </section>

      {/* Interactive Desktop & Mobile Stage Preview */}
      <section className="border-t border-border/70 bg-muted/20 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-1.5">
                Interactive Viewport Stage
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                Test desktop &amp; mobile responsiveness live
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground max-w-2xl">
                Select any theme below to render the live template engine across desktop and smartphone widths, or open its dedicated specification page.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="rounded-xl w-fit shrink-0">
              <Link to={`/portfolio-templates/${activeStageTemplate.id}`} className="inline-flex items-center gap-1.5">
                <span>View {activeStageTemplate.name} Details</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Select template for live stage preview">
            {SHOWCASE_TEMPLATES.map((tpl) => {
              const active = tpl.id === stageTemplateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setStageTemplateId(tpl.id)}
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

          <PortfolioLiveStagePreview
            templateId={stageTemplateId}
            templateName={activeStageTemplate.name}
            initialTheme={activeStageSeo.defaultTheme}
            initialColor={activeStageSeo.defaultColor}
          />
        </div>
      </section>

      {/* Available Sections & Customization Capabilities */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Layers className="h-4.5 w-4.5" aria-hidden />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Available Portfolio Sections</h2>
                <p className="text-xs text-muted-foreground">Reorderable &amp; toggleable inside every draft</p>
              </div>
            </div>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span><strong className="text-foreground">Hero &amp; About:</strong> Full name, role headline, bio summary, portrait URL, location, and availability framing.</span>
              </li>
              {PORTFOLIO_EXTRACTION_SECTIONS.map((sec) => (
                <li key={sec.key} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                  <span><strong className="text-foreground">{sec.title}:</strong> {sec.sourceField}.</span>
                </li>
              ))}
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span><strong className="text-foreground">Contact &amp; Socials:</strong> Direct mailto trigger paired with GitHub, LinkedIn, X/Twitter, and personal links.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Palette className="h-4.5 w-4.5" aria-hidden />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Per-Template Customization</h2>
                <p className="text-xs text-muted-foreground">Switch themes anytime without rewriting data</p>
              </div>
            </div>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span><strong className="text-foreground">Color Modes &amp; Hex Accents:</strong> Toggle Light, Dark, or System themes plus {COMMON_COLOR_PRESETS.length} color presets or any custom hex swatch.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span><strong className="text-foreground">Typography Options:</strong> Choose across {APPROVED_FONTS.map((f) => f.id).join(", ")} where supported by the template.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span><strong className="text-foreground">Layout &amp; Visual Controls:</strong> Background presets (mesh, aurora, grid, clean), project/skill layout modes, marquee banners, and halo settings.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span><strong className="text-foreground">Publish or Download ZIP:</strong> Host immediately at <code className="text-foreground">/p/your-slug</code> or download React source / static HTML bundles.</span>
              </li>
            </ul>
            <div className="pt-2">
              <Button asChild className="rounded-xl">
                <Link to={isAuthenticated || !REQUIRE_AUTH ? "/portfolios" : "/login"} className="inline-flex items-center gap-2">
                  <span>Create Portfolio Now</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <LandingCta />
    </>
  );
}
