import { BlogPost } from "../models/BlogPost.js";
import { ApiError } from "../utils/ApiError.js";

const DEFAULT_BASE_URL = "https://ai-resume-builder-client-three.vercel.app";

/**
 * Curated, fact-checked editorial seed posts (original technical career articles).
 * Never auto-publishes AI-generated filler posts.
 */
export const SEED_BLOG_POSTS = [
  {
    slug: "how-ats-parsers-score-developer-resumes",
    title: "How ATS Parsers Actually Score Developer Resumes (And What Triggers Rejections)",
    description:
      "Learn how modern Applicant Tracking Systems extract text, parse employment dates, and evaluate section hierarchy so your engineering resume reads cleanly before human review.",
    seoTitle: "How ATS Parsers Score Developer Resumes | ResumeBuddy Blog",
    metaDescription:
      "Understand text extraction, heading parsing, date indexing, and bullet clarity rules used by Applicant Tracking Systems and engineering recruiters.",
    featuredImage: "/blog/ats-parsing-guide.svg",
    featuredImageAlt: "Diagram showing ATS text extraction and section parsing for developer resumes",
    category: "ATS Optimization",
    tags: ["ATS", "Resume Parsing", "Software Engineering", "Hiring"],
    author: "ResumeBuddy Editorial",
    authorRole: "ATS & Technical Career Research",
    status: "published",
    featured: true,
    readingTime: "6 min read",
    publishedAt: new Date("2026-12-01T09:00:00Z"),
    sections: [
      {
        id: "text-extraction-before-keyword-matching",
        heading: "1. Text Extraction Comes Before Keyword Matching",
        level: 2,
        paragraphs: [
          "Most engineering candidates assume ATS rejections happen strictly because of missing keywords. In practice, automated screening pipelines convert your PDF or DOCX file into linearized plain text before keyword indexing ever runs.",
          "Multi-column text boxes, decorative icon fonts, graphical skill meters, and contact fields placed inside document header zones frequently extract out of order—separating job titles from dates or dropping email links cleanly.",
        ],
      },
      {
        id: "why-graphical-charts-break-extractors",
        heading: "Why Rating Bars and Icon-Only Contact Rows Fail Extraction",
        level: 3,
        paragraphs: [
          "To a parser inspecting text streams, a five-star JavaScript bar reads as nothing at all, or worse, arbitrary Unicode glyph noise. Listing explicit technology names in categorized text rows preserves 100% machine legibility.",
        ],
      },
      {
        id: "standard-section-headings-chronological-dates",
        heading: "2. Standard Section Headings & Reverse-Chronological Dates",
        level: 2,
        paragraphs: [
          "Parsers map career sections into structured database columns by looking for recognizable headings such as Summary, Experience, Projects, Education, and Skills. Overly stylized titles like 'Where I Have Built' can prevent experience calculation engines from counting tenure.",
          "Always pair every position and degree with clear Month Year start and end dates on the same row or block.",
        ],
      },
      {
        id: "calibrate-bullet-impact-and-brevity",
        heading: "3. Calibrate Bullet Impact & Brevity for Recruiter Scanning",
        level: 2,
        paragraphs: [
          "Clearing structured parsing only earns the six-second human scan. Opening each bullet with a specific engineering verb and quantifying concrete system scale (latency, request throughput, test coverage, or bundle savings) consistently improves callback outcomes.",
        ],
      },
    ],
    relatedCta: { label: "Scan your resume with our 17-check ATS Checker", to: "/ats-resume-checker" },
  },
  {
    slug: "resume-vs-developer-portfolio-what-engineers-need",
    title: "Resume vs. Developer Portfolio: What Engineering Hiring Managers Check First",
    description:
      "Why a single-column PDF resume clears automated intake while a focused live developer portfolio proves architectural depth—and how to keep both aligned cleanly.",
    seoTitle: "Resume vs Developer Portfolio: What Managers Check First | ResumeBuddy",
    metaDescription:
      "Compare the role of an ATS resume versus a live developer portfolio website in technical hiring pipelines and learn how to sync career data between both.",
    featuredImage: "/blog/resume-vs-portfolio.svg",
    featuredImageAlt: "Side-by-side comparison of structured ATS resume and live developer portfolio",
    category: "Developer Branding",
    tags: ["Portfolio", "Resume Strategy", "Engineering Managers"],
    author: "ResumeBuddy Editorial",
    authorRole: "Developer Hiring & Portfolio Systems",
    status: "published",
    featured: true,
    readingTime: "5 min read",
    publishedAt: new Date("2026-12-05T09:00:00Z"),
    sections: [
      {
        id: "your-resume-wins-the-first-filter",
        heading: "1. Your Resume Clears the Automated Intake Gate",
        level: 2,
        paragraphs: [
          "At nearly every mid-size and enterprise engineering team, your PDF or DOCX resume enters the applicant tracking queue before anyone clicks an external URL. It must be concise, chronologically clear, and aligned with the job description's core skills.",
        ],
      },
      {
        id: "your-portfolio-proves-execution",
        heading: "2. Your Live Portfolio Turns Claims Into Verifiable Proof",
        level: 2,
        paragraphs: [
          "Once a recruiter or hiring manager shortlists your resume, header links become high-leverage trust signals. A fast developer website displaying live interactive demos, architecture breakdowns, and clean GitHub links differentiates builders from keyword copycats.",
        ],
      },
      {
        id: "keep-career-data-synchronized",
        heading: "3. Keep Career Data Synchronized Without Double Work",
        level: 2,
        paragraphs: [
          "Maintaining disconnected resumes and portfolio sites leads to stale dates and outdated stacks. Generating your initial portfolio draft directly from your verified resume keeps project links, roles, and skills consistent.",
        ],
      },
      {
        id: "choosing-minimal-vs-showcase-themes",
        heading: "Choosing Between Minimalist Executive & Interactive Themes",
        level: 3,
        paragraphs: [
          "Backend and infrastructure candidates often benefit from minimalist or CLI terminal themes built for instant scanning, while frontend and creative engineers benefit from interactive visual themes.",
        ],
      },
    ],
    relatedCta: { label: "Convert your resume into a live portfolio", to: "/portfolio-builder" },
  },
  {
    slug: "quantifying-impact-bullets-without-fake-metrics",
    title: "How to Quantify Impact on Your Resume Without Fabricating Numbers",
    description:
      "Practical techniques software engineers, students, and early-career builders can use to express real technical scale, reliability, and scope honestly.",
    seoTitle: "Quantify Resume Impact Without Fake Metrics | ResumeBuddy Blog",
    metaDescription:
      "Learn honest ways to measure engineering work on your resume using latency, coverage, build size, throughput, and user scope without inventing numbers.",
    featuredImage: "/blog/quantify-impact-metrics.svg",
    featuredImageAlt: "Illustration of engineering bullet rewrite from generic claim to verified scope metric",
    category: "Resume Writing",
    tags: ["Bullet Points", "Impact", "Early Career", "Integrity"],
    author: "ResumeBuddy Editorial",
    authorRole: "ATS & Technical Career Research",
    status: "published",
    featured: false,
    readingTime: "5 min read",
    publishedAt: new Date("2026-12-09T09:00:00Z"),
    sections: [
      {
        id: "why-fake-percentages-backfire",
        heading: "1. Why Fabricated Percentages Collapse in Technical Interviews",
        level: 2,
        paragraphs: [
          "Automated wrappers frequently suggest generic claims like 'Boosted team productivity by 45%'. In live system-design and behavioral interviews, interviewers ask how metrics were instrumented—and unsupported numbers destroy credibility immediately.",
        ],
      },
      {
        id: "observable-engineering-metrics",
        heading: "2. Observable Scale & Scope Signals Engineers Actually Have",
        level: 2,
        paragraphs: [
          "You do not need company revenue dashboards to quantify engineering work accurately. Concrete, verifiable dimensions include REST/GraphQL endpoints authored, p95 response latency before/after indexing, Lighthouse/bundle reductions, automated test suites added, and concurrent users supported.",
        ],
      },
      {
        id: "honest-before-after-bullet-formula",
        heading: "Action Verb + System Built + Verifiable Constraint or Outcome",
        level: 3,
        paragraphs: [
          "Write: 'Indexed MongoDB aggregation pipelines across 120k resume records, cutting p95 dashboard load latency from 920ms to 180ms'—every fact comes straight from observable profiling.",
        ],
      },
    ],
    relatedCta: { label: "Rewrite weak lines in the ATS Checker", to: "/ats-resume-checker" },
  },
  {
    slug: "github-profile-readme-checklist-for-engineers",
    title: "The Essential GitHub Profile README Checklist for Software Engineers",
    description:
      "Structure your special username/username GitHub profile repository with clear positioning, verified tech badges, clean tables, and validated relative image paths.",
    seoTitle: "GitHub Profile README Checklist for Engineers | ResumeBuddy Blog",
    metaDescription:
      "Complete checklist to organize a clean GitHub profile README.md with verified Markdown links, curated badges, and above-the-fold focus.",
    featuredImage: "/blog/github-readme-checklist.svg",
    featuredImageAlt: "Checklist diagram for structuring a GitHub username/username profile README",
    category: "GitHub Branding",
    tags: ["GitHub", "Markdown", "README", "Developer Profile"],
    author: "ResumeBuddy Editorial",
    authorRole: "Developer Hiring & Portfolio Systems",
    status: "published",
    featured: false,
    readingTime: "4 min read",
    publishedAt: new Date("2026-12-12T09:00:00Z"),
    sections: [
      {
        id: "keep-above-the-fold-focused",
        heading: "1. Communicate Focus Within the First 5 Seconds",
        level: 2,
        paragraphs: [
          "Recruiters and open-source maintainers landing on your GitHub profile scan quickly. Lead with your engineering role, 1–2 active areas of focus, and direct links to your portfolio or featured work rather than overwhelming walls of stacked widgets.",
        ],
      },
      {
        id: "validate-links-and-relative-paths",
        heading: "2. Validate External Widgets & Relative Asset Paths",
        level: 2,
        paragraphs: [
          "Broken third-party stat SVGs or misspelled local image paths immediately signal neglected maintenance. Always render your Markdown in a GitHub-compatible viewer and verify relative images/ and assets/ references before committing.",
        ],
      },
    ],
    relatedCta: { label: "Try the GitHub README Generator", to: "/github-readme-generator" },
  },
  {
    slug: "single-column-vs-two-column-resumes-ats-test",
    title: "Single-Column vs. Two-Column Resumes: Which Layout Fits Your Application?",
    description:
      "Understand the practical trade-offs between strict single-column ATS templates and structured sidebar layouts when applying to online portals versus direct emails.",
    seoTitle: "Single-Column vs Two-Column Resume Layouts Explained | ResumeBuddy",
    metaDescription:
      "Compare single-column ATS resumes against two-column sidebar templates for readability, parser extraction accuracy, and PDF export quality.",
    featuredImage: "/blog/column-layouts-comparison.svg",
    featuredImageAlt: "Comparison diagram of single-column ATS resume versus two-column sidebar template",
    category: "ATS Optimization",
    tags: ["Templates", "ATS Safety", "PDF Export", "Layout"],
    author: "ResumeBuddy Editorial",
    authorRole: "ATS & Technical Career Research",
    status: "published",
    featured: false,
    readingTime: "5 min read",
    publishedAt: new Date("2026-12-14T09:00:00Z"),
    sections: [
      {
        id: "when-single-column-wins",
        heading: "1. When Strict Single-Column Formatting Wins",
        level: 2,
        paragraphs: [
          "Enterprise application portals (Workday, Taleo, iCIMS) parse content linearly top-to-bottom. A classic single-column layout guarantees that company names, employment intervals, and technical bullets never merge across columns.",
        ],
      },
      {
        id: "when-two-column-sidebars-work-well",
        heading: "2. When Two-Column Sidebars Excel",
        level: 2,
        paragraphs: [
          "When emailing founders directly, submitting to design-led startups, or attaching a PDF on LinkedIn, clean asymmetric splits (like 68/32 light sidebars) present dense tech skills beside employment timelines cleanly without overflowing onto page two.",
        ],
      },
      {
        id: "switch-cleanly-at-export",
        heading: "Keep Structured Data Editable Across Both",
        level: 3,
        paragraphs: [
          "By storing career items as structured data rather than raw static blocks, you can switch templates instantly or generate a Single-Column ATS PDF export from the exact same draft.",
        ],
      },
    ],
    relatedCta: { label: "Compare all 10 resume templates", to: "/resume-templates" },
  },
  {
    slug: "how-to-tailor-resume-to-job-description",
    title: "How to Tailor Your Resume to a Job Description Without Keyword Stuffing",
    description:
      "A transparent workflow to extract genuine missing requirements from a posting, reorder verified experience highlights, and align your summary honestly.",
    seoTitle: "Tailor Your Resume to a Job Description Honestly | ResumeBuddy Blog",
    metaDescription:
      "Step-by-step workflow to analyze job requirements, surface truthful skill coverage, and adapt your resume summary and bullets for specific engineering roles.",
    featuredImage: "/blog/tailor-resume-jd.svg",
    featuredImageAlt: "Workflow diagram matching resume experience against parsed job description requirements",
    category: "Career Strategy",
    tags: ["Job Description", "Tailoring", "Keywords", "Resume Optimizer"],
    author: "ResumeBuddy Editorial",
    authorRole: "ATS & Technical Career Research",
    status: "published",
    featured: false,
    readingTime: "5 min read",
    publishedAt: new Date("2026-12-16T09:00:00Z"),
    sections: [
      {
        id: "extract-core-requirements-from-jd",
        heading: "1. Separate Core Requirements From Nice-to-Haves",
        level: 2,
        paragraphs: [
          "Before rewriting any bullet, parse the posting into primary technical requirements, domain constraints, and optional qualifications. Trying to cram every buzzword from a wishlist section dilutes your actual strengths.",
        ],
      },
      {
        id: "highlight-verified-overlap",
        heading: "2. Foreground Genuine Experience You Already Hold",
        level: 2,
        paragraphs: [
          "Often candidates already worked with PostgreSQL indexing, CI pipelines, or WebSockets—yet buried those technologies in a bottom project while top bullets emphasized unrelated tasks. Reordering truthful highlights matches the role clearly without inventing experience.",
        ],
      },
    ],
    relatedCta: { label: "Try the AI Resume Optimizer workflow", to: "/ai-resume-optimizer" },
  },
];

function slugifyHeading(text = "", index = 0) {
  const clean = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || `section-${index + 1}`;
}

function normalizeSections(sections = []) {
  return sections.map((sec, idx) => ({
    id: sec.id?.trim() || slugifyHeading(sec.heading, idx),
    heading: sec.heading.trim(),
    level: sec.level === 3 ? 3 : 2,
    paragraphs: sec.paragraphs,
  }));
}

let seedPromise = null;

/**
 * Ensures the baseline curated editorial posts exist on initial empty DB,
 * without overwriting or reverting admin edits on subsequent startups.
 */
export async function ensureSeededEditorialPosts() {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const existingCount = await BlogPost.countDocuments();
      if (existingCount > 0) return;

      await BlogPost.insertMany(SEED_BLOG_POSTS, { ordered: false });
    } catch {
      // Ignore duplicate key race across workers
    } finally {
      seedPromise = null;
    }
  })();

  return seedPromise;
}

export async function listPublishedPosts({ category, search, featured, page = 1, limit = 12 } = {}) {
  await ensureSeededEditorialPosts();

  const now = new Date();
  const publishedScheduleFilter = {
    status: "published",
    $or: [{ publishedAt: null }, { publishedAt: { $lte: now } }],
  };
  const query = {
    ...publishedScheduleFilter,
  };
  if (category && category !== "all") {
    query.category = category;
  }
  if (featured === "true") {
    query.featured = true;
  } else if (featured === "false") {
    query.featured = false;
  }
  if (search?.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$and = [
      {
        $or: [
          { title: regex },
          { description: regex },
          { category: regex },
          { tags: regex },
          { author: regex },
        ],
      },
    ];
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (safePage - 1) * safeLimit;

  const [posts, total, allCategories] = await Promise.all([
    BlogPost.find(query)
      .sort({ featured: -1, publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select("-__v")
      .lean(),
    BlogPost.countDocuments(query),
    BlogPost.distinct("category", publishedScheduleFilter),
  ]);

  return {
    posts,
    categories: allCategories.sort(),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function getPublishedPostBySlug(slug) {
  await ensureSeededEditorialPosts();

  const cleanSlug = String(slug || "").toLowerCase().trim();
  const now = new Date();
  const post = await BlogPost.findOne({
    slug: cleanSlug,
    status: "published",
    $or: [{ publishedAt: null }, { publishedAt: { $lte: now } }],
  })
    .select("-__v")
    .lean();
  if (!post) {
    throw ApiError.notFound("Article not found");
  }
  return post;
}

export async function listAdminPosts() {
  await ensureSeededEditorialPosts();
  return BlogPost.find({}).sort({ updatedAt: -1, createdAt: -1 }).select("-__v").lean();
}

export async function createAdminPost(adminUserId, input) {
  await ensureSeededEditorialPosts();

  const existing = await BlogPost.exists({ slug: input.slug });
  if (existing) {
    throw ApiError.conflict(`Slug '${input.slug}' already exists`);
  }

  let publishedAt = null;
  if (input.status === "published") {
    publishedAt = input.publishedAt ? new Date(input.publishedAt) : new Date();
  } else if (input.publishedAt) {
    publishedAt = new Date(input.publishedAt);
  }

  const created = await BlogPost.create({
    ...input,
    sections: normalizeSections(input.sections),
    publishedAt,
    createdBy: adminUserId || null,
  });

  return created.toObject();
}

export async function updateAdminPost(id, input) {
  const existing = await BlogPost.findById(id);
  if (!existing) {
    throw ApiError.notFound("Article not found");
  }

  if (input.slug && input.slug !== existing.slug) {
    const conflict = await BlogPost.exists({ slug: input.slug, _id: { $ne: id } });
    if (conflict) {
      throw ApiError.conflict(`Slug '${input.slug}' already exists`);
    }
  }

  const updateDoc = { ...input };
  if (input.sections) {
    updateDoc.sections = normalizeSections(input.sections);
  }

  if (input.publishedAt !== undefined) {
    updateDoc.publishedAt = input.publishedAt ? new Date(input.publishedAt) : null;
  } else if (input.status === "published" && !existing.publishedAt) {
    updateDoc.publishedAt = new Date();
  }

  const updated = await BlogPost.findByIdAndUpdate(
    id,
    { $set: updateDoc },
    { returnDocument: "after", runValidators: true },
  )
    .select("-__v")
    .lean();

  return updated;
}

export async function deleteAdminPost(id) {
  const deleted = await BlogPost.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw ApiError.notFound("Article not found");
  }
  return { deletedId: id };
}

/**
 * Delegates dynamic sitemap generation to sitemap.service.js (including
 * chunked `<sitemapindex>` splitting and graceful DB fallback).
 */
export async function buildSitemapXml(origin) {
  const { generateDynamicSitemap } = await import("./sitemap.service.js");
  const res = await generateDynamicSitemap({ origin });
  return res.xml;
}
