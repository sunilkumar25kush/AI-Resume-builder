import type { PublicFaqItem } from "@/components/seo/FaqAccordion";

export interface ResumeTemplateSeoProfile {
  id: string;
  name: string;
  reference: string;
  seoTitle: string;
  seoDescription: string;
  layoutType: string;
  atsCompatibilityNote: string;
  overview: string;
  intendedAudience: string;
  designFeatures: string[];
  customizationNotes: string[];
  faqs: PublicFaqItem[];
}

export const RESUME_TEMPLATES_SEO: Record<string, ResumeTemplateSeoProfile> = {
  "classic-rose-serif": {
    id: "classic-rose-serif",
    name: "Classic Rose Serif",
    reference: "T1",
    seoTitle: "Classic Rose Serif Resume Template (T1) — ATS Single-Column PDF & DOCX | ResumeBuddy",
    seoDescription:
      "Preview the Classic Rose Serif (T1) single-column resume template with crimson headings, centered serif typography, and full-width skill wrapping. Export clean A4 PDF or DOCX.",
    layoutType: "Single-Column Classic Serif",
    atsCompatibilityNote:
      "Single-column linear flow preserves natural top-to-bottom reading order for legacy and modern ATS parsers.",
    overview:
      "Classic Rose Serif pairs centered traditional serif typography with a refined crimson accent (#C2185B), justified executive summary framing, and compact comma/bullet-wrapped technical skills that hold dense experience on a crisp A4 sheet.",
    intendedAudience:
      "Senior Software Engineers, Systems Architects, Engineering Managers, and Academic/Research Candidates",
    designFeatures: [
      "Centered serif header with subtle crimson accent dividers (#C2185B)",
      "Single-column linear structure avoiding fragile parser multi-column splits",
      "Justified summary paragraph paired with clean date alignment",
      "Full-width wrapped technical skills row preserving space for detailed project bullets",
    ],
    customizationNotes: [
      "Accent color defaults to Crimson (#C2185B) and can be switched to any custom hex swatch",
      "Base font size defaults to 14px with live notch sliders for line height and section spacing",
      "Supports reordering Summary, Experience, Projects, Skills, Education, and Certifications",
    ],
    faqs: [
      {
        question: "Is Classic Rose Serif safe for strict Applicant Tracking Systems?",
        answer:
          "Yes. Because it renders as a single top-to-bottom column without floating sidebars or decorative charts, automated parsers read headings, dates, and bullets in exact sequence.",
      },
      {
        question: "Can I change the crimson accent color to black or navy?",
        answer:
          "Yes. Inside the Resume Editor's Customization Studio, you can change the accent color to monochrome black, slate navy, or any brand hex color before exporting PDF or DOCX.",
      },
    ],
  },
  "navy-sidebar-timeline": {
    id: "navy-sidebar-timeline",
    name: "Navy Sidebar Timeline",
    reference: "T2",
    seoTitle: "Navy Sidebar Timeline Resume Template (T2) — Split Sidebar & Photo Layout | ResumeBuddy",
    seoDescription:
      "Preview the Navy Sidebar Timeline (T2) two-column resume template featuring a dark navy sidebar, crisp profile photo slot, and structured work history timeline.",
    layoutType: "Two-Column Split (33% Sidebar / 67% Main)",
    atsCompatibilityNote:
      "Designed primarily for direct recruiter review and design/product applications; users applying to legacy ATS portals can toggle Single-Column ATS Export anytime.",
    overview:
      "Navy Sidebar Timeline separates core identity, contact details, languages, and skill tags cleanly inside a structured 33% navy column (#2B3450), dedicating two-thirds of the canvas to an uncluttered chronological career timeline.",
    intendedAudience:
      "Product Engineers, Full-Stack Developers, UX Engineers, and European/International Applicants using Headshots",
    designFeatures: [
      "Deep slate-navy left sidebar (#2B3450) creating strong visual anchor",
      "Dedicated 140px portrait photo slot with automatic crisp cropping",
      "High-contrast white skill badges inside the sidebar for quick scanning",
      "Main pane timeline connecting employment roles, dates, and deliverables",
    ],
    customizationNotes: [
      "Customize sidebar accent color, font family, vertical padding, and entry spacing",
      "Upload/adjust portrait framing or leave headshot empty depending on regional hiring norms",
      "Pair with our Single-Column ATS PDF export toggle whenever a portal requests stripped formatting",
    ],
    faqs: [
      {
        question: "Does Navy Sidebar Timeline require a profile photo?",
        answer:
          "A headshot is included in the reference layout, which works well in Europe, Asia, or direct recruiter outreach. For strict US/UK ATS submissions, you can also export using Single-Column ATS mode.",
      },
      {
        question: "Will long skill lists break the sidebar column?",
        answer:
          "Skill badges wrap automatically inside the 33% column, and section spacing sliders in Customization Studio keep multi-section sidebars aligned.",
      },
    ],
  },
  "classic-ats-executive": {
    id: "classic-ats-executive",
    name: "Classic ATS Executive",
    reference: "T3",
    seoTitle: "Classic ATS Executive Resume Template (T3) — Pure Monochrome Parser-Safe | ResumeBuddy",
    seoDescription:
      "Preview Classic ATS Executive (T3), a high-density monochrome serif resume featuring a 3-column skills matrix, clean 1.5px rules, and executive readability.",
    layoutType: "Single-Column Monochrome Executive",
    atsCompatibilityNote:
      "Built specifically for clean automated extraction and conservative enterprise hiring teams—zero colors, zero images, strict standard headings.",
    overview:
      "Classic ATS Executive strips away visual distractions so hiring committees and automated screeners read decades of leadership or technical depth cleanly. Small-caps naming, bold 1.5px section dividers, and a balanced 3-column bullet grid keep scanning effortless.",
    intendedAudience:
      "Staff/Principal Engineers, Engineering Directors, VPs, Consultants, and Finance/Enterprise Candidates",
    designFeatures: [
      "Pure black-and-white monochrome palette (#000000) suited for print and digital screening",
      "Small-caps candidate header with crisp horizontal hairline contact row",
      "3-column scannable core competency skills grid",
      "Structured 1.5px full-width rules demarcating every major section clearly",
    ],
    customizationNotes: [
      "Defaults to 14px base serif scale with high contrast ratios across printers and PDF viewers",
      "Supports adjusting heading capitalization, bullet density, and section order",
      "Matches both visual executive standards and clean single-column Word (.docx) output",
    ],
    faqs: [
      {
        question: "Why is Classic ATS Executive purely black and white by default?",
        answer:
          "Zero-color typography guarantees sharp contrast on office laser printers and eliminates visual bias at conservative financial, consulting, and enterprise engineering firms.",
      },
      {
        question: "How many years of experience fit comfortably on this template?",
        answer:
          "Its compact bullet spacing supports concise 1-page profiles for mid-level engineers as well as clean 2-page pagination for 10+ year executive careers.",
      },
    ],
  },
  "photo-header-split-timeline": {
    id: "photo-header-split-timeline",
    name: "Photo Header, Split Timeline",
    reference: "T4",
    seoTitle: "Photo Header Split Timeline Resume Template (T4) — Clean Date-Left Architecture | ResumeBuddy",
    seoDescription:
      "Preview Photo Header Split Timeline (T4) with Montserrat display header, 140x140 portrait anchor, and two-column date-left career history alignment.",
    layoutType: "Modern Header + Split-Date Row Architecture",
    atsCompatibilityNote:
      "Uses clean horizontal grid rows separating dates on the left from role achievements on the right; pair with Single-Column ATS export when submitting to legacy Taleo portals.",
    overview:
      "Inspired by crisp Swiss editorial typography, Photo Header Split Timeline locks dates and company names into a steady left gutter while giving role descriptions and measurable achievements clean breathing room on the right.",
    intendedAudience:
      "Design Technologists, Product Managers, Solutions Consultants, and Modern Tech Leads",
    designFeatures: [
      "Square 140x140 portrait frame balanced next to a modern sans-serif name block",
      "Structured left/right split per experience entry (date + employer left, achievements right)",
      "Charcoal accent ink (#222222) balancing editorial weight with clean modernity",
      "Clear typographical separation between project titles, stack tags, and outcomes",
    ],
    customizationNotes: [
      "Customize header layout, font family, vertical spacing, and accent color seamlessly",
      "Toggle individual optional sections (Certifications, Languages, Awards) on or off",
      "Export identical A4 layout as vector PDF or switch to Word DOCX in one click",
    ],
    faqs: [
      {
        question: "What makes the split-timeline row layout effective for recruiters?",
        answer:
          "Placing employment dates and company names in a dedicated left track lets hiring managers scan tenure progression down one clean vertical axis while reading accomplishments independently.",
      },
      {
        question: "Can I use Photo Header Split Timeline without uploading a headshot?",
        answer:
          "Yes. If no portrait photo is attached to your resume profile, the template adapts cleanly around your name, title, and contact links.",
      },
    ],
  },
  "dense-analyst-serif": {
    id: "dense-analyst-serif",
    name: "Dense Analyst Serif",
    reference: "T5",
    seoTitle: "Dense Analyst Serif Resume Template (T5) — High-Density One-Page Technical Format | ResumeBuddy",
    seoDescription:
      "Preview Dense Analyst Serif (T5), engineered for high information density on one page with crisp coursework grids, icon contacts, and technical bullet cadence.",
    layoutType: "High-Density One-Page Technical Format",
    atsCompatibilityNote:
      "Optimized for high keyword coverage on a single page while maintaining selectable text and clean section headings.",
    overview:
      "When you have numerous quantified projects, internships, publications, or analytical coursework to fit onto one uncluttered A4 page, Dense Analyst Serif tightens line rhythm (13.5px base) and organizes technical breadth cleanly.",
    intendedAudience:
      "Data Scientists, Quantitative Analysts, ML Engineers, New Grads, and Investment/Product Analysts",
    designFeatures: [
      "Compact 13.5px typography calibrated to fit extensive credentials cleanly on 1 page",
      "Centered small-caps name above an icon-anchored contact bar",
      "Bullet-formatted executive highlights rather than dense prose paragraphs",
      "4-column relevant coursework and technical specialty matrix",
    ],
    customizationNotes: [
      "Fine-tune line height and section spacing inside Customization Studio to balance density",
      "Monochrome ink (#000000) keeps multi-line metrics legible under tight margins",
      "Preserves bullet alignment cleanly across PDF export and editable DOCX",
    ],
    faqs: [
      {
        question: "How does Dense Analyst Serif prevent overcrowding at 13.5px?",
        answer:
          "Rather than shrinking margins aggressively, it pairs crisp serif letterspacing, hairline section underlines, and balanced 4-column coursework grids so dense details stay scannable.",
      },
      {
        question: "Is Dense Analyst Serif good for Data Science and Quant roles?",
        answer:
          "Yes. Quantitative recruiters and ML hiring teams frequently expect dense one-page summaries capturing tools, mathematical foundations, publications, and benchmark metrics together.",
      },
    ],
  },
  "right-sidebar-light": {
    id: "right-sidebar-light",
    name: "Right Sidebar Light",
    reference: "T6",
    seoTitle: "Right Sidebar Light Resume Template (T6) — Light Two-Column Indigo Accent | ResumeBuddy",
    seoDescription:
      "Preview Right Sidebar Light (T6), a modern 68/32 light-gray sidebar resume with indigo accents (#4F46E5), rounded skill pills, and generous main-column reading width.",
    layoutType: "Two-Column Main-Left / Light-Sidebar-Right (68/32)",
    atsCompatibilityNote:
      "Because experience and summary appear first on the left 68% column, recruiters read primary career impact immediately before scanning right-sidebar skills.",
    overview:
      "Unlike dark left-sidebar templates, Right Sidebar Light puts your name, summary, experience, and engineering projects first in a wide white primary pane, using a soft gray right panel (#F3F4F6) highlighted with indigo pills (#4F46E5) for supporting stacks and education.",
    intendedAudience:
      "SaaS Software Engineers, Startup Generalists, Product Designers, and Cloud Developers",
    designFeatures: [
      "Inverted 68/32 column balance anchoring primary experience on the natural left reading edge",
      "Soft slate sidebar (#F3F4F6) avoiding heavy dark-ink toner consumption on printouts",
      "Electric indigo accents (#4F46E5) highlighting role titles and rounded skill pills",
      "Clean white margins keeping two-column hierarchy airy rather than cramped",
    ],
    customizationNotes: [
      "Swap the indigo accent for emerald, crimson, or slate blue cleanly in one click",
      "Sidebar automatically accommodates Education, Categorized Skills, Languages, and Links",
      "Adjust base font scale and section gaps with zero column collision",
    ],
    faqs: [
      {
        question: "Why put the sidebar on the right instead of the left?",
        answer:
          "Right-sidebar layouts ensure readers immediately encounter your work history and engineering impact at the top-left focal point while keeping skills and education glanceable alongside.",
      },
      {
        question: "Does Right Sidebar Light print cleanly in grayscale?",
        answer:
          "Yes. Because the sidebar uses a gentle light tint (#F3F4F6) with dark charcoal text rather than dark solid fill, prints stay sharp without wasting ink.",
      },
    ],
  },
  "banner-header": {
    id: "banner-header",
    name: "Banner Header",
    reference: "T7",
    seoTitle: "Banner Header Resume Template (T7) — Cobalt Top Masthead & Project Cards | ResumeBuddy",
    seoDescription:
      "Preview the Banner Header (T7) resume template featuring a full-width cobalt masthead (#0F4C81), left-accent section bars, and structured bordered project cards.",
    layoutType: "Full-Bleed Top Masthead + Single-Column Body",
    atsCompatibilityNote:
      "Maintains a single linear section column underneath the masthead banner, balancing bold visual branding with clean vertical flow.",
    overview:
      "Banner Header introduces strong top-of-page authority via an edge-to-edge Classic Blue banner (#0F4C81) framing your name, headline, and contact bar in high-contrast white type, followed by single-column sections and bordered project cards.",
    intendedAudience:
      "Engineering Leads, Developer Advocates, Cloud Architects, and Technical Program Managers",
    designFeatures: [
      "Edge-to-edge cobalt blue header banner (#0F4C81) establishing instant hierarchy",
      "Left-border accent bars cleanly indexing every major section heading",
      "Bordered engineering project cards distinguishing live links and technical summaries",
      "Single-column content track underneath the masthead banner",
    ],
    customizationNotes: [
      "Change the masthead banner color dynamically via Accent Color controls",
      "Customize entry spacing, header height alignment, and section visibility",
      "Supports A4 PDF rendering preserving exact full-bleed header geometry",
    ],
    faqs: [
      {
        question: "Do edge-to-edge banner margins export cleanly to PDF?",
        answer:
          "Yes. Our Playwright/headless Chromium A4 export engine preserves full-bleed header backgrounds all the way to the top page trim cleanly.",
      },
      {
        question: "Can I customize the blue banner color?",
        answer:
          "Yes. Any accent color selected in the Resume Editor updates both the top header banner and the left-border section markers simultaneously.",
      },
    ],
  },
  "compact-fresher-ats": {
    id: "compact-fresher-ats",
    name: "Compact Fresher ATS",
    reference: "T8",
    seoTitle: "Compact Fresher ATS Resume Template (T8) — Student & Entry-Level Standard | ResumeBuddy",
    seoDescription:
      "Preview Compact Fresher ATS (T8): black-and-white Arial single-column layout placing Education and Technical Projects upfront for graduates and interns.",
    layoutType: "Entry-Level Education-First Single-Column",
    atsCompatibilityNote:
      "Pure Arial black-and-white formatting designed specifically for campus placements, high-volume internship portals, and junior engineering pipelines.",
    overview:
      "Students and early-career builders often lack multi-year corporate titles, yet possess strong academic foundations and GitHub builds. Compact Fresher ATS places Education and Projects ahead of brief internship history using ultra-clean Arial formatting.",
    intendedAudience:
      "Computer Science Students, Bootcamp Graduates, Software Interns, and Entry-Level Developers",
    designFeatures: [
      "Education and Technical Projects positioned right beneath summary for immediate relevance",
      "Pure black-and-white Arial typography (#000000) with compact 13px rhythm",
      "Inline categorized skills rows avoiding sprawling badge grids",
      "High-contrast horizontal rules with clean GPA/honors support",
    ],
    customizationNotes: [
      "Move Work Experience ahead of Projects anytime once full-time experience grows",
      "Tweak font size from 13px up to 14px as content settles",
      "Zero decorative graphics ensure instant readability across every ATS parser",
    ],
    faqs: [
      {
        question: "Why does Compact Fresher ATS put Education before Work Experience?",
        answer:
          "Campus recruiters and internship screeners check graduation date, degree program, and personal engineering projects within the first 5 seconds before looking at part-time roles.",
      },
      {
        question: "What if I want to highlight internships first later?",
        answer:
          "You can reorder Education, Projects, and Experience directly inside the editor or switch to Classic ATS Executive with zero re-typing.",
      },
    ],
  },
  "creative-blocks": {
    id: "creative-blocks",
    name: "Creative Blocks",
    reference: "T9",
    seoTitle: "Creative Blocks Resume Template (T9) — Violet Pill Headings & Card Grid | ResumeBuddy",
    seoDescription:
      "Preview Creative Blocks (T9) with dual-tone colored surname header, purple pill section markers (#7C3AED), rounded skill tags, and top-bordered project cards.",
    layoutType: "Modern Single-Column Card Architecture",
    atsCompatibilityNote:
      "Retains a logical single-column vertical flow while adding clear pill headings and card borders for startup and product teams.",
    overview:
      "Creative Blocks brings approachable SaaS personality to a single-column resume—pairing a split colored surname lockup with pill-shaped purple headings (#7C3AED), rounded stack tags, and top-accented project cards.",
    intendedAudience:
      "Frontend Engineers, UI/UX Developers, Product Builders, and Creative Technologists",
    designFeatures: [
      "Bold split-color header lockup spotlighting candidate surname in accent hue (#7C3AED)",
      "Rounded pill section headings visually chunking career categories",
      "Top-bordered project cards spotlighting interactive web builds and live demos",
      "Clean single-column progression without cramped sidebars",
    ],
    customizationNotes: [
      "Update purple (#7C3AED) to teal, rose, indigo, or charcoal in one click",
      "Adjust pill corner feel, base font size, and bullet spacing inside Customization Studio",
      "Full export compatibility across visual PDF and Single-Column ATS mode",
    ],
    faqs: [
      {
        question: "Is Creative Blocks too colorful for engineering applications?",
        answer:
          "At tech startups, design-focused SaaS teams, and frontend organizations, subtle pill headings help showcase UI sensibility—and switching the accent to slate makes it conservative in seconds.",
      },
      {
        question: "Does it preserve card borders across Word DOCX export?",
        answer:
          "Visual borders and layout render identically in our Chromium PDF export, while DOCX export maps sections cleanly into editable Word tables and paragraphs.",
      },
    ],
  },
  "elegant-serif-gold": {
    id: "elegant-serif-gold",
    name: "Elegant Serif Gold",
    reference: "T10",
    seoTitle: "Elegant Serif Gold Resume Template (T10) — Playfair & Warm Brass Editorial | ResumeBuddy",
    seoDescription:
      "Preview Elegant Serif Gold (T10), combining centered Playfair Display headers, warm gold dividers (#B08D57), flanked section titles, and Lora body typography.",
    layoutType: "Editorial Centered Serif Single-Column",
    atsCompatibilityNote:
      "Uses clean centered serif sections in a single column so automated parsers extract standard headings while human reviewers notice refined typography.",
    overview:
      "Elegant Serif Gold balances literary typography—Playfair Display display names and Lora body copy—with warm muted gold rules (#B08D57) and symmetrical centered section markers for roles where executive poise matters.",
    intendedAudience:
      "Product Directors, Technical Founders, Creative Directors, UX Writers, and Senior Consultants",
    designFeatures: [
      "Centered Playfair Display name header above delicate gold contact divider (#B08D57)",
      "Symmetrical side-lined section headings (— Experience —)",
      "Warm Lora body serif offering comfortable long-form summary legibility",
      "Clean single-column page proportions tuned for crisp editorial margins",
    ],
    customizationNotes: [
      "Customize gold divider accent (#B08D57), base typography size, and vertical rhythm",
      "Toggle section visibility and reorder sections freely without disturbing symmetry",
      "Embeds crisp typography cleanly inside exported A4 vector PDFs",
    ],
    faqs: [
      {
        question: "Who should choose Elegant Serif Gold over Classic ATS Executive?",
        answer:
          "Both are single-column serif layouts; Elegant Serif Gold adds editorial flair through Playfair Display + warm brass dividers (#B08D57), ideal for design leadership, product strategy, and client-facing consulting.",
      },
      {
        question: "Will the Playfair Display and Lora fonts render correctly in my downloaded PDF?",
        answer:
          "Yes. Our server/client PDF generation embeds the rendered stylesheet and font metrics cleanly so headings and flanked dividers appear exactly as previewed.",
      },
    ],
  },
};
