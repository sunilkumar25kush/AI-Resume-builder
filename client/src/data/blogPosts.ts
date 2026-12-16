export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  category: string;
  publishedAt: string;
  readingTime: string;
  author: string;
  sections: { heading: string; paragraphs: string[] }[];
  relatedCta: { label: string; to: string };
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-ats-parsers-score-developer-resumes",
    title: "How ATS Parsers Actually Score Developer Resumes (And What Triggers Rejections)",
    description:
      "Learn how modern Applicant Tracking Systems extract text, parse dates, and evaluate section hierarchy so your engineering resume never gets dropped before a human reads it.",
    category: "ATS Optimization",
    publishedAt: "2026-12-01",
    readingTime: "5 min read",
    author: "ResumeBuddy Editorial",
    sections: [
      {
        heading: "1. Text Extraction Comes Before Keyword Matching",
        paragraphs: [
          "Most engineering candidates assume ATS failures happen only because of missing keywords. In reality, parsers first convert your PDF or DOCX into plain structured text without visual styling.",
          "Multi-column tables, decorative icon fonts, progress skill bars, and contact info embedded in document headers often extract out of order—separating job titles from dates or hiding your email address completely.",
        ],
      },
      {
        heading: "2. Standard Section Headings & Reverse-Chronological Dates",
        paragraphs: [
          "Automated parsers map content into fields using standard headings like Summary, Experience, Projects, Education, and Skills. Creative labels like 'My Journey' can prevent parsers from indexing your work history.",
          "Include consistent Month Year start and end dates on every experience and education entry so total years of experience are computed accurately.",
        ],
      },
      {
        heading: "3. Calibrate Bullet Impact & Brevity",
        paragraphs: [
          "Once your resume clears structural parsing, human recruiters spend seconds scanning bullets. Opening each bullet with a strong action verb and quantifying scale (latency, throughput, users, or build count) consistently lifts callback rates.",
        ],
      },
    ],
    relatedCta: { label: "Scan your resume with our 17-check ATS Checker", to: "/ats-resume-checker" },
  },
  {
    slug: "resume-vs-developer-portfolio-what-engineers-need",
    title: "Resume vs. Developer Portfolio: What Engineering Hiring Managers Check First",
    description:
      "Why your resume clears automated screening while your live developer portfolio proves architectural depth—and how to connect both effectively.",
    category: "Developer Branding",
    publishedAt: "2026-12-05",
    readingTime: "4 min read",
    author: "ResumeBuddy Editorial",
    sections: [
      {
        heading: "Your Resume Wins the First Filter",
        paragraphs: [
          "At nearly every tech company, your PDF resume enters the ATS and recruiter queue first. It must be concise, cleanly parseable, and focused on outcomes matching the role.",
        ],
      },
      {
        heading: "Your Portfolio Proves Execution",
        paragraphs: [
          "Once an engineering manager shortlists your profile, links at the top of your resume become high-leverage proof. A fast, focused portfolio showcasing live demos, architecture notes, and GitHub activity turns bullet points into tangible evidence.",
        ],
      },
      {
        heading: "Keep Data Synchronized Without Double Work",
        paragraphs: [
          "Instead of maintaining disconnected documents and websites, derive your portfolio draft directly from your verified resume data and keep custom SEO metadata cleanly configured on your public URL.",
        ],
      },
    ],
    relatedCta: { label: "Convert your resume into a live portfolio", to: "/portfolio-builder" },
  },
  {
    slug: "quantifying-impact-bullets-without-fake-metrics",
    title: "How to Quantify Impact on Your Resume Without Fabricating Numbers",
    description:
      "Practical ways software engineers and students can add concrete scope, frequency, scale, and reliability metrics to resume bullets honestly.",
    category: "Resume Writing",
    publishedAt: "2026-12-09",
    readingTime: "5 min read",
    author: "ResumeBuddy Editorial",
    sections: [
      {
        heading: "Why Fake Percentages Backfire in Interviews",
        paragraphs: [
          "Generic AI tools often invent impressive-sounding numbers like 'improved revenue by 42%'. In technical interviews, hiring managers probe metrics immediately—and unverified claims break trust fast.",
        ],
      },
      {
        heading: "Real Ways to Quantify Technical Scope",
        paragraphs: [
          "Even without company revenue dashboards, engineers can quantify concrete reality: number of API endpoints designed, test coverage percentage, Lighthouse or Core Web Vitals latency, active student/campus users, dataset size, or sprint cadence.",
        ],
      },
      {
        heading: "Pair Action Verbs With Concrete Outcomes",
        paragraphs: [
          "Lead every bullet with an unambiguous past-tense verb ('Engineered', 'Automated', 'Refactored'), state the technology used, and finish with the observable outcome or constraint you solved.",
        ],
      },
    ],
    relatedCta: { label: "Rewrite weak bullets in the ATS Checker", to: "/ats-resume-checker" },
  },
  {
    slug: "github-profile-readme-checklist-for-engineers",
    title: "The Essential GitHub Profile README Checklist for Software Engineers",
    description:
      "Structure your username/username GitHub profile README cleanly with clear positioning, verified tech badges, pinned project context, and valid Markdown.",
    category: "GitHub Branding",
    publishedAt: "2026-12-12",
    readingTime: "4 min read",
    author: "ResumeBuddy Editorial",
    sections: [
      {
        heading: "Keep Above-the-Fold Focused in 5 Seconds",
        paragraphs: [
          "When recruiters or maintainers land on your GitHub profile, lead with what you build, your primary stack, and 1–2 current focus areas instead of walls of unread badges.",
        ],
      },
      {
        heading: "Validate Links & Relative Asset Paths",
        paragraphs: [
          "Broken stat widgets or missing relative image paths immediately make a profile look unmaintained. Always preview rendered GitHub-compatible Markdown before pushing to your profile repository.",
        ],
      },
    ],
    relatedCta: { label: "Try the GitHub README Generator", to: "/github-readme-generator" },
  },
];
