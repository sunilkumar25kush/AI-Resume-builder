export interface FaqItem {
  question: string;
  answer: string;
}

export const LANDING_FAQS: FaqItem[] = [
  {
    question: "How accurate is the deterministic ATS scoring algorithm?",
    answer:
      "Our parser checks the exact criteria used by modern Applicant Tracking Systems such as Greenhouse, Lever, and Workday. It evaluates section hierarchy, standard job title conventions, contact data completeness, measurable metric density, and keyword frequency. Because it uses deterministic rules alongside AI semantic analysis, you get repeatable and actionable scores instead of random guesses.",
  },
  {
    question: "Can I export my developer portfolio to raw code?",
    answer:
      "Yes. Every portfolio can be published to an instant public URL or exported as a production clean React and Tailwind bundle. You retain complete ownership of your code, markup, and assets with zero vendor lock in.",
  },
  {
    question: "What file formats can I download for my resumes?",
    answer:
      "You can export clean vector PDF documents optimized for automated ATS parsers as well as formatted DOCX files. Both export engines preserve font metrics, margins, and column layouts without visual degradation.",
  },
  {
    question: "Do you sell or share my resume data with recruiters or third parties?",
    answer:
      "No. Your resume data, contact information, career history, and portfolio content remain strictly private. We do not monetize candidate data, we do not train public models on your personal documents, and we never share your profile without your explicit action.",
  },
  {
    question: "How does the AI tailor my resume to specific job descriptions?",
    answer:
      "You paste a job description or select an existing target role. The system extracts hard technical skills, tools, required certifications, and core competencies. It then suggests measurable bullet points and rephrased achievements tailored to those exact requirements while preserving your true experience.",
  },
  {
    question: "Can I use a custom domain or URL slug for my portfolio?",
    answer:
      "Yes. You can claim a unique handle such as /p/yourname immediately. You can update your custom slug, toggle public indexation, configure Open Graph social preview cards, and customize SEO titles directly from your portfolio settings.",
  },
  {
    question: "What is included in the free plan forever?",
    answer:
      "The free plan includes complete access to create and download ATS resumes, live portfolio website generation, access to multiple design templates, and unlimited deterministic ATS score audits. No credit card is required to sign up.",
  },
  {
    question: "How does live portfolio hosting work?",
    answer:
      "Every generated portfolio is immediately hosted on high speed global edge servers. When you update your projects, skills, or bio in the editor, your live site refreshes instantly with sub 100 millisecond response times.",
  },
];
