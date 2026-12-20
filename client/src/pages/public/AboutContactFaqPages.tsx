import { useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileSearch,
  FileText,
  GitPullRequest,
  Globe,
  HelpCircle,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Target,
} from "lucide-react";

import { apiClient, getApiErrorMessage } from "@/api/client";
import { LandingCta } from "@/components/landing/LandingCta";
import { FaqAccordion } from "@/components/seo/FaqAccordion";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { usePublicContentStore } from "@/stores/publicContent";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { REQUIRE_AUTH } from "@/constants";
import { CATEGORIZED_FAQS } from "@/data/faqs";
import { useAuthStore } from "@/stores/auth";

export function AboutPage() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  return (
    <>
      <PageSeo
        title="About ResumeBuddy — Built for Transparent Technical Hiring"
        description="Learn how ResumeBuddy helps job seekers combine structured resume authoring, deterministic 17-check ATS audits, live developer portfolios, and GitHub profile READMEs."
        path="/about"
        image="/blog/resume-vs-portfolio.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]}
        schema={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "About ResumeBuddy",
          description:
            "Career workspace built around deterministic ATS auditing, truthful AI writing assistance, and code-exportable portfolios.",
        }}
      />

      {/* 1. Product Introduction & Mission */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 pb-12 space-y-10">
        <div className="max-w-3xl space-y-4">
          <Badge variant="secondary" className="text-xs">
            About ResumeBuddy
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance">
            Transparent career tooling built around developer craft and truthful engineering proof
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed text-pretty">
            ResumeBuddy is an integrated career workspace where software engineers, students, and technical builders write ATS-safe resumes, audit impact and formatting with explainable rules, generate developer portfolio websites, and publish GitHub profile READMEs from one verified dataset.
          </p>
        </div>

        {/* Mission + Problem Being Solved */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="border-border/80 bg-card/70">
            <CardHeader>
              <Target className="h-5 w-5 text-primary mb-1" aria-hidden />
              <CardTitle className="text-lg">Our Mission</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed space-y-2">
              <p>
                Give candidates transparent diagnostic feedback and complete ownership of their finished documents—PDFs, DOCX files, portfolio bundles, and Markdown—without hidden export watermarks or invented achievements.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card/70">
            <CardHeader>
              <ShieldCheck className="h-5 w-5 text-primary mb-1" aria-hidden />
              <CardTitle className="text-lg">The Problem We Solve</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed space-y-2">
              <p>
                Job seekers often fight fragile two-column templates that break ATS extractors, opaque AI wrappers that hallucinate fake performance percentages, and disconnected sites that force re-entering projects three separate times.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Available Tools */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Available Tools in the Platform
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: FileText,
                title: "AI Resume Builder",
                desc: "Upload PDF/DOCX, build from scratch across 10 templates, or use the 8-step Wizard with real-time A4 preview and PDF/DOCX export.",
                to: "/ai-resume-builder",
              },
              {
                icon: FileSearch,
                title: "ATS Resume Checker",
                desc: "17 weighted deterministic checks measuring Impact, Brevity, Style, and Parsing with or without a job description.",
                to: "/ats-resume-checker",
              },
              {
                icon: Brain,
                title: "AI Resume Optimizer",
                desc: "Job-description keyword gap analysis and side-by-side diff suggestions preserving your real employers and dates.",
                to: "/ai-resume-optimizer",
              },
              {
                icon: Globe,
                title: "Portfolio Generator",
                desc: "Extract career data into 8 live responsive portfolio themes, publish at /p/slug, or download React and static HTML ZIPs.",
                to: "/portfolio-builder",
              },
              {
                icon: GitPullRequest,
                title: "GitHub README Generator",
                desc: "17 profile README templates, live Markdown split preview, link validation, ZIP assets, and direct repository commits.",
                to: "/github-readme-generator",
              },
            ].map((tool) => (
              <Link
                key={tool.to}
                to={tool.to}
                className="group rounded-2xl border border-border/80 bg-card/60 p-5 space-y-2 transition-colors hover:border-primary/50"
              >
                <tool.icon className="h-5 w-5 text-primary" aria-hidden />
                <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                  {tool.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{tool.desc}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* How It Helps Job Seekers + Vision */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border/80 bg-muted/25 p-6 space-y-3">
            <h2 className="text-lg font-semibold text-foreground">How ResumeBuddy Helps Job Seekers</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span>Identify parsing traps, weak action verbs, and missing job keywords before submitting applications.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span>Switch seamlessly between visual layouts and strict Single-Column ATS PDF exports without rewriting data.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span>Turn verified resume projects into an authentic live portfolio and GitHub profile README in minutes.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-border/80 bg-muted/25 p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">Product Vision</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every engineer should be able to maintain one structured, truthful source of career experience and project work—and project it effortlessly into recruiter-ready PDFs, accessible websites, and open-source developer profiles with complete export portability.
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              <Button asChild size="sm" className="rounded-xl">
                <Link to={isAuthenticated || !REQUIRE_AUTH ? "/dashboard" : "/login"}>
                  Open Workspace <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="rounded-xl">
                <Link to="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <LandingCta />
    </>
  );
}

const CONTACT_TOPICS = [
  "General Question",
  "ATS & Resume Support",
  "Portfolio & Export",
  "Bug Report",
  "Feature Request",
  "User Feedback",
  "Data & Account Request",
] as const;

export function ContactPage() {
  const user = useAuthStore((state) => state.user);
  const contactCms = usePublicContentStore((s) => s.content?.contact);
  const companyName = contactCms?.companyName || "ResumeBuddy";
  const supportEmail = contactCms?.supportEmail || "support@resumebuddy.app";
  const companyLocation = contactCms?.location || "Remote / Web Platform";
  const responseTime = contactCms?.responseTime || "Verified support inbox";
  const socialLinks = contactCms?.socialLinks || [];
  const openedAtRef = useRef<number>(Date.now());

  const [name, setName] = useState<string>(user?.name || "");
  const [email, setEmail] = useState<string>(user?.email || "");
  const [topic, setTopic] = useState<(typeof CONTACT_TOPICS)[number]>("General Question");
  const [subject, setSubject] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [honeypot, setHoneypot] = useState<string>("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRefId, setSubmittedRefId] = useState<string | null>(null);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (name.trim().length < 2) errors.name = "Please enter your name (at least 2 characters).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = "Please enter a valid email address.";
    if (subject.trim().length < 4) errors.subject = "Subject must be at least 4 characters.";
    if (message.trim().length < 15) errors.message = "Please include at least 15 characters in your message.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const res = await apiClient.post<{
        data: { referenceId: string };
      }>("/contact", {
        name: name.trim(),
        email: email.trim(),
        topic,
        subject: subject.trim(),
        message: message.trim(),
        website: honeypot,
        submittedAfterMs: Date.now() - openedAtRef.current,
      });
      setSubmittedRefId(res.data.data?.referenceId || "SENT");
      setSubject("");
      setMessage("");
    } catch (err) {
      setSubmitError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageSeo
        title="Contact & Support | ResumeBuddy"
        description="Send questions about ATS resume scoring, PDF/DOCX exports, developer portfolio hosting, GitHub README publishing, or account data requests to ResumeBuddy support."
        path="/contact"
        image="/blog/ats-parsing-guide.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ]}
      />

      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 pb-16 space-y-10">
        <div className="max-w-2xl space-y-3">
          <Badge variant="secondary" className="text-xs">
            Contact &amp; Support
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Get in touch with {companyName}
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Have a question about ATS checks, export behavior, portfolio publishing, or account data? Send a message below or email support directly.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Verified Support Channels */}
          <div className="lg:col-span-5 space-y-5">
            <Card>
              <CardHeader>
                <Mail className="mb-1 h-5 w-5 text-primary" aria-hidden />
                <CardTitle className="text-base">Direct Email</CardTitle>
                <CardDescription>{responseTime}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>For bug reports, data export, or account deletion inquiries:</p>
                <a
                  href={`mailto:${supportEmail}`}
                  className="inline-block font-semibold text-primary hover:underline"
                >
                  {supportEmail}
                </a>
                {companyLocation && (
                  <p className="flex items-center gap-1.5 text-xs pt-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <span>{companyLocation}</span>
                  </p>
                )}
                {socialLinks.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-border/60">
                    {socialLinks.map((s) => (
                      <a
                        key={s.id}
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        <span>{s.label || s.platform}</span>
                        <ExternalLink className="h-3 w-3 text-muted-foreground" aria-hidden />
                      </a>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <MessageSquare className="mb-1 h-5 w-5 text-primary" aria-hidden />
                <CardTitle className="text-base">Self-Serve Resources</CardTitle>
                <CardDescription>Instant product documentation &amp; FAQ</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>Review categorized answers or open workspace Help &amp; Support.</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm" className="rounded-xl">
                    <Link to="/faq">Browse Categorized FAQ</Link>
                  </Button>
                  <Button asChild size="sm" className="rounded-xl">
                    <Link to="/support">In-App Support</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Working Contact Form with Spam Protection */}
          <Card className="lg:col-span-7 border-border/80">
            <CardHeader>
              <CardTitle className="text-lg">Send a Support Message</CardTitle>
              <CardDescription>
                Protected by rate limiting and automated spam checks. No marketing mailing lists.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submittedRefId ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden />
                    <span>Message received cleanly</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Thank you for reaching out. Your inquiry reference ID is{" "}
                    <code className="rounded bg-background px-1.5 py-0.5 text-foreground font-mono">
                      #{submittedRefId}
                    </code>
                    .
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSubmittedRefId(null);
                      openedAtRef.current = Date.now();
                    }}
                    className="rounded-xl"
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {/* Honeypot field hidden from human users */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor="contact-website">Leave this field empty</label>
                    <input
                      id="contact-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="contact-name">Name</Label>
                      <Input
                        id="contact-name"
                        name="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        aria-invalid={Boolean(fieldErrors.name)}
                      />
                      {fieldErrors.name && (
                        <p className="text-xs text-destructive">{fieldErrors.name}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="contact-email">Email</Label>
                      <Input
                        id="contact-email"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        aria-invalid={Boolean(fieldErrors.email)}
                      />
                      {fieldErrors.email && (
                        <p className="text-xs text-destructive">{fieldErrors.email}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="contact-topic">Topic</Label>
                      <select
                        id="contact-topic"
                        name="topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value as (typeof CONTACT_TOPICS)[number])}
                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                      >
                        {CONTACT_TOPICS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="contact-subject">Subject</Label>
                      <Input
                        id="contact-subject"
                        name="subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Brief summary"
                        aria-invalid={Boolean(fieldErrors.subject)}
                      />
                      {fieldErrors.subject && (
                        <p className="text-xs text-destructive">{fieldErrors.subject}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="contact-message">Message</Label>
                    <Textarea
                      id="contact-message"
                      name="message"
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe your question, bug details, or request..."
                      aria-invalid={Boolean(fieldErrors.message)}
                    />
                    {fieldErrors.message && (
                      <p className="text-xs text-destructive">{fieldErrors.message}</p>
                    )}
                  </div>

                  <Button type="submit" disabled={submitting} className="w-full sm:w-auto rounded-xl gap-2 font-semibold">
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden />
                    )}
                    <span>{submitting ? "Sending…" : "Send Message"}</span>
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </>
  );
}

export function FaqPublicPage() {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const cmsFaqs = usePublicContentStore((s) => s.content?.faqs);

  const groupedFaqs = useMemo(() => {
    if (!cmsFaqs || cmsFaqs.length === 0) {
      return CATEGORIZED_FAQS;
    }
    const groupsMap = new Map<string, { id: string; category: string; description: string; items: { question: string; answer: string }[] }>();
    for (const item of cmsFaqs) {
      const catName = item.category?.trim() || "General";
      const catId = catName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      if (!groupsMap.has(catId)) {
        const staticMatch = CATEGORIZED_FAQS.find((g) => g.category.toLowerCase() === catName.toLowerCase());
        groupsMap.set(catId, {
          id: catId,
          category: catName,
          description: staticMatch?.description || `${catName} questions and guidance.`,
          items: [],
        });
      }
      groupsMap.get(catId)!.items.push({ question: item.question, answer: item.answer });
    }
    return Array.from(groupsMap.values());
  }, [cmsFaqs]);

  const visibleGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return groupedFaqs
      .filter((g) => activeCategory === "all" || g.id === activeCategory)
      .map((group) => ({
        ...group,
        items: q
          ? group.items.filter(
              (item) =>
                item.question.toLowerCase().includes(q) ||
                item.answer.toLowerCase().includes(q),
            )
          : group.items,
      }))
      .filter((group) => group.items.length > 0);
  }, [groupedFaqs, activeCategory, searchQuery]);

  const allFaqSchemaEntities = useMemo(
    () =>
      groupedFaqs.flatMap((group) =>
        group.items.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      ),
    [groupedFaqs],
  );

  return (
    <>
      <PageSeo
        title="Frequently Asked Questions — Resume Builder, ATS, Portfolios & Privacy | ResumeBuddy"
        description="Categorized answers on ResumeBuddy's Resume Builder, deterministic 17-check ATS Checker, AI Optimization, Portfolio Builder, GitHub README Generator, Templates, Billing, and Privacy."
        path="/faq"
        image="/blog/ats-parsing-guide.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "FAQ", path: "/faq" },
        ]}
        schema={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: allFaqSchemaEntities,
        }}
      />

      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 pb-16 space-y-10">
        <div className="mx-auto max-w-3xl text-center space-y-4">
          <Badge variant="secondary" className="text-xs">
            <HelpCircle className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Knowledge Base
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
            Frequently asked questions
          </h1>
          <p className="text-base text-muted-foreground">
            Answers matching real platform behavior across all 8 product areas.
          </p>

          <div className="pt-2 space-y-4">
            <div className="relative mx-auto max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id="faq-search"
                name="faqSearch"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search questions (ATS, PDF, GitHub, privacy...)"
                aria-label="Search FAQs"
                className="pl-9 rounded-xl"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Filter FAQs by category">
              <Button
                type="button"
                size="sm"
                variant={activeCategory === "all" ? "default" : "outline"}
                onClick={() => setActiveCategory("all")}
                className="rounded-full text-xs"
              >
                All Categories ({groupedFaqs.length})
              </Button>
              {groupedFaqs.map((group) => (
                <Button
                  key={group.id}
                  type="button"
                  size="sm"
                  variant={activeCategory === group.id ? "default" : "outline"}
                  onClick={() => setActiveCategory(group.id)}
                  className="rounded-full text-xs"
                >
                  {group.category}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {visibleGroups.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-10 text-center space-y-3">
            <p className="text-sm font-medium text-foreground">No questions matched your filter</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveCategory("all");
                setSearchQuery("");
              }}
            >
              Reset Filter
            </Button>
          </div>
        ) : (
          <div className="space-y-10">
            {visibleGroups.map((group) => (
              <div key={group.id} className="space-y-4">
                <div className="border-b border-border/60 pb-2">
                  <h2 className="text-xl font-semibold text-foreground">{group.category}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{group.description}</p>
                </div>
                <FaqAccordion items={group.items} />
              </div>
            ))}
          </div>
        )}
      </section>

      <LandingCta />
    </>
  );
}
