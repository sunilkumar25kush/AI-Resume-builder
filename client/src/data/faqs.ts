export interface FaqItem {
  question: string;
  answer: string;
}

export interface CategorizedFaqGroup {
  id: string;
  category: string;
  description: string;
  items: FaqItem[];
}

export const LANDING_FAQS: FaqItem[] = [
  {
    question: "How accurate is the deterministic ATS scoring algorithm?",
    answer:
      "Our parser evaluates section hierarchy, contact completeness, measurable impact metrics, bullet brevity, style quality, and job keyword coverage across 17 weighted checks. Because scoring rules run deterministically alongside optional job-description comparison, scores stay reproducible and explainable.",
  },
  {
    question: "Can I export my developer portfolio to raw code?",
    answer:
      "Yes. Every portfolio can be published to an instant public URL (/p/your-slug) or exported as a React + Vite source bundle or pre-built static HTML archive with zero vendor lock-in.",
  },
  {
    question: "What file formats can I download for my resumes?",
    answer:
      "You can export clean vector A4 PDF documents as well as editable Microsoft Word (.docx) files and JSON career backups, including a Single-Column ATS PDF export option.",
  },
  {
    question: "Do you sell or share my resume data with recruiters or third parties?",
    answer:
      "No. Your resumes, contact details, career history, and draft portfolios remain private to your account. We do not sell candidate data to third parties or share drafts publicly unless you publish a portfolio URL.",
  },
  {
    question: "How does the AI tailor my resume to specific job descriptions?",
    answer:
      "When you paste a job description or select a saved posting, the optimizer extracts technical skills, role requirements, and missing keywords, then proposes diff-based bullet and summary rewrites grounded strictly in your actual career records.",
  },
  {
    question: "Can I use a custom URL slug for my portfolio?",
    answer:
      "Yes. You can claim an alphanumeric URL handle such as /p/yourname inside Publish Settings, toggle public visibility anytime, and configure SEO title and meta description tags.",
  },
  {
    question: "What is included in the Open Access Free Plan?",
    answer:
      "Because billing tiers are not currently enabled, every user receives free access to all 10 resume templates, PDF/DOCX exports, deterministic ATS audits, AI optimization, 8 portfolio templates, and the GitHub README generator under standard API rate limits.",
  },
  {
    question: "How does live portfolio hosting work?",
    answer:
      "Published portfolios become accessible immediately at /p/your-slug with isolated theme styling, responsive desktop/mobile rendering, and configurable SEO metadata.",
  },
];

export const CATEGORIZED_FAQS: CategorizedFaqGroup[] = [
  {
    id: "resume-builder",
    category: "Resume Builder",
    description: "Creating, importing, editing, and organizing structured resumes.",
    items: [
      {
        question: "How can I start building a resume?",
        answer:
          "Click Create New Resume to choose between uploading an existing PDF or DOCX file (up to 10 MB), starting cleanly from scratch across all 10 templates, or tailoring directly to a pasted job description. You can also launch the 8-step AI Resume Wizard.",
      },
      {
        question: "Can I edit typography, spacing, and section order?",
        answer:
          "Yes. Customization Studio lets you adjust base font size, line height, entry spacing, accent colors, section ordering, and heading formatting while seeing changes instantly in the live A4 preview.",
      },
      {
        question: "Does ResumeBuddy save previous versions of my resume?",
        answer:
          "Yes. Your workspace maintains saved resume revisions so you can compare edits, restore earlier snapshots, or duplicate resumes for separate job tracks.",
      },
    ],
  },
  {
    id: "ats-checker",
    category: "ATS Checker",
    description: "Deterministic 17-check scoring, formatting diagnostics, and score scale.",
    items: [
      {
        question: "Can I run an ATS check without pasting a job description?",
        answer:
          "Yes. Our standalone ATS Check workspace evaluates any uploaded PDF/DOCX or saved resume across 17 weighted checks spanning Impact (37 pts), Brevity (21 pts), Style (22 pts), and Sections & ATS Parsing (20 pts) with or without a JD.",
      },
      {
        question: "Does a high ATS score guarantee an interview?",
        answer:
          "No automated tool can guarantee employer screening passage. ResumeBuddy uses transparent, reproducible rules to uncover formatting traps, weak bullets, and keyword gaps so you can present accurate information clearly.",
      },
      {
        question: "What does the 'Now to Potential' scale show?",
        answer:
          "The full-spectrum bar compares your baseline score today against your achievable score after addressing flagged high-impact items inside your existing career facts.",
      },
    ],
  },
  {
    id: "ai-optimization",
    category: "AI Optimization",
    description: "Google Gemini bullet rewrites, JD matching, and truthfulness safeguards.",
    items: [
      {
        question: "Will AI invent fake metrics, employers, or skills on my resume?",
        answer:
          "No. AI prompts are strictly constrained not to fabricate employment dates, companies, certifications, or unverified tools. Every suggestion appears in a side-by-side comparison so you must Accept, Reject, or Edit before saving.",
      },
      {
        question: "How does Resume Intelligence connect ATS scoring and AI optimization?",
        answer:
          "Resume Intelligence combines resume selection, job description parsing, baseline ATS match breakdown, and per-section AI rewrite diffs in one connected workflow that recalculates after your edits.",
      },
    ],
  },
  {
    id: "portfolio-builder",
    category: "Portfolio Builder",
    description: "Converting resumes into hosted sites and downloadable bundles.",
    items: [
      {
        question: "How is a portfolio populated from my resume?",
        answer:
          "You can pick a saved resume or upload a PDF/DOCX file. Career extraction maps your name, headline, bio, social links, categorized skills, experience, projects, education, and certifications into editable portfolio tabs.",
      },
      {
        question: "Can I export my portfolio instead of relying on hosted URLs?",
        answer:
          "Yes. Use Export Portfolio Website to download either a complete React + Vite source ZIP or a pre-built static HTML/CSS/JS bundle ready for Vercel, Netlify, or GitHub Pages.",
      },
    ],
  },
  {
    id: "github-readme",
    category: "GitHub README Generator",
    description: "17 templates, Markdown validation, ZIP packaging, and direct commits.",
    items: [
      {
        question: "How does direct GitHub publishing work?",
        answer:
          "After connecting your GitHub handle and token in the Export & Publish modal, ResumeBuddy checks whether your special username/username repository exists, offers to create it if missing, and requires confirmation before overwriting an existing README.md.",
      },
      {
        question: "What gets checked before exporting Markdown or ZIP?",
        answer:
          "Pre-export validation inspects Markdown balance, missing profile sections, broken links, relative asset paths inside images/ and assets/, and unsupported browser CSS or scripts.",
      },
    ],
  },
  {
    id: "templates",
    category: "Templates",
    description: "Switching resume & portfolio themes and ATS-safe exports.",
    items: [
      {
        question: "Can I switch between the 10 resume templates without re-entering data?",
        answer:
          "Yes. Resume data is stored independently from template rendering. You can swap among all 10 resume templates (T1–T10) or switch among all 8 portfolio themes anytime.",
      },
      {
        question: "Which resume export option is safest for strict enterprise ATS portals?",
        answer:
          "Single-column templates like Classic ATS Executive (T3), Classic Rose Serif (T1), and Compact Fresher ATS (T8) preserve linear reading order cleanly, and every resume also supports Single-Column ATS PDF export.",
      },
    ],
  },
  {
    id: "account-billing",
    category: "Account & Billing",
    description: "Open Access plan rules, export policy, and API protection limits.",
    items: [
      {
        question: "Are PDF/DOCX exports or portfolio downloads locked behind a paywall?",
        answer:
          "No. Billing charges are disabled (Free Open Access Plan). Completed resumes, DOCX documents, ATS reports, portfolio ZIP exports, and README packages download cleanly without watermarks.",
      },
      {
        question: "Are there usage limits on uploads or AI requests?",
        answer:
          "Yes, technical safety bounds apply: resume uploads support PDF/DOCX files up to 10 MB, global API traffic allows 300 requests per 15 minutes, and AI-powered generation/optimization allows 20 requests per minute.",
      },
    ],
  },
  {
    id: "privacy-security",
    category: "Privacy & Security",
    description: "Authentication, private file handling, third-party APIs, and deletion.",
    items: [
      {
        question: "Are uploaded resume files publicly accessible by URL?",
        answer:
          "No. Uploaded PDF and DOCX resumes are parsed server-side inside your authenticated session and are never exposed as public static files.",
      },
      {
        question: "How can I delete my data or close my account?",
        answer:
          "You can delete individual resumes, job descriptions, portfolios, or GitHub READMEs directly in the workspace anytime, or email support@resumebuddy.app to request full account removal.",
      },
    ],
  },
];
