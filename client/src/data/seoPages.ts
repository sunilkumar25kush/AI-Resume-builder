export interface FeatureLandingSpec {
  slug: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaAppHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  highlights: { title: string; description: string }[];
  workflowSteps: { step: string; title: string; detail: string }[];
  relatedLinks: { label: string; to: string }[];
}

export const FEATURE_PAGES: Record<string, FeatureLandingSpec> = {
  "ai-resume-builder": {
    slug: "/ai-resume-builder",
    seoTitle: "AI Resume Builder — Parse, Edit & Export ATS Resumes | ResumeBuddy",
    seoDescription:
      "Build or import an ATS-friendly technical resume. Upload PDF or DOCX, customize 10 templates with live A4 preview, and export clean PDF or Word documents.",
    eyebrow: "AI Resume Builder",
    headline: "Build an ATS-ready technical resume in minutes",
    subheadline:
      "Upload an existing PDF or DOCX, start from scratch, or follow the guided 8-step AI Resume Wizard while keeping every fact accurate.",
    primaryCtaLabel: "Launch Resume Builder",
    primaryCtaAppHref: "/resumes/new",
    secondaryCtaLabel: "Browse Resume Templates",
    secondaryCtaHref: "/resume-templates",
    highlights: [
      {
        title: "3 Unified Entry Paths",
        description: "Upload & review PDF/DOCX files, start from a clean blank sheet, or tailor directly to a job posting.",
      },
      {
        title: "10 Print-Ready Templates",
        description: "Switch freely between Classic ATS Executive, Compact Fresher ATS, Dense Analyst Serif, and modern layouts.",
      },
      {
        title: "Truth-Preserving Edits",
        description: "Version history snapshots and manual review ensure your dates, employers, and metrics never drift.",
      },
      {
        title: "Multi-Format Export",
        description: "Download server-rendered A4 PDFs, editable Microsoft Word (.docx), or clean JSON backups.",
      },
    ],
    workflowSteps: [
      { step: "01", title: "Import or start fresh", detail: "Parse PDF/DOCX automatically or begin with an empty structured draft." },
      { step: "02", title: "Pick an ATS-safe layout", detail: "Customize fonts, spacing, accent color, and section order with real-time preview." },
      { step: "03", title: "Check & export", detail: "Verify parser readability with our 17-check ATS audit and export clean PDF or DOCX." },
    ],
    relatedLinks: [
      { label: "Check your resume's ATS score", to: "/ats-resume-checker" },
      { label: "Explore all 10 resume templates", to: "/resume-templates" },
      { label: "Tailor bullets with AI Optimizer", to: "/ai-resume-optimizer" },
    ],
  },

  "ats-resume-checker": {
    slug: "/ats-resume-checker",
    seoTitle: "Free ATS Resume Checker — 17-Point Screening Audit | ResumeBuddy",
    seoDescription:
      "Upload your PDF or DOCX resume for an instant, deterministic ATS compatibility check across 17 Impact, Brevity, Style, and Parsing criteria — no job description required.",
    eyebrow: "ATS Resume Checker",
    headline: "See exactly how recruiters and ATS parsers score your resume",
    subheadline:
      "Run 17 deterministic recruiter and ATS checks across Impact, Brevity, Style, and Structure—plus line-by-line AI rewrites and one-click AutoFix.",
    primaryCtaLabel: "Scan Your Resume Now",
    primaryCtaAppHref: "/ats-check",
    secondaryCtaLabel: "Browse ATS Templates",
    secondaryCtaHref: "/resume-templates",
    highlights: [
      {
        title: "Weighted 100-Point Rubric",
        description: "Measures Impact (37 pts), Brevity (21 pts), Style (22 pts), and Sections & ATS Parsing (20 pts).",
      },
      {
        title: "Spectrum Standing Scale",
        description: "Pinpoints where your resume stands today versus your recoverable potential score.",
      },
      {
        title: "Flagged Line Highlights",
        description: "Highlights weak opening verbs, missing metrics, personal pronouns, and chunky paragraphs directly on your resume.",
      },
      {
        title: "Line Rewrite & AutoFix",
        description: "Rewrite individual bullets or apply a whole-resume AutoFix into a single-column ATS template.",
      },
    ],
    workflowSteps: [
      { step: "01", title: "Upload your PDF or DOCX", detail: "Instant text extraction and section parsing with zero job description required." },
      { step: "02", title: "Inspect flagged checks", detail: "Review What's Working (10/10) and prioritized What to Fix items sorted by point impact." },
      { step: "03", title: "Rewrite & verify live", detail: "Apply targeted bullet rewrites or switch templates and watch your score update immediately." },
    ],
    relatedLinks: [
      { label: "Optimize against a job description", to: "/ai-resume-optimizer" },
      { label: "View ATS-safe resume templates", to: "/resume-templates" },
      { label: "Build a new resume from scratch", to: "/ai-resume-builder" },
    ],
  },

  "ai-resume-optimizer": {
    slug: "/ai-resume-optimizer",
    seoTitle: "AI Resume Optimizer — Job Description Match & Keyword Tailoring | ResumeBuddy",
    seoDescription:
      "Compare your resume against any job description. Spot missing technical skills, review before/after AI bullet suggestions, and recalculate your ATS match score.",
    eyebrow: "AI Resume Optimizer",
    headline: "Tailor your resume to every job description without inventing facts",
    subheadline:
      "Paste or select a saved job posting to uncover missing skills, compare original vs. suggested rewrites, and accept only edits grounded in your real experience.",
    primaryCtaLabel: "Open Resume Intelligence",
    primaryCtaAppHref: "/intelligence",
    secondaryCtaLabel: "Run Resume-Only ATS Check",
    secondaryCtaHref: "/ats-resume-checker",
    highlights: [
      {
        title: "Skill & Keyword Gap Audit",
        description: "Separates Job Match, Resume Quality, and Parsing Compatibility into transparent factor breakdowns.",
      },
      {
        title: "Before & After Approval",
        description: "Accept, reject, edit manually, or regenerate single suggestions without overwriting your entire resume.",
      },
      {
        title: "Anti-Fabrication Guardrails",
        description: "Flags unverified numbers or skills so you stay truthful during technical interviews.",
      },
      {
        title: "Instant Score Recalculation",
        description: "Preview how accepted changes lift your match score before opening the final editor.",
      },
    ],
    workflowSteps: [
      { step: "01", title: "Choose resume & target role", detail: "Select a saved resume or upload a new file, then add your target job description." },
      { step: "02", title: "Review gap analysis", detail: "Identify matched skills, missing keywords, and section-by-section relevance scores." },
      { step: "03", title: "Approve & apply edits", detail: "Cherry-pick improvements, recalculate your ATS score, and export your tailored draft." },
    ],
    relatedLinks: [
      { label: "Check general resume ATS readiness", to: "/ats-resume-checker" },
      { label: "Build your developer portfolio", to: "/portfolio-builder" },
      { label: "Compare resume templates", to: "/resume-templates" },
    ],
  },

  "portfolio-builder": {
    slug: "/portfolio-builder",
    seoTitle: "Developer Portfolio Builder — Resume to Live Website | ResumeBuddy",
    seoDescription:
      "Convert your resume into an interactive developer portfolio across 8 customizable themes. Publish to a custom /p/slug URL or export clean React and static HTML code.",
    eyebrow: "Developer Portfolio Builder",
    headline: "Turn your resume into a live developer portfolio website",
    subheadline:
      "Generate a responsive portfolio from your uploaded resume, customize sections and themes in real time, publish to /p/yourname, or export the source bundle.",
    primaryCtaLabel: "Create Your Portfolio",
    primaryCtaAppHref: "/portfolios",
    secondaryCtaLabel: "Preview All 8 Themes",
    secondaryCtaHref: "/portfolio-templates",
    highlights: [
      {
        title: "Resume-to-Site Extraction",
        description: "Automatically maps your projects, skills, bio, experience, and social links into live sections.",
      },
      {
        title: "8 Distinct Developer Themes",
        description: "Choose from Kinetic Editorial, Spotlight, Poster, Doodle Scrapbook, DevPort Cosmic, Developer IDE, Minimal, and Modern Creative.",
      },
      {
        title: "Built-in Portfolio SEO",
        description: "Configure custom /p/:slug URLs, SEO titles, meta descriptions, Open Graph previews, and Schema.org Person markup.",
      },
      {
        title: "Clean Code Export",
        description: "Download a ready-to-host static HTML or React + Vite bundle for GitHub Pages or Vercel.",
      },
    ],
    workflowSteps: [
      { step: "01", title: "Import from resume", detail: "Pick an existing resume or upload a PDF to populate your portfolio draft." },
      { step: "02", title: "Customize design & SEO", detail: "Switch templates, adjust theme colors/fonts, and set your custom public slug." },
      { step: "03", title: "Publish or export code", detail: "Go live at /p/your-slug or export clean source files with zero vendor lock-in." },
    ],
    relatedLinks: [
      { label: "Preview all 8 portfolio templates", to: "/portfolio-templates" },
      { label: "Generate your GitHub profile README", to: "/github-readme-generator" },
      { label: "Build an ATS resume first", to: "/ai-resume-builder" },
    ],
  },

  "github-readme-generator": {
    slug: "/github-readme-generator",
    seoTitle: "GitHub Profile README Generator — 17 Templates & Direct Publish | ResumeBuddy",
    seoDescription:
      "Design standout GitHub profile READMEs with 17 developer templates, live Markdown preview, SVG stat widgets, ZIP asset export, and direct GitHub repository publishing.",
    eyebrow: "GitHub README Generator",
    headline: "Craft a standout GitHub profile README and publish in one click",
    subheadline:
      "Choose from 17 curated templates, edit visually alongside live GitHub-compatible Markdown preview, validate links, export assets, or push straight to GitHub.",
    primaryCtaLabel: "Open README Studio",
    primaryCtaAppHref: "/github-readme",
    secondaryCtaLabel: "Build a Portfolio Site",
    secondaryCtaHref: "/portfolio-builder",
    highlights: [
      {
        title: "17 Curated Developer Themes",
        description: "Includes Developer Tech Stack, Modern Dashboard, Minimal Aesthetic, Anime, Cyber Gothic, AI/ML, and Open Source presets.",
      },
      {
        title: "Live Split Preview & Drag Reorder",
        description: "Edit sections visually while checking real GitHub-compatible Markdown output side by side.",
      },
      {
        title: "Export Validation & ZIP Packaging",
        description: "Validates Markdown syntax and image references, packaging README.md with relative images/ and assets/ folders.",
      },
      {
        title: "Direct GitHub API Publishing",
        description: "Connect your GitHub account, auto-detect or create your username/username repo, and commit README updates safely.",
      },
    ],
    workflowSteps: [
      { step: "01", title: "Pick a template or use AI", detail: "Start from 17 templates, generate with AI, or import existing Markdown." },
      { step: "02", title: "Customize badges & stats", detail: "Reorder sections, configure tech badges, and validate all external links." },
      { step: "03", title: "Download ZIP or publish", detail: "Copy Markdown, export a packaged ZIP, or publish directly to your GitHub profile repo." },
    ],
    relatedLinks: [
      { label: "Build a live developer portfolio", to: "/portfolio-builder" },
      { label: "Explore 8 portfolio templates", to: "/portfolio-templates" },
      { label: "Audit your resume for ATS", to: "/ats-resume-checker" },
    ],
  },
};
