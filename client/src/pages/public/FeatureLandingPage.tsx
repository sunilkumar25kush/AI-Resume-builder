import { Link } from "react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { REQUIRE_AUTH } from "@/constants";
import { FEATURE_PAGES } from "@/data/seoPages";
import { useAuthStore } from "@/stores/auth";

export default function FeatureLandingPage({ pageKey }: { pageKey: keyof typeof FEATURE_PAGES }) {
  const spec = FEATURE_PAGES[pageKey];
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  const ctaTarget =
    isAuthenticated || !REQUIRE_AUTH ? spec.primaryCtaAppHref : "/login";

  return (
    <>
      <PageSeo
        title={spec.seoTitle}
        description={spec.seoDescription}
        path={spec.slug}
        schema={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: `ResumeBuddy ${spec.eyebrow}`,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: spec.seoDescription,
        }}
      />

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-12">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            {spec.eyebrow}
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance leading-tight">
            {spec.headline}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground text-pretty leading-relaxed">
            {spec.subheadline}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="h-11 px-6 rounded-xl text-sm font-semibold">
              <Link to={ctaTarget} className="inline-flex items-center gap-2">
                <span>{spec.primaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-11 px-6 rounded-xl text-sm font-medium">
              <Link to={spec.secondaryCtaHref}>{spec.secondaryCtaLabel}</Link>
            </Button>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {spec.highlights.map((item) => (
            <Card key={item.title} className="border-border/80 bg-card/60">
              <CardHeader className="pb-2">
                <CheckCircle2 className="mb-2 h-5 w-5 text-primary" aria-hidden />
                <CardTitle className="text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 3-Step Workflow */}
        <div className="mt-16 rounded-3xl border border-border/80 bg-muted/30 p-6 sm:p-10">
          <h2 className="text-2xl font-semibold tracking-tight text-center mb-8">
            How it works
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {spec.workflowSteps.map((step) => (
              <div key={step.step} className="rounded-2xl border border-border/70 bg-background p-6">
                <span className="font-mono text-xs font-semibold text-primary">{step.step}</span>
                <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Related Internal Links */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
          {spec.relatedLinks.map((link) => (
            <Button key={link.to} asChild variant="outline" size="sm" className="rounded-xl">
              <Link to={link.to}>{link.label}</Link>
            </Button>
          ))}
        </div>
      </section>

      <LandingCta />
    </>
  );
}
