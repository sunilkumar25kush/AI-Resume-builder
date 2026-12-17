import { Link } from "react-router";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileSearch,
  Gauge,
  Sparkles,
} from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { FaqAccordion, type PublicFaqItem } from "@/components/seo/FaqAccordion";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";

const ATS_FAQS: PublicFaqItem[] = [
  {
    question: "What does an ATS (Applicant Tracking System) actually check?",
    answer:
      "An ATS extracts plain text from your PDF or DOCX file, maps sections (Summary, Experience, Education, Skills), parses employment dates to measure experience duration, and indexes keywords for recruiter search.",
  },
  {
    question: "Do I need a job description to check my ATS resume score?",
    answer:
      "No. Our standalone ATS Check evaluates 17 deterministic recruiter and parser checks (Impact, Brevity, Style, and Sections & ATS) with no job description required. You can also optionally switch to the Targeting tab inside the report to compare against a saved or pasted JD.",
  },
  {
    question: "Does a high ATS score guarantee interviews or ATS pass-through?",
    answer:
      "No automated tool can guarantee hiring decisions or pass-through across every employer ATS configuration. Our scoring measures deterministic formatting hygiene, measurable impact density, and keyword overlap as actionable guidance.",
  },
  {
    question: "How do AutoFix and single-line rewrites work?",
    answer:
      "Every flagged bullet displays targeted AI rewrite options that preserve your real companies, dates, and tools. AutoFix applies improvements across your summary and bullets into a versioned snapshot so you can compare Original vs. Rewritten side by side.",
  },
];

const RUBRIC_PILLARS = [
  {
    title: "Impact (37 pts)",
    checks: [
      "Quantify impact (target: 75%+ bullets with numbers/scope)",
      "Strong action verbs opening every bullet",
      "Accomplishment depth vs. shallow duty notes",
      "Eliminating passive & vague filler phrasing",
    ],
  },
  {
    title: "Brevity (21 pts)",
    checks: [
      "Word count & core bullet depth calibrated to career level",
      "Bullets, not paragraphs (>32-word blocks flagged)",
      "Single-sentence bullet conciseness & skimmability",
    ],
  },
  {
    title: "Style (22 pts)",
    checks: [
      "Zero corporate buzzwords or clichés",
      "Repetition checks on repeated opening verbs",
      "No first-person pronouns (I, my, we)",
      "Verb tense consistency & no unnecessary sections",
    ],
  },
  {
    title: "Sections & ATS (20 pts)",
    checks: [
      "Contact & personal details extractable in document body",
      "Essential section completeness & skills balance",
      "Dates & timeline chronology on every role/degree",
      "Template readability & selectable text parsing",
    ],
  },
];

export default function AtsResumeCheckerPage() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
  const checkerHref = isAuthenticated || !REQUIRE_AUTH ? "/ats-check" : "/login";

  return (
    <>
      <PageSeo
        title="ATS Resume Checker — 17-Check Compatibility & Impact Audit | ResumeBuddy"
        description="Run a deterministic 17-check ATS resume compatibility audit without needing a job description. Inspect formatting readability, flagged bullets, and line-by-line fixes."
        path="/ats-resume-checker"
        image="/blog/quantify-impact-metrics.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "ATS Resume Checker", path: "/ats-resume-checker" },
        ]}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "ResumeBuddy ATS Resume Checker",
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            description:
              "Deterministic 17-check ATS resume compatibility checker covering Impact, Brevity, Style, and Parsing Compatibility.",
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: ATS_FAQS.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          },
        ]}
      />

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-14">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            <FileSearch className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            ATS Resume Checker · No JD Required
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance leading-tight">
            Check how ATS parsers and technical recruiters read your resume
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground text-pretty leading-relaxed">
            Upload your PDF or DOCX resume for a deterministic 17-check compatibility audit, line-level bullet highlights, and instant rewrite options—no job description required.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="h-11 px-6 rounded-xl text-sm font-semibold">
              <Link to={checkerHref} className="inline-flex items-center gap-2">
                <span>Check Your Resume ATS Score</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-11 px-6 rounded-xl text-sm font-medium">
              <Link to="/ai-resume-optimizer">Compare Against a Job Description</Link>
            </Button>
          </div>
        </div>

        {/* Educational: What ATS Means & How Parsers Work */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="border-border/80 bg-card/60">
            <CardHeader>
              <CardTitle className="text-lg">What Is an Applicant Tracking System (ATS)?</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed space-y-3">
              <p>
                An ATS is screening software used by engineering teams and recruiters to ingest uploaded resumes, extract structured text fields, and index candidates by experience, dates, education, and technical skills.
              </p>
              <p>
                When layouts rely on image-only PDFs, text boxes, nested tables, or multi-column sidebars, parsers frequently jumble reading order or drop contact fields silently.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card/60">
            <CardHeader>
              <CardTitle className="text-lg">How Our 17-Check Audit Evaluates Resumes</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed space-y-3">
              <p>
                Our checker runs deterministic parsing and recruiter quality rules calibrated to your career level (<strong className="text-foreground">Entry-level</strong>, <strong className="text-foreground">Mid-level</strong>, or <strong className="text-foreground">Senior</strong>).
              </p>
              <p>
                Scores are weighted out of 100 across 4 transparent pillars and remain guidance—not a guarantee of hiring or employer-specific ATS pass-through.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Illustrative Sample Analysis UI Preview */}
      <section className="border-y border-border/60 bg-muted/20 py-16 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <Badge variant="outline" className="mb-2 text-[11px] font-mono">
              Illustrative Example Report (Sample Data)
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              See exact flagged bullets, point impact, and parser diagnostics
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 rounded-3xl border border-[#D6D9EA] bg-[#ECF1F8] p-5 sm:p-7 text-[#1B1C1F]">
            {/* Sample Left Score & Checks */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#DBE3EF] bg-white p-5 space-y-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-[#855800] tabular-nums">70</span>
                  <span className="text-xs text-[#565D7A]">now →</span>
                  <span className="text-3xl font-extrabold text-[#1B1C1F] tabular-nums">95+</span>
                  <span className="text-xs text-[#565D7A]">/ 100</span>
                  <span className="text-xs font-bold text-[#177245]">Potential</span>
                </div>
                <div className="relative h-3 w-full rounded-full bg-[#E8EEF7]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: "95%",
                      backgroundImage:
                        "linear-gradient(90deg, #D9535F 0%, #E7746B 18%, #EC9750 40%, #E3C152 62%, #A6C853 82%, #479B46 100%)",
                    }}
                  />
                  <div
                    className="absolute top-1/2 h-5 w-[4px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-1 ring-black/20"
                    style={{ left: "70%" }}
                  />
                </div>
                <p className="text-[11px] text-[#565D7A]">
                  Sample illustration showing current standing vs. recoverable score after fixing flagged checks.
                </p>
              </div>

              <div className="rounded-2xl border border-[#DBE3EF] bg-white divide-y divide-[#E5E7F2]">
                <div className="flex items-center justify-between p-3.5 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="rounded-lg bg-[#FDECE8] px-2.5 py-1 font-bold text-[#B53819]">3/10</span>
                    <div>
                      <p className="font-semibold">Quantify impact</p>
                      <p className="text-[#565D7A]">4 bullets lack scope, count, or latency numbers</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#EEF1FB] px-2 py-0.5 font-semibold text-[#4338CA]">+8 pts</span>
                </div>
                <div className="flex items-center justify-between p-3.5 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="rounded-lg bg-[#FDF5E6] px-2.5 py-1 font-bold text-[#855800]">6/10</span>
                    <div>
                      <p className="font-semibold">Strong action verbs</p>
                      <p className="text-[#565D7A]">2 bullets start with passive openers (&quot;Helped with&quot;)</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#EEF1FB] px-2 py-0.5 font-semibold text-[#4338CA]">+4 pts</span>
                </div>
              </div>
            </div>

            {/* Sample Right Diagnostic & Suggestion */}
            <div className="rounded-2xl border border-[#DBE3EF] bg-white p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#565D7A]">
                  <Gauge className="h-4 w-4 text-[#5346E0]" aria-hidden />
                  Example Line Improvement &amp; Formatting Audit
                </div>
                <div className="rounded-xl border-l-4 border-l-amber-400 border border-[#E5E7F2] bg-[#FDFBF5] p-3 text-xs">
                  <span className="font-semibold text-[#565D7A] block">Flagged Line</span>
                  <span className="font-serif italic text-[#2F3B51]">
                    &quot;Responsible for building API endpoints and helping with frontend bugs.&quot;
                  </span>
                </div>
                <div className="rounded-xl border border-[#CBEBDA] bg-[#E9F6EF] p-3 text-xs text-[#177245]">
                  <span className="font-semibold flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden />
                    Suggested Rewrite Direction
                  </span>
                  <span className="mt-1 block">
                    &quot;Engineered 12 REST API endpoints in Node.js and resolved UI state bugs, reducing checkout errors.&quot;
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7F2] pt-3 text-xs text-[#565D7A]">
                <span className="inline-flex items-center gap-1 text-[#177245] font-medium">
                  <Check className="h-3.5 w-3.5" aria-hidden />
                  Formatting: Selectable text &amp; standard dates verified
                </span>
                <Button asChild size="sm" className="bg-[#5346E0] hover:bg-[#4438CA] text-white text-xs rounded-lg">
                  <Link to={checkerHref}>Run Real Check</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rubric Breakdown & FAQs */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 space-y-14">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-center mb-8">
            What our ATS &amp; formatting audit verifies
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {RUBRIC_PILLARS.map((pillar) => (
              <Card key={pillar.title}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{pillar.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-muted-foreground">
                  {pillar.checks.map((c) => (
                    <p key={c} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                      <span>{c}</span>
                    </p>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground text-center">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden />
            ATS compatibility scores provide structured formatting and content guidance; they do not guarantee automated screening passage at specific companies.
          </p>
        </div>

        <div className="mx-auto max-w-3xl space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-center">
            ATS Resume Checker FAQs
          </h2>
          <FaqAccordion items={ATS_FAQS} />

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs">
            <Link to="/ai-resume-optimizer" className="text-primary hover:underline font-medium">
              Tailor resume to a job in AI Resume Optimizer →
            </Link>
            <Link to="/ai-resume-builder" className="text-primary hover:underline font-medium">
              Edit layout in AI Resume Builder →
            </Link>
            <Link to="/resume-templates" className="text-primary hover:underline font-medium">
              Compare 10 ATS resume templates →
            </Link>
          </div>
        </div>
      </section>

      <LandingCta />
    </>
  );
}
