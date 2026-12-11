import { Link } from "react-router";
import { BookOpen, FileText, Gauge, GitPullRequest, Globe, HelpCircle, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const GUIDES = [
  {
    title: "Creating & Editing Resumes",
    description: "Use Create New Resume to upload PDF/DOCX into an editable review, build from scratch across 10 templates, or tailor directly to a job posting.",
    icon: FileText,
    href: "/resumes/new",
    cta: "Open Create Flow",
  },
  {
    title: "ATS Score & Resume Intelligence",
    description: "Scores reflect actual ATS structure checks and keyword overlap against your saved job descriptions — resumes with no analysis show Not analyzed.",
    icon: Gauge,
    href: "/intelligence",
    cta: "Open Resume Intelligence",
  },
  {
    title: "Developer Portfolio Websites",
    description: "Generate a responsive developer portfolio from any saved resume or upload, customize themes and colors, publish live at /p/:slug, or export ZIP code.",
    icon: Globe,
    href: "/portfolios",
    cta: "Open Portfolios",
  },
  {
    title: "GitHub Profile README Generator",
    description: "Pick from 17 README styles, inspect live GitHub preview rendering, validate Markdown links, download ZIP bundles, or publish to your profile repository.",
    icon: GitPullRequest,
    href: "/github-readme",
    cta: "Open README Builder",
  },
];

export default function HelpSupportPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <HelpCircle className="h-6 w-6 text-primary" aria-hidden />
            Help & Support
          </h1>
          <p className="text-sm text-muted-foreground">
            Quick guides and troubleshooting tips for every workflow in your workspace.
          </p>
        </div>
        <Button asChild size="sm" className="w-fit shrink-0">
          <Link to="/resumes/new">
            <Plus className="mr-1.5 h-4 w-4" aria-hidden />
            Create New Resume
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {GUIDES.map(({ title, description, icon: Icon, href, cta }) => (
          <Card key={title} className="flex flex-col justify-between">
            <CardHeader>
              <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <Button asChild variant="outline" size="sm">
                <Link to={href}>{cta}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-primary" aria-hidden />
            Troubleshooting Notes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            • <strong>Resume uploads</strong>: Only selectable-text <code>.pdf</code> and <code>.docx</code> files up to <code>10 MB</code> are supported. Scanned image-only PDFs cannot be extracted automatically.
          </p>
          <p>
            • <strong>PDF export</strong>: Uses server-side Chromium rendering for pixel-accurate A4 layout and falls back to client PDF generation if the renderer is unavailable.
          </p>
          <p>
            • <strong>Account defaults</strong>: Update your contact info, target title, and social URLs under Profile so new scratch resumes pre-fill cleanly.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
