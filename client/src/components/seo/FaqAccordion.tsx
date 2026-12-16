import { useState } from "react";
import { ChevronDown } from "lucide-react";

export interface PublicFaqItem {
  question: string;
  answer: string;
}

export function FaqAccordion({ items }: { items: PublicFaqItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.question}
            className="rounded-2xl border border-border/80 bg-card/60 dark:bg-[#181818] overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx((prev) => (prev === idx ? null : idx))}
              className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-muted/30 transition-colors cursor-pointer"
            >
              <span className="text-sm sm:text-base font-semibold text-foreground">
                {item.question}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-foreground" : ""
                }`}
                aria-hidden
              />
            </button>
            {isOpen ? (
              <div className="px-5 pb-5 pt-0.5 text-sm text-muted-foreground leading-relaxed">
                {item.answer}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
