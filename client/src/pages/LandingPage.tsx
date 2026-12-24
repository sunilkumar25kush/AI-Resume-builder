import { Suspense } from "react";

import { LandingHero } from "@/components/landing/LandingHero";
import { LandingNav } from "@/components/landing/LandingNav";
import { PageSeo } from "@/components/seo/PageSeo";
import { LANDING_FAQS } from "@/data/faqs";
import { usePublicContentStore } from "@/stores/publicContent";
import { lazyWithRetry } from "@/utils/lazyWithRetry";

// Below-the-fold sections live in a separate chunk (framer-motion, showcase,
// FAQ, ...) so they never block the hero's first paint (FCP / LCP).
const loadBelowFold = () => import("@/components/landing/LandingBelowFold");
const LandingBelowFold = lazyWithRetry(loadBelowFold);
const LandingFooter = lazyWithRetry(() => loadBelowFold().then((m) => ({ default: m.LandingFooter })));

export default function LandingPage() {
  const cmsContent = usePublicContentStore((s) => s.content);
  const companyName = cmsContent?.contact?.companyName || "ResumeBuddy";
  const supportEmail = cmsContent?.contact?.supportEmail || "support@resumebuddy.app";
  const landingFaqs =
    cmsContent?.faqs && cmsContent.faqs.length > 0
      ? cmsContent.faqs.filter((f) => f.showOnLanding)
      : LANDING_FAQS;
  const schemaFaqs = landingFaqs.length > 0 ? landingFaqs : LANDING_FAQS;

  return (
    <div className="min-h-screen bg-background dark:bg-[#131209] text-foreground antialiased selection:bg-primary/20 selection:text-primary transition-colors">
      <PageSeo
        title="AI Resume Builder, ATS Checker & Developer Portfolio Generator | ResumeBuddy"
        description="Online AI Resume Builder and ATS Resume Builder with 17-check recruiter audits, 10 print-ready templates, AI Portfolio Builder, and GitHub README Generator."
        path="/"
        image="/blog/resume-vs-portfolio.svg"
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: companyName,
            url: "https://ai-resume-builder-client-three.vercel.app/",
            logo: "https://ai-resume-builder-client-three.vercel.app/icon-512.png",
            contactPoint: {
              "@type": "ContactPoint",
              email: supportEmail,
              contactType: "customer support",
            },
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: companyName,
            url: "https://ai-resume-builder-client-three.vercel.app/",
          },
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: `${companyName} AI Resume & Portfolio Builder`,
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            description:
              "Online AI Resume Builder, deterministic 17-check ATS Resume Checker, AI Portfolio Builder, and GitHub Profile README Generator.",
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: schemaFaqs.map((item) => ({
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
      {/* Keyboard accessible skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 z-50 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs shadow-md"
      >
        Skip to main content
      </a>

      {/* Floating Header Navigation */}
      <LandingNav />

      {/* Main Content Landmark */}
      <main id="main-content" className="relative flex flex-col overflow-hidden">
        {/* 1. Hero Section with Dual Pane Visuals */}
        <LandingHero />

        {/* Proof Brand Strip */}
        <section
          aria-label="Engineers hired at"
          className="py-10 border-y border-border/60 bg-muted/20 dark:bg-[#181818]/60"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <p className="text-center text-xs font-mono uppercase tracking-widest text-muted-foreground mb-6">
              Optimized for candidates interviewing across top engineering teams
            </p>
            <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 text-neutral-600 dark:text-neutral-400 font-semibold text-sm sm:text-base">
              <span className="hover:text-foreground transition-colors">Stripe</span>
              <span className="hover:text-foreground transition-colors">Vercel</span>
              <span className="hover:text-foreground transition-colors">Datadog</span>
              <span className="hover:text-foreground transition-colors">Linear</span>
              <span className="hover:text-foreground transition-colors">Shopify</span>
              <span className="hover:text-foreground transition-colors">Cloudflare</span>
            </div>
          </div>
        </section>

        {/* Below-the-fold sections (lazy). min-height placeholder avoids a footer jump. */}
        <Suspense fallback={<div className="min-h-screen" aria-hidden />}>
          <LandingBelowFold />
        </Suspense>
      </main>

      {/* Semantic Footer */}
      <Suspense fallback={null}>
        <LandingFooter />
      </Suspense>
    </div>
  );
}
