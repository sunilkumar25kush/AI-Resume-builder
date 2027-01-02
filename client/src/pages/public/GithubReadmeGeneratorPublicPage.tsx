import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Eye,
  FileArchive,
  GitBranch,
  GitPullRequest,
  Layers,
  Palette,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { compileReadmeToMarkdown, getDefaultSections } from "@/components/githubReadme/compiler";
import { ReadmeMarkdownPreview } from "@/components/githubReadme/ReadmeMarkdownPreview";
import { README_TEMPLATES, getTemplatePreset } from "@/components/githubReadme/templates/registry";
import { FaqAccordion, type PublicFaqItem } from "@/components/seo/FaqAccordion";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";
import type { GithubReadme, GithubReadmeTemplateId } from "@/types";

const STATS_THEMES = [
  "Tokyo Night",
  "Radical",
  "Nord",
  "Dracula",
  "GitHub Dark",
  "One Dark",
  "Matrix",
  "High Contrast",
  "Synthwave '84",
] as const;

const HEADER_STYLES = ["capsule", "wave", "typing", "slice", "minimal"] as const;
const BADGE_STYLES = ["for-the-badge", "flat-square", "flat", "plastic"] as const;

const FEATURED_EXAMPLE_IDS: GithubReadmeTemplateId[] = [
  "shady-creation-backend",
  "anandhan-monochrome",
  "kkyago-manga-noir",
  "mohabbat-tokyo-ghoul",
  "edson-persona-crimson",
  "claude-data-wave",
];

const README_GENERATOR_FAQS: PublicFaqItem[] = [
  {
    question: "What is a GitHub Profile README and how do I activate it?",
    answer:
      "A GitHub Profile README lives in a special public repository named identically to your GitHub username (for example, github.com/octocat/octocat). GitHub renders the root README.md file from that repository at the top of your profile page above your pinned repositories.",
  },
  {
    question: "How many templates are included in the GitHub README Generator?",
    answer: `All ${README_TEMPLATES.length} built-in templates are available directly in the studio, spanning exact reference-inspired layouts (Creation of Adam, Monochrome Editorial, Manga Noir, Tokyo Ghoul, Persona Crimson) alongside original creative templates (Data-Wave AI, Crimson Code Matrix, Void Linux Rice, Gruvbox Telemetry, and Pixel Skull Studio).`,
  },
  {
    question: "What gets checked before downloading or publishing?",
    answer:
      "Before export or publishing, the built-in validator checks Markdown syntax balance, missing required profile sections, malformed links or image references, and HTML formatting not supported by GitHub's Markdown renderer.",
  },
  {
    question: "What is inside the ZIP asset download package?",
    answer:
      "If your README references uploaded images or local banners, exporting as a ZIP package organizes README.md alongside images/ and assets/ folders and rewrites image references to clean relative paths automatically.",
  },
  {
    question: "Can I publish directly without overwriting my existing README by mistake?",
    answer:
      "Yes. Direct publishing checks whether your <username>/<username> repository exists, allows creating it as a public repository if missing, and requires explicit confirmation before overwriting an existing README.md file.",
  },
];

export default function GithubReadmeGeneratorPublicPage() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  const [selectedTemplateId, setSelectedTemplateId] =
    useState<GithubReadmeTemplateId>("shady-creation-backend");
  const [sampleHandle, setSampleHandle] = useState<string>("octocat");
  const [debouncedHandle, setDebouncedHandle] = useState<string>("octocat");
  const [previewMode, setPreviewMode] = useState<"rendered" | "markdown">("rendered");
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedHandle(sampleHandle);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [sampleHandle]);

  const studioHref = isAuthenticated || !REQUIRE_AUTH ? "/github-readme" : "/login";

  const selectedTemplate =
    README_TEMPLATES.find((tpl) => tpl.id === selectedTemplateId) || README_TEMPLATES[0];

  const featuredExamples = useMemo(
    () =>
      FEATURED_EXAMPLE_IDS.map((id) => README_TEMPLATES.find((t) => t.id === id)).filter(
        (item): item is NonNullable<typeof item> => Boolean(item),
      ),
    [],
  );

  const compiledMarkdown = useMemo(() => {
    const cleanHandle =
      debouncedHandle
        .trim()
        .replace(/^@/, "")
        .replace(/[^a-zA-Z0-9-]/g, "") || "octocat";
    const preset = getTemplatePreset(selectedTemplate.id, cleanHandle);
    const sections = getDefaultSections(selectedTemplate.id);
    const doc: Partial<GithubReadme> = {
      ...preset,
      template: selectedTemplate.id,
      sections,
    };
    return compileReadmeToMarkdown(doc);
  }, [debouncedHandle, selectedTemplate.id]);

  return (
    <>
      <PageSeo
        title={`GitHub Profile README Generator — ${README_TEMPLATES.length} Templates & Live Markdown Studio | ResumeBuddy`}
        description={`Build standout GitHub Profile READMEs across ${README_TEMPLATES.length} templates with live GitHub Markdown preview, drag-and-drop section ordering, ZIP asset packaging, and direct repository publishing.`}
        path="/github-readme-generator"
        image="/blog/github-readme-checklist.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "GitHub README Generator", path: "/github-readme-generator" },
        ]}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "ResumeBuddy GitHub Profile README Generator",
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Web",
            description:
              `Visual GitHub Profile README generator and Markdown builder with ${README_TEMPLATES.length} curated developer templates, editable visual objects, ZIP export, and direct GitHub API publishing.`,
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: README_GENERATOR_FAQS.map((item) => ({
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

      {/* 1. Hero Section */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-14">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            <GitBranch className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            GitHub Profile README &amp; Markdown Studio
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance">
            Generate a clean GitHub Profile README and publish straight to GitHub
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed text-pretty">
            Choose from {README_TEMPLATES.length} developer templates, drag sections into order alongside a live GitHub-compatible Markdown preview, validate links and syntax, download a packaged ZIP, or commit directly to your profile repo.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="w-full sm:w-auto rounded-xl px-6 font-semibold">
              <Link to={studioHref} className="inline-flex items-center justify-center gap-2">
                <span>Open README Generator</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto rounded-xl px-6">
              <a href="#live-readme-preview">Try Live Markdown Preview</a>
            </Button>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            Includes copyable Markdown, relative-path ZIP exports, and confirmation before updating existing profile repos.
          </p>
        </div>
      </section>

      {/* 2. What is a GitHub Profile README */}
      <section className="border-t border-border/70 bg-muted/20 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block">
              Profile Convention
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              What is a GitHub Profile README?
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              When you create a public repository whose name matches your exact GitHub handle (for example,{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">username/username</code>
              ), GitHub automatically showcases its root{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">README.md</code> above your pinned repositories.
            </p>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Recruiters, hiring managers, and open-source collaborators inspect that banner first—turning raw profile pages into structured introductions with architecture focus, core languages, contact links, and recent contributions.
            </p>
          </div>

          <div className="lg:col-span-6 rounded-3xl border border-border/80 bg-card p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border/70 pb-3 text-xs">
              <span className="font-mono font-semibold text-foreground flex items-center gap-2">
                <Terminal className="h-4 w-4 text-primary" aria-hidden />
                github.com/&lt;your-handle&gt;/&lt;your-handle&gt;
              </span>
              <Badge variant="outline" className="text-[11px] font-mono">
                Public Special Repo
              </Badge>
            </div>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span>
                  <strong className="text-foreground">Appears above pinned repos:</strong> First impression for technical reviewers visiting your GitHub URL.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span>
                  <strong className="text-foreground">GitHub-safe Markdown &amp; HTML:</strong> Combines clean headings, shields.io badges, tables, SVG stat cards, and aligned HTML tags supported by GitHub.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span>
                  <strong className="text-foreground">Zero hand-coded formatting pain:</strong> Configure blocks visually without fighting broken Markdown table columns or badge URLs.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 3. How the Generator Works */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-1.5">
              End-to-End Studio Flow
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              How the GitHub README Generator works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              Move from template selection to validated Markdown and repository publishing in one focused workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Pick template or AI draft",
                detail: `Start from ${README_TEMPLATES.length} built-in developer templates, generate an AI draft, start blank, or import existing Markdown.`,
              },
              {
                step: "02",
                title: "Reorder & customize blocks",
                detail: "Drag sections into order, edit profile bio, skills, and stats widgets with live split Markdown rendering.",
              },
              {
                step: "03",
                title: "Validate before export",
                detail: "Run automated checks for Markdown syntax, missing content, broken image URLs, and GitHub HTML compatibility.",
              },
              {
                step: "04",
                title: "Export ZIP or publish live",
                detail: "Copy Markdown, download README.md with relative images/ and assets/ folders, or commit directly to GitHub.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-border/80 bg-card p-6 space-y-2.5"
              >
                <span className="font-mono text-xs font-bold text-primary">{item.step}</span>
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4 & 5. Feature Overview + Customization Options */}
      <section className="border-t border-border/70 bg-muted/20 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <Layers className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">{README_TEMPLATES.length} Curated Templates</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Covers Reference Replicas (Shady Creation, Anandhan Noir, Kkyago Manga, Mohabbat Tokyo Ghoul, Edson Persona 5) and Creative Studios (Data-Wave AI, Void Linux Rice, Gruvbox Eva Telemetry, Crimson Code Matrix, and Pixel Skull).
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <Sparkles className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">Visual Editor &amp; AI Assistant</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Edit sections cleanly alongside live preview, switch templates anytime, or refine intros and project bullets with the built-in AI assistant.
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">Export &amp; GitHub Validation</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Catches unbalanced fences, malformed links, unsupported inline scripts/CSS, and unverified uploaded asset references before you export.
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <FileArchive className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">Organized ZIP Packaging</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Packages <code className="text-foreground">README.md</code> alongside <code className="text-foreground">images/</code> and <code className="text-foreground">assets/</code> directories and rewrites local asset references cleanly.
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <GitPullRequest className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">Direct GitHub Publishing</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Detects your GitHub username, checks whether <code className="text-foreground">username/username</code> exists, creates it if needed, and asks confirmation before overwriting.
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <Palette className="h-5 w-5 text-primary" aria-hidden />
              <h2 className="text-lg font-semibold text-foreground">Granular Visual Controls</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Toggle individual cards (Stats, Streak, Top Languages, Trophies, Activity Graph), drag section order, and customize headers, shields, and accent colors.
              </p>
            </div>
          </div>

          {/* Available Customization Matrix */}
          <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Available Customization Options</h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Configure these styling and widget settings visually inside the studio properties panel:
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3 text-xs">
              <div className="space-y-2">
                <span className="font-semibold text-foreground block">9 GitHub Stats Card Themes</span>
                <div className="flex flex-wrap gap-1.5">
                  {STATS_THEMES.map((theme) => (
                    <Badge key={theme} variant="secondary" className="text-[11px]">
                      {theme}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <span className="font-semibold text-foreground block">Header &amp; Banner Styles</span>
                <div className="flex flex-wrap gap-1.5">
                  {HEADER_STYLES.map((style) => (
                    <Badge key={style} variant="outline" className="capitalize text-[11px]">
                      {style}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <span className="font-semibold text-foreground block">Shields.io Badge Styles</span>
                <div className="flex flex-wrap gap-1.5">
                  {BADGE_STYLES.map((style) => (
                    <Badge key={style} variant="outline" className="font-mono text-[11px]">
                      {style}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 & 7. Live Markdown Preview + Example README Previews */}
      <section id="live-readme-preview" className="py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-1.5">
                Powered by the Real README Compiler
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                Live GitHub Markdown preview &amp; template examples
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground max-w-2xl">
                Pick any example preset below or type a GitHub handle to inspect the live GitHub-compatible Markdown output and copy or download <code className="text-foreground">README.md</code> directly.
              </p>
            </div>
            <Button asChild size="sm" className="rounded-xl w-fit shrink-0 font-semibold">
              <Link to={studioHref} className="inline-flex items-center gap-1.5">
                <span>Customize in Full Studio</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Button>
          </div>

          {/* Example Cards Grid (click to load into Live Preview) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredExamples.map((tpl) => {
              const active = tpl.id === selectedTemplate.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  aria-pressed={active}
                  className={`text-left rounded-2xl border p-5 transition-all cursor-pointer space-y-2.5 ${
                    active
                      ? "border-primary bg-primary/5 ring-1 ring-primary/25 shadow-xs"
                      : "border-border/80 bg-card hover:border-foreground/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-foreground">{tpl.name}</span>
                    {tpl.badge && (
                      <Badge variant={active ? "default" : "secondary"} className="text-[11px] shrink-0">
                        {tpl.badge}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {tpl.description}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {(tpl.tags || []).slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Sandbox Controls + Preview Pane */}
          <div className="rounded-3xl border border-border/80 bg-card shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-muted/35 px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="preview-github-username" className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span>GitHub Handle:</span>
                  <Input
                    id="preview-github-username"
                    name="githubUsername"
                    value={sampleHandle}
                    onChange={(e) => setSampleHandle(e.target.value)}
                    placeholder="octocat"
                    aria-label="Preview GitHub username"
                    className="h-8 w-36 text-xs font-mono bg-background"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Markdown preview display mode">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("rendered")}
                    aria-pressed={previewMode === "rendered"}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      previewMode === "rendered"
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden />
                    <span>Rendered</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("markdown")}
                    aria-pressed={previewMode === "markdown"}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      previewMode === "markdown"
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" aria-hidden />
                    <span>Raw Markdown</span>
                  </button>
                </div>
              </div>

              {previewMode === "rendered" && (
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewTheme((t) => (t === "dark" ? "light" : "dark"))}
                    className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    Preview Theme: {previewTheme === "dark" ? "Dark" : "Light"}
                  </button>
                </div>
              )}
            </div>

            {previewMode === "rendered" ? (
              <div aria-hidden="true" className="max-h-[600px] overflow-y-auto">
                <ReadmeMarkdownPreview
                  markdown={compiledMarkdown}
                  title={`${selectedTemplate.name} · README.md`}
                  theme={previewTheme}
                  showToolbar
                />
              </div>
            ) : (
              <div className="bg-[#0d1117] text-[#e6edf3] p-4 sm:p-6 max-h-[600px] overflow-auto">
                <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
                  <code>{compiledMarkdown}</code>
                </pre>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. How to Use the Generated README on GitHub */}
      <section className="border-t border-border/70 bg-muted/20 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-1.5">
              Deployment Guide
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              How to publish your generated README on GitHub
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-foreground">Option A — One-Click API Publishing</h3>
                <Badge variant="secondary" className="text-[11px]">Built-in</Badge>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                <li>Open <strong className="text-foreground">Export &amp; Publish</strong> inside the README Editor.</li>
                <li>Enter your GitHub handle and token to check if your <code className="text-foreground">username/username</code> repo exists.</li>
                <li>Create the public profile repository automatically if missing, or confirm overwrite if an existing README.md is present.</li>
                <li>Commit the updated <code className="text-foreground">README.md</code> directly via GitHub API.</li>
              </ol>
            </div>

            <div className="rounded-2xl border border-border/80 bg-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-foreground">Option B — Manual Upload or Git Push</h3>
                <Badge variant="outline" className="text-[11px]">ZIP / Markdown</Badge>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                <li>Create a new <strong className="text-foreground">public</strong> repository on GitHub matching your exact username.</li>
                <li>Copy Markdown or download the <code className="text-foreground">README.md</code> / ZIP bundle (preserving <code className="text-foreground">images/</code> and <code className="text-foreground">assets/</code> paths).</li>
                <li>Push or commit <code className="text-foreground">README.md</code> (and any exported folders) to the <code className="text-foreground">main</code> branch.</li>
                <li>Visit your GitHub profile page to confirm badges, widgets, and images render cleanly.</li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQs + Internal Links */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center mb-10">
            <BookOpen className="h-5 w-5 text-primary mx-auto mb-2" aria-hidden />
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              GitHub README Generator Questions
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Details on special profile repositories, Markdown compatibility, ZIP packaging, and direct publishing.
            </p>
          </div>
          <FaqAccordion items={README_GENERATOR_FAQS} />

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-xs">
            <Link to="/portfolio-builder" className="text-primary hover:underline font-medium">
              Build a matching Developer Portfolio →
            </Link>
            <Link to="/portfolio-templates" className="text-primary hover:underline font-medium">
              Browse Portfolio Templates →
            </Link>
            <Link to="/ai-resume-builder" className="text-primary hover:underline font-medium">
              Create an ATS-Safe Resume →
            </Link>
            <Link to="/ats-resume-checker" className="text-primary hover:underline font-medium">
              Audit Resume with 17-Check ATS Scanner →
            </Link>
          </div>
        </div>
      </section>

      {/* 10. CTA */}
      <LandingCta />
    </>
  );
}
