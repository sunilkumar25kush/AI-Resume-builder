import { Link } from "react-router";
import { ArrowRight, CheckCircle2, CreditCard, Info, ShieldCheck } from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { FaqAccordion, type PublicFaqItem } from "@/components/seo/FaqAccordion";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";

const FEATURE_MATRIX = [
  {
    feature: "Resume Creation & 10 Templates",
    access: "Free ($0)",
    limit: "300 global API req / 15 min",
    exportPolicy: "PDF, DOCX & JSON included without watermarks",
  },
  {
    feature: "Resume Upload & Parsing",
    access: "Free ($0)",
    limit: "PDF or DOCX up to 10 MB",
    exportPolicy: "Parsed data stays editable & exportable",
  },
  {
    feature: "Deterministic ATS Analysis (17 Checks)",
    access: "Free ($0)",
    limit: "Instant deterministic rules (zero credit cost)",
    exportPolicy: "Your resume content is preserved regardless of score",
  },
  {
    feature: "AI Optimization & Resume Generation",
    access: "Free ($0)",
    limit: "20 AI requests / min (cached on identical inputs)",
    exportPolicy: "Accepted edits save directly with full export access",
  },
  {
    feature: "PDF & DOCX Export",
    access: "Free ($0)",
    limit: "No export cap configured",
    exportPolicy: "Vector PDF + editable Word DOCX with zero upgrade walls",
  },
  {
    feature: "Portfolio Generation & /p/:slug Hosting",
    access: "Free ($0)",
    limit: "8 live themes · 20 AI requests / min",
    exportPolicy: "Hosted custom slug + publish controls included",
  },
  {
    feature: "Portfolio Code Export (React / HTML ZIP)",
    access: "Free ($0)",
    limit: "No export cap configured",
    exportPolicy: "Complete React + Vite source or static HTML ZIP bundle",
  },
  {
    feature: "GitHub Profile README Generator",
    access: "Free ($0)",
    limit: "17 templates · Direct GitHub commit or ZIP",
    exportPolicy: "README.md + relative images/ and assets/ bundle",
  },
] as const;

const PRICING_FAQS: PublicFaqItem[] = [
  {
    question: "Are there currently any paid subscription tiers or hidden credits?",
    answer:
      "No. Payment gateways and metered paid plans are not configured in the current release (`BILLING_CONFIGURED = false`). Every core workflow—resume creation, ATS scoring, AI optimization, portfolio generation, and exports—runs under the Free Open Access Plan.",
  },
  {
    question: "Will I hit a surprise paywall after finishing my resume or portfolio?",
    answer:
      "Never. All PDF exports, Word DOCX downloads, portfolio React/static HTML bundles, and GitHub README exports remain unlocked on finished drafts without watermarks.",
  },
  {
    question: "What usage limits apply on the Free Open Access Plan?",
    answer:
      "Limits reflect backend reliability and API protection rather than billing locks: uploaded resumes are capped at 10 MB (PDF/DOCX), global API endpoints allow 300 requests per 15 minutes, and AI-assisted calls allow 20 requests per minute.",
  },
  {
    question: "What happens if paid plans are introduced in the future?",
    answer:
      "Existing resumes, exported files, and downloadable bundles remain yours. Any future paid tiers would be disclosed clearly on this page and in-app before taking any action.",
  },
];

export default function PricingPublicPage() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  return (
    <>
      <PageSeo
        title="Pricing — Free Open Access Plan & Usage Transparency | ResumeBuddy"
        description="Transparent pricing and backend usage audit for ResumeBuddy: free access across 10 resume templates, 17-check ATS scoring, AI optimization, PDF/DOCX exports, 8 portfolio themes, and GitHub README tools."
        path="/pricing"
        image="/blog/ats-parsing-guide.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Pricing", path: "/pricing" },
        ]}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "ResumeBuddy Pricing and Feature Access",
            description:
              "Free Open Access Plan covering resumes, ATS checks, AI optimization, portfolios, and GitHub README exports.",
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: PRICING_FAQS.map((item) => ({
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

      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 pb-16 space-y-12">
        <div className="mx-auto max-w-3xl text-center space-y-4">
          <Badge variant="secondary" className="px-3 py-1 text-xs font-medium">
            <CreditCard className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Pricing &amp; Feature Access
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance">
            Simple, transparent access with zero surprise export paywalls
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground text-pretty">
            All core resume authoring, deterministic ATS checks, PDF/DOCX exports, developer portfolios, and GitHub README tools are currently available on the Free Open Access Plan.
          </p>
        </div>

        {/* Plan Overview: Free Open Access + Honest Paid Tiers Status */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <Card className="md:col-span-7 border-primary/40 bg-card/80 shadow-sm">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-xl">Open Access Plan</CardTitle>
                <Badge variant="default">Free · $0</Badge>
              </div>
              <CardDescription>
                Active across all accounts. No credit card required and no export watermarks.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2.5 text-sm">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>All 10 resume templates (T1–T10), A4 vector PDF, Word DOCX &amp; JSON exports</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>Deterministic 17-check ATS audit + optional job description comparison</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>AI optimization diffs &amp; bullet refinements grounded in your real experience</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>8 interactive portfolio themes + custom /p/:slug URL &amp; React/HTML ZIP exports</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>17 GitHub Profile README templates + ZIP packaging &amp; direct GitHub API publishing</span>
                </li>
              </ul>

              <div className="pt-2 flex flex-wrap gap-3">
                <Button asChild size="lg" className="rounded-xl font-semibold">
                  <Link
                    to={isAuthenticated ? "/plans" : REQUIRE_AUTH ? "/login" : "/dashboard"}
                    className="inline-flex items-center gap-2"
                  >
                    <span>{isAuthenticated ? "View Workspace Plan" : "Start Building Free"}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="rounded-xl">
                  <Link to="/ats-resume-checker">Try ATS Checker</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-5 border-border/80 bg-muted/25">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Info className="h-5 w-5 text-primary" aria-hidden />
                <CardTitle className="text-lg">Paid Tiers &amp; Billing Policy</CardTitle>
              </div>
              <CardDescription>Verified against server billing rules</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground leading-relaxed">
              <p>
                <strong className="text-foreground">No paid subscriptions configured:</strong> No checkout gateway, credit deductions, or paid-only feature paywalls are currently active.
              </p>
              <p>
                <strong className="text-foreground">Fair-use API bounds:</strong> Technical rate limits protect service availability (300 requests / 15 min global API, 20 AI requests / min, and 10 MB per resume file upload).
              </p>
              <div className="rounded-xl border border-border bg-background/70 p-3 text-xs flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden />
                <span>
                  Completed resumes and portfolios remain editable and exportable even if you reach temporary AI rate limits.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Feature Comparison & Limits Table */}
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Feature Access, Usage Limits &amp; Export Policy
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Exact backend entitlement matrix verified from server policy configuration.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border/80 bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 px-4 font-semibold">Feature</th>
                  <th className="py-3 px-4 font-semibold">Access</th>
                  <th className="py-3 px-4 font-semibold">Technical Limit</th>
                  <th className="py-3 px-4 font-semibold">Export Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {FEATURE_MATRIX.map((row) => (
                  <tr key={row.feature} className="hover:bg-muted/20">
                    <td className="py-3.5 px-4 font-medium text-foreground">{row.feature}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge variant="secondary" className="text-xs">
                        {row.access}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted-foreground">{row.limit}</td>
                    <td className="py-3.5 px-4 text-xs text-muted-foreground">{row.exportPolicy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pricing FAQs */}
        <div className="mx-auto max-w-4xl space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground text-center">
            Pricing &amp; Usage Questions
          </h2>
          <FaqAccordion items={PRICING_FAQS} />
        </div>
      </section>

      <LandingCta />
    </>
  );
}
