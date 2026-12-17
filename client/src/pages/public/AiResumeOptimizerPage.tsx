import { Link } from "react-router";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  ShieldCheck,
  Upload,
} from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { FaqAccordion, type PublicFaqItem } from "@/components/seo/FaqAccordion";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";

const OPTIMIZER_FAQS: PublicFaqItem[] = [
  {
    question: "How does Resume Intelligence compare my resume against a job description?",
    answer:
      "You upload or choose a saved resume, paste a target job description (or pick a saved JD), and our backend runs a 3-part ATS baseline (Job Match, Resume Quality, Parsing Compatibility) alongside Gemini AI optimization suggestions across Summary, Experience, Projects, Skills, Achievements, and Keyword alignment.",
  },
  {
    question: "Can I reject, edit, or regenerate individual AI suggestions?",
    answer:
      "Yes. Instead of blindly overwriting your resume, every suggestion appears as a side-by-side Original vs. Improved card where you can Accept, Reject, Edit manually, or Regenerate a single card before recalculating your ATS score.",
  },
  {
    question: "Will the AI invent skills or metrics I never had?",
    answer:
      "No. Our server-side truthfulness audit (auditSuggestionTruthfulness) flags unverified numeric metrics or unverified skills and prompts you for your real figures rather than silently fabricating experience.",
  },
];

const BEFORE_AFTER_EXAMPLES = [
  {
    section: "Work Experience Bullet",
    before: "Worked on backend APIs and helped with database performance for our web application.",
    after: "Engineered REST API endpoints in Node.js and indexed MongoDB queries, improving endpoint response reliability.",
    note: "Replaces passive 'Worked on / helped with' wording with concrete action verb & technical specificity.",
  },
  {
    section: "Professional Summary",
    before: "I am a hard working developer passionate about software engineering looking for a job.",
    after: "Full Stack Engineer specializing in React, TypeScript, and Node.js with hands-on experience shipping scalable web platforms.",
    note: "Removes first-person pronouns and vague buzzwords while aligning keywords to the target stack.",
  },
];

export default function AiResumeOptimizerPage() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
  const optimizerHref = isAuthenticated || !REQUIRE_AUTH ? "/intelligence" : "/login";
  const tailorHref = isAuthenticated || !REQUIRE_AUTH ? "/resumes/new?mode=tailor" : "/login";

  return (
    <>
      <PageSeo
        title="AI Resume Optimizer — Job Description Match & Tailored Rewrites | ResumeBuddy"
        description="Upload your resume, paste a job description, inspect missing skills and keywords, review side-by-side AI bullet improvements, and recalculate your ATS match score."
        path="/ai-resume-optimizer"
        image="/blog/tailor-resume-jd.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "AI Resume Optimizer", path: "/ai-resume-optimizer" },
        ]}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "ResumeBuddy AI Resume Optimizer",
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            description:
              "Compare resumes against job descriptions, uncover missing technical skills, and review truth-preserving AI suggestions before applying.",
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: OPTIMIZER_FAQS.map((item) => ({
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
            <Brain className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            AI Resume Optimizer · Resume Intelligence
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance leading-tight">
            Tailor your resume to every job description with full edit control
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground text-pretty leading-relaxed">
            Compare your resume against any job posting to spot missing technical skills, inspect original vs. AI-improved bullets, and recalculate your ATS match score without fabricating facts.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="h-11 px-6 rounded-xl text-sm font-semibold">
              <Link to={optimizerHref} className="inline-flex items-center gap-2">
                <span>Open Resume Intelligence</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-11 px-6 rounded-xl text-sm font-medium">
              <Link to={tailorHref}>Tailor New Resume to Job</Link>
            </Button>
          </div>
        </div>

        {/* Connected 4-Stage Pipeline */}
        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <Upload className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">1. Upload or Pick Resume</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Upload a PDF/DOCX or select any saved draft from your workspace without duplicate uploads.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <ClipboardList className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">2. Add Job Description</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Paste a job posting or reuse a saved JD to extract title, required skills, and ATS keywords.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <RefreshCw className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">3. Review Suggestions</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Accept, reject, edit manually, or regenerate individual AI improvements across 6 resume categories.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <ShieldCheck className="mb-2 h-5 w-5 text-primary" aria-hidden />
              <CardTitle className="text-base">4. Recalculate &amp; Save</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Verify updated Job Match and Quality scores before applying changes cleanly to your resume editor.
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Before-and-After Examples */}
      <section className="border-y border-border/60 bg-muted/20 py-16 px-4 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <Badge variant="outline" className="mb-2 text-[11px] font-mono">
              Illustrative Before &amp; After Examples
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Original vs. optimized bullet phrasing
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {BEFORE_AFTER_EXAMPLES.map((ex) => (
              <Card key={ex.section} className="bg-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-primary">{ex.section}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="rounded-xl border border-border bg-muted/40 p-3">
                    <span className="font-semibold text-muted-foreground block mb-1">Before (Original)</span>
                    <p className="text-muted-foreground">{ex.before}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-600/30 bg-emerald-500/10 p-3">
                    <span className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1 mb-1">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      After (AI Suggestion)
                    </span>
                    <p className="text-foreground">{ex.after}</p>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{ex.note}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-16 space-y-6">
        <h2 className="text-2xl font-semibold tracking-tight text-center">
          AI Resume Optimizer FAQs
        </h2>
        <FaqAccordion items={OPTIMIZER_FAQS} />
      </section>

      <LandingCta />
    </>
  );
}
