import { motion } from "framer-motion";
import { CheckCircle2, Download, FileCheck, Layers, Quote, Sparkles } from "lucide-react";

import { usePublicContentStore } from "@/stores/publicContent";

export function LandingBenefits() {
  const rawTestimonials = usePublicContentStore((s) => s.content?.homepage?.testimonials);
  const testimonials = rawTestimonials ?? [];
  const benefits = [
    {
      icon: FileCheck,
      headline: "Higher interview callback rates",
      detail: "Match your qualifications against any job description with instant keyword analysis and gap verification before submitting.",
      metric: "94% target match rate",
      caption: "Deterministic keyword gap & impact scoring",
    },
    {
      icon: Sparkles,
      headline: "Live interactive project proof",
      detail: "Transform parsed resume achievements into a responsive developer portfolio website with custom public web links.",
      metric: "1 click generation",
      caption: "Verified across modern web browsers",
    },
    {
      icon: Layers,
      headline: "Format fidelity preserved across devices",
      detail: "Generate pixel accurate A4 PDF documents and editable Word files without accidental line overflows or broken margins.",
      metric: "100% layout consistency",
      caption: "Pixel-accurate A4 print & Word formatting",
    },
    {
      icon: Download,
      headline: "Zero vendor lock in with full code export",
      detail: "Download full standalone React source code or prebuilt static website archives to host on GitHub Pages or Vercel for free.",
      metric: "React 19 & Tailwind v4",
      caption: "Standard static export ready for GitHub Pages and Vercel",
    },
  ];

  return (
    <section id="benefits" className="py-20 sm:py-28 px-4 sm:px-6 max-w-7xl mx-auto scroll-mt-20">
      <div className="max-w-[740px] mx-auto text-center mb-14">
        <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-2.5">
          Measurable Outcomes · The Engineering Standard
        </span>
        <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight leading-[1.16] text-foreground [text-wrap:balance]">
          Engineered for technical careers and verified by hiring teams
        </h2>
        <p className="mt-4 text-sm sm:text-base text-muted-foreground leading-relaxed [text-wrap:pretty]">
          A targeted resume gets you past the automated screen. A live portfolio gets you the engineering
          offer — recruiters scan resumes for 6 seconds, while hiring managers open portfolios to verify
          code architecture, live demos, and real contributions.
        </p>

        {/* Single overarching ATS verification subheader */}
        <div className="mt-5 inline-flex items-center justify-center gap-2 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Verified across modern Applicant Tracking Systems</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {benefits.map((b, idx) => {
          const Icon = b.icon;
          return (
            <motion.div
              key={b.headline}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: idx * 0.08 }}
              className="rounded-2xl border border-border/80 bg-card dark:bg-[#181818] p-6 sm:p-8 flex flex-col justify-between gap-6 hover:border-primary/40 transition-colors shadow-2xs group"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-mono font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-600/25">
                    {b.metric}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-foreground tracking-tight">
                    {b.headline}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed [text-wrap:pretty]">
                    {b.detail}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-border/60 text-xs font-medium text-muted-foreground">
                <span>{b.caption}</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {testimonials.length > 0 && (
        <div className="mt-16 space-y-6">
          <div className="text-center space-y-1.5">
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold">
              Community Feedback
            </span>
            <h3 className="text-2xl font-semibold tracking-tight text-foreground">
              Engineers shipping better applications
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-border/80 bg-card dark:bg-[#181818] p-6 flex flex-col justify-between gap-4 shadow-2xs"
              >
                <div className="space-y-3">
                  <Quote className="h-4 w-4 text-primary/70" aria-hidden />
                  <p className="text-sm text-foreground leading-relaxed">{t.quote}</p>
                </div>
                <div className="flex items-center gap-3 border-t border-border/60 pt-3">
                  {t.avatarUrl ? (
                    <img
                      src={t.avatarUrl}
                      alt={t.author}
                      className="h-9 w-9 rounded-full object-cover border"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{t.author}</p>
                    {(t.role || t.company) && (
                      <p className="text-[11px] text-muted-foreground truncate">
                        {[t.role, t.company].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
