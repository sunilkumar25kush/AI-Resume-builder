import { Link } from "react-router";
import { ArrowRight, CheckCircle2, CreditCard } from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";

const INCLUDED_OPERATIONS = [
  {
    feature: "Resume Creation & 10 Templates",
    access: "Free Access",
    detail: "Build from scratch, upload PDF/DOCX, or use the AI Resume Wizard with version history.",
  },
  {
    feature: "Deterministic ATS Score Audit",
    access: "Free Access",
    detail: "Instant 17-check Impact, Brevity, Style & Parsing audit plus optional job-description match.",
  },
  {
    feature: "AI Optimization & Line Rewrites",
    access: "Free Access",
    detail: "Review before/after AI suggestions, line-level bullet rewrites, and whole-resume AutoFix.",
  },
  {
    feature: "PDF, DOCX & JSON Exports",
    access: "Free Access",
    detail: "No export paywalls or watermarks — download clean vector PDFs and editable Word documents.",
  },
  {
    feature: "Developer Portfolio Generator",
    access: "Free Access",
    detail: "8 live themes, custom /p/:slug publishing, SEO customization, and React/HTML bundle export.",
  },
  {
    feature: "GitHub Profile README Generator",
    access: "Free Access",
    detail: "17 templates, live Markdown split preview, ZIP asset packaging, and GitHub API publishing.",
  },
];

export default function PricingPublicPage() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  return (
    <>
      <PageSeo
        title="Pricing — Free Open Access Plan | ResumeBuddy"
        description="Transparent feature access for ResumeBuddy: free ATS resume checks, 10 resume templates, PDF/DOCX exports, 8 developer portfolio themes, and GitHub README publishing."
        path="/pricing"
      />

      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 pb-12">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            <CreditCard className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Pricing &amp; Feature Access
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance">
            Simple, transparent access with zero surprise export paywalls
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground text-pretty">
            All core resume building, deterministic ATS scoring, PDF/DOCX exports, developer portfolio generation, and GitHub README tools are currently open for free under standard API rate limits.
          </p>
        </div>

        {/* Plan Card matching actual backend billing state */}
        <Card className="mx-auto mt-10 max-w-2xl border-primary/30 bg-card/70 shadow-sm">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xl">Open Access Plan</CardTitle>
              <Badge variant="default">Free · \$0</Badge>
            </div>
            <CardDescription>
              No credit card required. Full access across Resume Builder, ATS Checker, Portfolios, and GitHub README Studio.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-2.5 text-sm">
              {INCLUDED_OPERATIONS.map((item) => (
                <li key={item.feature} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <div>
                    <span className="font-semibold text-foreground">{item.feature}</span>
                    <span className="text-muted-foreground"> — {item.detail}</span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="pt-4 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-xl font-semibold">
                <Link
                  to={isAuthenticated ? "/plans" : REQUIRE_AUTH ? "/login" : "/dashboard"}
                  className="inline-flex items-center gap-2"
                >
                  <span>{isAuthenticated ? "View Account Plan & Usage" : "Get Started Free"}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-xl">
                <Link to="/faq">Read Pricing &amp; Export FAQ</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <LandingCta />
    </>
  );
}
