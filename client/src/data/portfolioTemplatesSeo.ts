import type { PublicFaqItem } from "@/components/seo/FaqAccordion";
import type { PortfolioTemplateId } from "@/types/portfolio";

export interface PortfolioTemplateSeoProfile {
  id: PortfolioTemplateId;
  slug: string;
  name: string;
  seoTitle: string;
  seoDescription: string;
  tagline: string;
  overview: string;
  visualSystem: string;
  bestFor: string;
  defaultTheme: "light" | "dark";
  defaultColor: string;
  exportNote: string;
}

export const PORTFOLIO_TEMPLATES_SEO: Record<string, PortfolioTemplateSeoProfile> = {
  editorial: {
    id: "editorial",
    slug: "editorial",
    name: "Kinetic Editorial",
    seoTitle: "Kinetic Editorial Portfolio Template — 3D Lanyard & Presentation Deck | ResumeBuddy",
    seoDescription:
      "Preview the Kinetic Editorial developer portfolio template with interactive swinging 3D lanyard badge, paper-fold headings, and crimson linen spreads. Export React or static HTML.",
    tagline: "High-fashion magazine deck with interactive 3D lanyard badge and cutout portrait spreads",
    overview:
      "Kinetic Editorial arranges your engineering career like a curated print monograph. Linen & crimson spreads alternate cleanly across intro, skills, polaroid-framed project showcases, experience highlights, and closing testimonials.",
    visualSystem: "Crimson (#8B151B) & warm linen canvas with vector script accents, fold-reveal headings, and optional 3D badge interaction.",
    bestFor: "Design Engineers, Creative Technologists, Frontend Architects, Product Leads",
    defaultTheme: "light",
    defaultColor: "#8B151B",
    exportNote: "Supports full React + Vite source bundle export (preserving interactive components) and standalone static HTML packaging.",
  },
  spotlight: {
    id: "spotlight",
    slug: "spotlight",
    name: "Spotlight",
    seoTitle: "Spotlight Developer Portfolio Template — Architectural Grid & Expertise Tree | ResumeBuddy",
    seoDescription:
      "Preview the Spotlight portfolio template featuring a portrait halo, dynamic typewriter headline, connected expertise tree, and featured engineering case studies.",
    tagline: "Crisp architectural grid pairing an obsidian-and-crimson portrait halo with a connected expertise tree",
    overview:
      "Spotlight opens with an immediate focal hero: portrait halo lighting, typewriter role statement, and dual CTAs anchored above structured technical skill branches and featured case study cards.",
    visualSystem: "Obsidian dark or crisp studio light canvas anchored by ruby crimson (#e3141f) borders and SVG tree connectors.",
    bestFor: "Full-Stack Engineers, Technical Founders, Staff Engineers, Solutions Architects",
    defaultTheme: "light",
    defaultColor: "#e3141f",
    exportNote: "Exports with responsive light/dark support, configurable typewriter pacing, and clean React or static builds.",
  },
  poster: {
    id: "poster",
    slug: "poster",
    name: "Poster Brutalist",
    seoTitle: "Poster Brutalist Portfolio Template — Bold Display Typography & Marquee | ResumeBuddy",
    seoDescription:
      "Preview the Poster Brutalist portfolio theme with full-viewport display type, infinite marquee ticker, and staggered project cards.",
    tagline: "High-contrast Swiss/brutalist poster layout with oversized watermark initials and marquee ribbon",
    overview:
      "Poster Brutalist treats your personal website as an exhibition broadside. Oversized viewport typography, customizable ticker ribbons, and staggered asymmetric project cards foreground bold craft without template bloat.",
    visualSystem: "High-contrast monochrome typography accented with vibrant crimson highlights (#e11d2a) and configurable brutalist borders.",
    bestFor: "UI/Creative Engineers, Independent Studios, Brand Technologists, Visual Developers",
    defaultTheme: "dark",
    defaultColor: "#e11d2a",
    exportNote: "Customizable marquee copy, border styles, and watermark contrast carry over cleanly into static HTML and React exports.",
  },
  doodle: {
    id: "doodle",
    slug: "doodle",
    name: "Doodle Scrapbook",
    seoTitle: "Doodle Scrapbook Portfolio Template — Handcrafted Notebook Atelier | ResumeBuddy",
    seoDescription:
      "Preview the Doodle Scrapbook developer portfolio featuring ballpoint ink illustrations, slate-and-parchment spreads, device mockups, and scannable links.",
    tagline: "Handmade atelier layout blending matte slate canvas, warm parchment notes, and ink sketch annotations",
    overview:
      "Doodle Scrapbook stands out immediately from standardized Bootstrap grids by framing your experience timeline, mobile app mockups, and skill clusters inside tactile sketchbook spreads.",
    visualSystem: "Matte slate and textured cream parchment spreads paired with Playfair serif headings and indigo ballpoint ink highlights (#5A65B8).",
    bestFor: "Product Designers, UI/UX Engineers, Mobile Developers, Creative Coders",
    defaultTheme: "dark",
    defaultColor: "#5A65B8",
    exportNote: "Includes dedicated Doodle exporter bundling bespoke hand-drawn vector annotations and responsive layouts.",
  },
  minimal: {
    id: "minimal",
    slug: "minimal",
    name: "One-Page Résumé",
    seoTitle: "One-Page Minimalist Portfolio Template — Executive Scannability | ResumeBuddy",
    seoDescription:
      "Preview the Minimalist One-Page developer portfolio template built for fast hiring-manager scanning, clear employment history, and concise project summaries.",
    tagline: "Quiet single-column executive layout built for instant hiring manager and recruiter clarity",
    overview:
      "When hiring managers spend less than thirty seconds evaluating a link in your resume header, One-Page Minimal puts your bio, core stack, roles, education, and repositories front and center with zero animation clutter.",
    visualSystem: "Generous vertical whitespace, clean hairline rules, strict reading measure, and selectable light/dark surface tokens.",
    bestFor: "Backend Engineers, Engineering Managers, Product Managers, Technical Writers",
    defaultTheme: "light",
    defaultColor: "#10b981",
    exportNote: "Fastest static load footprint; exports cleanly to single-column React or static HTML for GitHub Pages.",
  },
  devport: {
    id: "devport",
    slug: "devport",
    name: "DevPort Cosmic",
    seoTitle: "DevPort Cosmic Portfolio Template — Dark Space UI & Orbital Badges | ResumeBuddy",
    seoDescription:
      "Preview the DevPort Cosmic dark-mode developer portfolio template featuring orbital avatar halo, glowing typography, tech badge matrix, and project showcase.",
    tagline: "Dark cosmic canvas with orbital avatar framing, glowing headers, and structured tech badges",
    overview:
      "DevPort Cosmic balances modern dark-mode polish with practical engineering layout: orbital profile framing up top, clean competency grouping across Frontend/Backend/DevOps, and prominent repo links.",
    visualSystem: "Deep midnight navy canvas (#050814) with cyan radial lighting (#06b6d4) and translucent card surfaces.",
    bestFor: "Full-Stack Developers, Cloud/DevOps Engineers, Open-Source Maintainers",
    defaultTheme: "dark",
    defaultColor: "#06b6d4",
    exportNote: "Supports accent recoloring across 8 presets or any custom hex value with live theme switching.",
  },
  creative: {
    id: "creative",
    slug: "creative",
    name: "Modern 3D",
    seoTitle: "Modern 3D Portfolio Template — Midnight Indigo & Glassmorphic Cards | ResumeBuddy",
    seoDescription:
      "Preview the Modern 3D developer portfolio template with midnight indigo radial lighting, glassmorphic project cards, and interactive skill displays.",
    tagline: "Midnight indigo spotlight layout pairing translucent glass cards with electric accent glows",
    overview:
      "Modern 3D highlights key career metrics, flagship product engineering, and cross-functional work experience inside layered indigo surfaces designed for SaaS and product-focused engineers.",
    visualSystem: "Deep indigo surfaces illuminated by electric purple gradients (#8b5cf6) and frosted border translucency.",
    bestFor: "Product Engineers, AI/ML Builders, SaaS Developers, Startup Generalists",
    defaultTheme: "dark",
    defaultColor: "#8b5cf6",
    exportNote: "Preserves backdrop blur and radial accent tokens in both hosted /p/slug pages and ZIP exports.",
  },
  developer: {
    id: "developer",
    slug: "developer",
    name: "Terminal CLI",
    seoTitle: "Terminal CLI Developer Portfolio Template — Code-First Interface | ResumeBuddy",
    seoDescription:
      "Preview the Terminal CLI developer portfolio template styled around shell prompts, JSON career metadata, monospace headings, and GitHub repo cards.",
    tagline: "Command-line inspired layout rendering profile specs, skills, and repositories in clean monospace",
    overview:
      "Terminal CLI speaks directly to technical reviewers by modeling your introduction like a clean bash session alongside scannable project cards, architecture tags, and chronological experience blocks.",
    visualSystem: "GitHub-dark inspired canvas (#0d1117) paired with amber/emerald CLI prompt chrome and JetBrains/Fira monospace type.",
    bestFor: "Systems Engineers, Infrastructure/SREs, Security Engineers, CLI & Tooling Authors",
    defaultTheme: "dark",
    defaultColor: "#f59e0b",
    exportNote: "Supports JetBrains Mono and Fira Code font pairings across React and static HTML downloads.",
  },
};

export const PORTFOLIO_EXTRACTION_SECTIONS = [
  {
    key: "skills",
    title: "Skills & Tech Stack",
    sourceField: "Resume skills lists, tools, languages & frameworks",
    description:
      "Categorizes your technologies (Frontend, Backend, Database, DevOps) and renders them as badges, pills, proficiency bars, or grouped trees depending on your active template.",
  },
  {
    key: "experience",
    title: "Work Experience",
    sourceField: "Roles, companies, employment dates & bullet points",
    description:
      "Formats chronological positions with company metadata, role durations, location tags, and structured accomplishment bullets that double as recruiter proof.",
  },
  {
    key: "projects",
    title: "Projects & Case Studies",
    sourceField: "Project titles, tech stack tags, GitHub repos & live URLs",
    description:
      "Showcases flagship builds with clickable repository and demo links, optional project thumbnails, featured toggles, and staggered or grid cards.",
  },
  {
    key: "education",
    title: "Education",
    sourceField: "Universities, degrees, majors & graduation ranges",
    description:
      "Presents academic credentials clearly in dedicated sections without pushing technical projects off the initial viewport.",
  },
  {
    key: "certifications",
    title: "Certifications & Achievements",
    sourceField: "Certifications, issuers, issue dates & role impact highlights",
    description:
      "Surfaces verified credentials with verification URLs alongside key measurable career achievements extracted from your resume bullet highlights.",
  },
] as const;

export const PORTFOLIO_BUILDER_FAQS: PublicFaqItem[] = [
  {
    question: "How does generating a portfolio from a resume work?",
    answer:
      "You can pick any saved resume in your account, upload a PDF or DOCX resume file, or start blank. Gemini AI extracts your contact details, bio, categorized skills, experience history, projects, education, and certifications directly into your editable portfolio draft.",
  },
  {
    question: "How many portfolio templates are currently included?",
    answer:
      "There are 8 registered portfolio themes available right now: Kinetic Editorial, Spotlight, Poster Brutalist, Doodle Scrapbook, One-Page Résumé, DevPort Cosmic, Modern 3D, and Terminal CLI. You can switch between any of them without re-entering your content.",
  },
  {
    question: "What customization options are available in the portfolio editor?",
    answer:
      "Inside the editor you can switch Light/Dark/System modes, pick color presets or validate custom hex accents, select from approved typography families (Inter, Roboto, Merriweather, Playfair, JetBrains, Geist, Fira), configure template-specific visual effects, and reorder or hide individual sections.",
  },
  {
    question: "Can I preview mobile and desktop layouts before publishing?",
    answer:
      "Yes. Both our public template gallery and the full Portfolio Editor include live Desktop, Tablet, and Mobile viewport toggles plus a standalone full-screen preview window.",
  },
  {
    question: "How can I publish or export my finished portfolio?",
    answer:
      "You can publish immediately to a custom hosted /p/your-slug URL with configurable SEO title and meta description, or export your portfolio as a React + Vite source code ZIP or a pre-built static HTML website ZIP ready for Vercel, Netlify, or GitHub Pages.",
  },
];
