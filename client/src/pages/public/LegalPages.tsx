import { PageSeo } from "@/components/seo/PageSeo";

export function PrivacyPolicyPage() {
  return (
    <>
      <PageSeo
        title="Privacy Policy | ResumeBuddy"
        description="How ResumeBuddy collects, processes, stores, and protects your uploaded resumes, job descriptions, portfolios, and account information."
        path="/privacy-policy"
      />

      <article className="mx-auto max-w-3xl px-4 sm:px-6 pt-8 pb-16 space-y-8">
        <header className="space-y-2 border-b border-border pb-6">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Privacy Policy</h1>
          <p className="text-xs text-muted-foreground">Last updated: December 2026</p>
        </header>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">1. Information You Provide</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            When you create an account or upload a resume, job description, portfolio draft, or GitHub README, we store only the data required to render, analyze, edit, and export your career documents inside your private workspace.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">2. Private by Default</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Resumes, parsed ATS reports, and drafts are accessible only to your authenticated account. Developer portfolios remain private until you explicitly choose to publish a public slug (/p/your-slug), and you may unpublish or delete them at any time.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">3. AI Processing &amp; Data Ownership</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We do not sell personal candidate data to recruiters or third parties. AI optimization requests send only the resume/job text required to generate your requested suggestions, and you retain full ownership over exported PDFs, DOCX files, Markdown, and portfolio bundles.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">4. Contact</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Questions about privacy or data deletion can be sent to{" "}
            <a href="mailto:support@resumebuddy.app" className="text-primary hover:underline">
              support@resumebuddy.app
            </a>
            .
          </p>
        </section>
      </article>
    </>
  );
}

export function TermsPage() {
  return (
    <>
      <PageSeo
        title="Terms & Conditions | ResumeBuddy"
        description="Terms governing the use of ResumeBuddy's AI Resume Builder, ATS Checker, Portfolio Generator, and GitHub README studio."
        path="/terms-and-conditions"
      />

      <article className="mx-auto max-w-3xl px-4 sm:px-6 pt-8 pb-16 space-y-8">
        <header className="space-y-2 border-b border-border pb-6">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Terms &amp; Conditions</h1>
          <p className="text-xs text-muted-foreground">Last updated: December 2026</p>
        </header>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">1. Acceptable Use</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You are responsible for the accuracy and truthfulness of all content published in your resumes, public portfolios, and GitHub READMEs. Automated abuse, scraping, or attempts to bypass API rate limits are prohibited.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">2. ATS Guidance Disclaimer</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            ATS scores and keyword analyses are deterministic and AI-assisted guidance designed to highlight formatting, readability, and skill alignment gaps. They do not guarantee interview callbacks or hiring decisions from specific employers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">3. Intellectual Property</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You retain ownership of all career content, resumes, and exported source code you create on ResumeBuddy. Platform templates and software remain licensed for your personal career and portfolio use.
          </p>
        </section>
      </article>
    </>
  );
}
