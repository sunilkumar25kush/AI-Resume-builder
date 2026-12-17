import { Link } from "react-router";

import { PageSeo } from "@/components/seo/PageSeo";

export function PrivacyPolicyPage() {
  return (
    <>
      <PageSeo
        title="Privacy Policy | ResumeBuddy"
        description="How ResumeBuddy collects, processes, stores, and protects your account information, uploaded resumes, AI requests, portfolios, and deletion rights."
        path="/privacy-policy"
        image="/blog/ats-parsing-guide.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy-policy" },
        ]}
        schema={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Privacy Policy | ResumeBuddy",
        }}
      />

      <article className="mx-auto max-w-3xl px-4 sm:px-6 pt-8 pb-16 space-y-8">
        <header className="space-y-2 border-b border-border pb-6">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Privacy Policy
          </h1>
          <p className="text-xs text-muted-foreground">Last updated: December 17, 2026</p>
          <p className="text-sm text-muted-foreground leading-relaxed pt-2">
            This Privacy Policy describes what data ResumeBuddy collects, how uploaded documents and AI requests are processed, and how you control your career information.
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">1. Data We Collect</h2>
          <ul className="list-disc list-inside space-y-1.5 text-sm text-muted-foreground leading-relaxed">
            <li>
              <strong className="text-foreground">Account Profile Data:</strong> Name, email address, securely hashed password (when registered via email), Google account identifier (when using Google Sign-In), optional phone number, location, target job title, social links, and notification preferences.
            </li>
            <li>
              <strong className="text-foreground">Career Content You Create:</strong> Resume drafts, parsed resume fields, saved job descriptions, ATS evaluation reports, portfolio drafts, GitHub README configurations, and support messages sent via{" "}
              <Link to="/contact" className="text-primary hover:underline">
                Contact Us
              </Link>
              .
            </li>
            <li>
              <strong className="text-foreground">Operational Security Telemetry:</strong> Limited rate-limit counters and hashed request metadata used solely to prevent abuse.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">2. Resume Uploads &amp; File Security</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Uploaded PDF and DOCX resumes (up to 10 MB) are validated for file type and structure and parsed server-side inside your session. Uploaded resume and job-description documents are stored for your private workspace only and are not exposed as public static URLs.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">3. AI Processing &amp; Deterministic Analysis</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Deterministic 17-check ATS audits run locally on structured data without calling external AI providers. When you explicitly invoke AI resume parsing, bullet optimization, or portfolio generation, relevant career/job text is sent to our configured Google Gemini model solely to generate your requested output. We do not sell candidate profiles to recruiters or data brokers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">4. Data Storage &amp; User Privacy Controls</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Resumes, ATS evaluations, job descriptions, and draft portfolios are private by default and require authenticated access (secured via HTTP-only authentication cookies / tokens). Developer portfolios become publicly viewable only if you explicitly enable publication at a{" "}
            <code className="text-foreground">/p/your-slug</code> URL, and you can unpublish them at any time.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">5. Data Deletion &amp; Account Removal</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You can delete individual resumes, job descriptions, portfolios, or GitHub READMEs directly inside your workspace. Because self-serve full-account deletion is not yet automated in Workspace Settings, email{" "}
            <a href="mailto:support@resumebuddy.app" className="text-primary hover:underline font-medium">
              support@resumebuddy.app
            </a>{" "}
            (or use the <Link to="/contact" className="text-primary hover:underline">Contact form</Link>) from your registered email to request permanent account removal.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">6. Third-Party Services Integrated</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Depending on the features you choose to use, ResumeBuddy interacts with the following third-party providers:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-sm text-muted-foreground leading-relaxed">
            <li><strong className="text-foreground">MongoDB:</strong> Encrypted persistence for user accounts, resumes, portfolios, and blog entries.</li>
            <li><strong className="text-foreground">Google Gemini API:</strong> Document parsing, bullet suggestions, and portfolio structuring when AI features are invoked.</li>
            <li><strong className="text-foreground">Google OAuth:</strong> Optional federated sign-in when selected by the user.</li>
            <li><strong className="text-foreground">Cloudinary:</strong> Optional image storage and transformation for user avatars and portfolio media when configured.</li>
            <li><strong className="text-foreground">GitHub API:</strong> Direct repository inspection and README commits only when you connect and authorize your GitHub handle/token.</li>
          </ul>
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
        description="Terms governing account usage, user responsibilities, intellectual property, AI-generated content, billing status, termination, and liability on ResumeBuddy."
        path="/terms-and-conditions"
        image="/blog/ats-parsing-guide.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Terms & Conditions", path: "/terms-and-conditions" },
        ]}
        schema={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Terms & Conditions | ResumeBuddy",
        }}
      />

      <article className="mx-auto max-w-3xl px-4 sm:px-6 pt-8 pb-16 space-y-8">
        <header className="space-y-2 border-b border-border pb-6">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Terms &amp; Conditions
          </h1>
          <p className="text-xs text-muted-foreground">Last updated: December 17, 2026</p>
          <p className="text-sm text-muted-foreground leading-relaxed pt-2">
            By accessing or using ResumeBuddy, you agree to these Terms &amp; Conditions governing your use of the platform and its exported documents.
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">1. Account Usage</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You must provide accurate registration information, safeguard your login credentials and any connected GitHub personal access tokens, and remain responsible for activity occurring under your account.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">2. User Responsibilities &amp; Acceptable Use</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You are solely responsible for verifying the accuracy, truthfulness, and legality of content included in your resumes, published portfolios, and GitHub READMEs. Automated scraping, uploading malicious payloads, attempting unauthorized access to admin routes, or bypassing API rate limits is prohibited.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">3. Intellectual Property</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You retain full ownership of all personal career data, uploaded documents, edited copy, and exported PDF, DOCX, Markdown, and portfolio bundles you create. ResumeBuddy&apos;s underlying application code, branding, and template structures remain owned by the platform and are licensed to you for personal career and portfolio publishing use.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">4. Generated Content &amp; ATS Guidance Disclaimer</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            AI-assisted suggestions and deterministic 17-check ATS scores are provided strictly as informational writing and formatting guidance. You must review and approve all AI-generated wording before submission. ResumeBuddy does not guarantee specific ATS parser outcomes, interview invitations, or hiring results.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">5. Subscription and Billing</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            ResumeBuddy currently operates under a Free Open Access Plan with no active payment gateway or credit fees, subject to technical rate limits and 10 MB file upload caps. If optional paid tiers are introduced in the future, pricing and restrictions will be clearly disclosed in advance without retroactively locking existing exports.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">6. Termination</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You may stop using the platform or delete your workspace items at any time, or request account deletion via{" "}
            <a href="mailto:support@resumebuddy.app" className="text-primary hover:underline font-medium">
              support@resumebuddy.app
            </a>
            . We reserve the right to suspend or terminate accounts that violate these Terms or threaten service stability.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">7. Limitation of Liability</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            To the maximum extent permitted by applicable law, ResumeBuddy is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of uninterrupted uptime or specific employment outcomes. ResumeBuddy shall not be liable for indirect, incidental, or consequential damages resulting from employer ATS behaviors, third-party API downtime (such as GitHub or external widget services), or user-published content.
          </p>
        </section>
      </article>
    </>
  );
}
