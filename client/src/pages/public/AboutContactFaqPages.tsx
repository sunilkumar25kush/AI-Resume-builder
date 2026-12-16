import { Link } from "react-router";
import { Mail, MessageSquare, ShieldCheck, Sparkles } from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AboutPage() {
  return (
    <>
      <PageSeo
        title="About ResumeBuddy — Built for Transparent Technical Hiring"
        description="Learn how ResumeBuddy combines deterministic ATS parsing rules, truth-preserving AI assistance, live developer portfolios, and GitHub README tools."
        path="/about"
      />

      <section className="mx-auto max-w-4xl px-4 sm:px-6 pt-8 pb-12 space-y-10">
        <div className="space-y-4">
          <Badge variant="secondary" className="text-xs">About ResumeBuddy</Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
            Career tooling built on clarity, accuracy, and developer craft
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            ResumeBuddy helps engineers, graduates, and technical builders present their real work clearly to both automated Applicant Tracking Systems and human hiring managers—without fabricating metrics or locking finished documents behind surprise paywalls.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <ShieldCheck className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">Truth-First AI</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed">
              Every optimization suggestion preserves your real employers, dates, degrees, and verified achievements.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <Sparkles className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">Deterministic ATS Audits</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed">
              Reproducible 17-check scoring across Impact, Brevity, Style, and Parsing Compatibility.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <MessageSquare className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">Zero Lock-In</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed">
              Export your resume as PDF/DOCX/JSON, download portfolio code bundles, and push READMEs directly to GitHub.
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild className="rounded-xl">
            <Link to="/ats-resume-checker">Try ATS Checker</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/contact">Contact Us</Link>
          </Button>
        </div>
      </section>

      <LandingCta />
    </>
  );
}

export function ContactPage() {
  return (
    <>
      <PageSeo
        title="Contact & Support | ResumeBuddy"
        description="Get help with ATS resume parsing, PDF/DOCX exports, developer portfolio publishing, or GitHub README integration."
        path="/contact"
      />

      <section className="mx-auto max-w-3xl px-4 sm:px-6 pt-8 pb-16 space-y-8">
        <div className="space-y-3">
          <Badge variant="secondary" className="text-xs">Contact</Badge>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Get in touch with ResumeBuddy
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Questions about ATS scoring, portfolio hosting, exports, or bug reports? Reach our team or browse our quick answers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <Mail className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">Email Support</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>For account, export, or technical inquiries, email our team directly:</p>
              <a
                href="mailto:support@resumebuddy.app"
                className="inline-block font-medium text-primary hover:underline"
              >
                support@resumebuddy.app
              </a>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <MessageSquare className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">Workspace Help Center</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Already signed in? Open in-app Help &amp; Support or check common answers first.</p>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm" className="rounded-xl">
                  <Link to="/faq">Browse FAQ</Link>
                </Button>
                <Button asChild size="sm" className="rounded-xl">
                  <Link to="/support">In-App Support</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </>
  );
}

export function FaqPublicPage() {
  return (
    <>
      <PageSeo
        title="Frequently Asked Questions — ATS Scoring, Exports & Portfolios | ResumeBuddy"
        description="Answers to common questions about deterministic ATS checks, PDF/DOCX exports, AI job tailoring, portfolio hosting, and data privacy."
        path="/faq"
      />

      <section className="mx-auto max-w-4xl px-4 sm:px-6 pt-8 text-center">
        <Badge variant="secondary" className="mb-3 text-xs">FAQ</Badge>
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
          Frequently asked questions
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Everything you need to know about ATS scoring, exports, and portfolio hosting.
        </p>
      </section>

      <LandingFaq />
      <LandingCta />
    </>
  );
}
