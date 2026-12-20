import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { LANDING_FAQS } from "@/data/faqs";
import { usePublicContentStore } from "@/stores/publicContent";

export function LandingFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const cmsFaqs = usePublicContentStore((s) => s.content?.faqs);
  const landingFaqs =
    cmsFaqs && cmsFaqs.length > 0
      ? cmsFaqs.filter((f) => f.showOnLanding)
      : LANDING_FAQS;
  const visibleFaqs = landingFaqs.length > 0 ? landingFaqs : LANDING_FAQS;

  const toggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section id="faq" className="py-20 md:py-24 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto flex flex-col items-center">
        {/* Section Header */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-muted/40 text-muted-foreground text-xs font-medium mb-4">
          <HelpCircle className="h-3.5 w-3.5" />
          <span>Frequently Asked Questions</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-foreground text-center max-w-2xl text-balance">
          Everything you need to know before you build
        </h2>

        <p className="mt-4 text-sm sm:text-base text-muted-foreground text-center max-w-xl text-pretty">
          Clear answers about ATS compatibility, developer portfolio hosting, code export, and privacy standards.
        </p>

        {/* FAQ Accordion List */}
        <div className="mt-12 w-full flex flex-col gap-3">
          {visibleFaqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.question}
                className="rounded-2xl border border-border bg-card/60 dark:bg-[#181818] overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between p-5 sm:p-6 text-left cursor-pointer hover:bg-muted/30 focus:outline-hidden focus-visible:bg-muted/40 transition-colors"
                >
                  <span className="text-base sm:text-lg font-medium text-foreground pr-4 text-balance">
                    {faq.question}
                  </span>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-background dark:bg-[#272727] text-muted-foreground transition-transform duration-300 ${
                      isOpen ? "rotate-180 text-foreground" : ""
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-6 pt-1 text-sm sm:text-base text-muted-foreground leading-relaxed text-pretty">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
