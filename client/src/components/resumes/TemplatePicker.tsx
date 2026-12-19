import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Crown } from "lucide-react";
import { sampleResume } from "@/templates";
import { resolveAvatarUrl } from "@/lib/utils";
import { useTemplatesStore, type DynamicResumeTemplateEntry } from "@/stores/templates";
import type { ResumeTemplate } from "@/types";

interface TemplatePickerProps {
  value: ResumeTemplate;
  onChange: (template: ResumeTemplate) => void;
  theme?: {
    accentColor?: string;
    fontSize?: string;
  };
  onThemeChange?: (theme: { accentColor?: string; fontSize?: string }) => void;
}

/**
 * Scaled thumbnail card rendering either the uploaded preview image OR the REAL
 * template component with sample data.
 */
function ScaledTemplateThumbnail({
  template,
}: {
  template: DynamicResumeTemplateEntry;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.18);

  useEffect(() => {
    if (!containerRef.current) return;
    const update = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth;
        if (width > 0) {
          setScale(width / 794);
        }
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  if (template.previewImage) {
    return (
      <div
        ref={containerRef}
        className="w-full aspect-[794/1050] overflow-hidden rounded-md border border-neutral-200/90 bg-white relative shadow-2xs"
      >
        <img
          src={resolveAvatarUrl(template.previewImage)}
          alt={`${template.name} preview`}
          className="h-full w-full object-cover object-top"
          loading="lazy"
        />
      </div>
    );
  }

  const Component = template.component;

  return (
    <div
      ref={containerRef}
      className="w-full aspect-[794/1050] overflow-hidden rounded-md border border-neutral-200/90 bg-white relative shadow-2xs"
    >
      <div
        className="pointer-events-none select-none origin-top-left absolute top-0 left-0"
        style={{
          width: "794px",
          minHeight: "1123px",
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
        }}
      >
        <Component data={sampleResume} theme={template.defaultTheme} />
      </div>
    </div>
  );
}

export function TemplatePicker({ value, onChange, theme, onThemeChange }: TemplatePickerProps) {
  const fetchTemplates = useTemplatesStore((s) => s.fetchTemplates);
  const getActiveResumeTemplates = useTemplatesStore((s) => s.getActiveResumeTemplates);
  const items = useTemplatesStore((s) => s.items);

  useEffect(() => {
    void fetchTemplates();
  }, [fetchTemplates]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const activeTemplates = useMemo(() => getActiveResumeTemplates(), [getActiveResumeTemplates, items]);
  const activeId = activeTemplates.find((t) => t.slug === value)?.slug || value;

  return (
    <div className="space-y-4">
      <div
        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
        role="radiogroup"
        aria-label="Resume template"
      >
        {activeTemplates.map((template) => {
          const selected = template.slug === activeId;
          const displayRef = template.badge || template.reference || null;

          return (
            <button
              key={template.slug}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                onChange(template.slug as ResumeTemplate);
                if (onThemeChange && template.defaultTheme) {
                  onThemeChange({
                    accentColor: template.defaultTheme.accentColor,
                    fontSize: theme?.fontSize || template.defaultTheme.fontSize || "14px",
                  });
                }
              }}
              className={`group relative flex flex-col rounded-xl border p-2.5 text-left transition-all hover:shadow-md cursor-pointer overflow-hidden ${
                selected
                  ? "border-primary bg-primary/[0.03] ring-2 ring-primary shadow-sm"
                  : "border-border hover:border-neutral-400 bg-card"
              }`}
            >
              {/* Reference / Tier Badges */}
              <div className="absolute top-2 left-2 z-10 flex items-center gap-1 select-none">
                {displayRef && (
                  <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-md bg-background/90 backdrop-blur-xs text-foreground/80 shadow-xs border border-border/70">
                    {displayRef}
                  </span>
                )}
                {template.tier === "premium" && (
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-500/90 text-white shadow-xs">
                    <Crown className="h-2.5 w-2.5" aria-hidden />
                    Pro
                  </span>
                )}
              </div>

              {/* Selected indicator check badge (top-right) */}
              {selected && (
                <span className="absolute top-2 right-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm ring-2 ring-background">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              )}

              {/* Real Scaled Down Live Render Thumbnail */}
              <div className="mb-2 w-full overflow-hidden rounded-md transition-transform group-hover:scale-[1.02]">
                <ScaledTemplateThumbnail template={template} />
              </div>

              {/* Title & Description with full width and zero overlap */}
              <div className="w-full min-w-0 mt-0.5">
                <div
                  className={`text-[12.5px] font-bold leading-snug truncate ${
                    selected ? "text-primary" : "text-foreground group-hover:text-primary transition-colors"
                  }`}
                  title={template.name}
                >
                  {template.name}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                  {template.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Theme Tweaks (Accent & Font Size) */}
      {onThemeChange && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border bg-muted/30 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">Accent Color:</span>
            <div className="flex items-center gap-1.5">
              {["#C2185B", "#2B3450", "#000000", "#0F4C81", "#7C3AED", "#B08D57", "#4F46E5", "#1D4ED8"].map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => onThemeChange({ ...theme, accentColor: color })}
                  className={`h-5 w-5 rounded-full border border-black/10 transition-transform ${
                    theme?.accentColor === color ? "scale-125 ring-2 ring-primary ring-offset-1" : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Select accent ${color}`}
                />
              ))}
              <input
                type="color"
                value={theme?.accentColor || "#1D4ED8"}
                onChange={(e) => onThemeChange({ ...theme, accentColor: e.target.value })}
                className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                title="Custom color"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">Font Size:</span>
            <div className="flex rounded border bg-background p-0.5">
              {[
                { label: "Compact", size: "13px" },
                { label: "Standard", size: "14px" },
                { label: "Spacious", size: "15px" },
              ].map((opt) => (
                <button
                  key={opt.size}
                  type="button"
                  onClick={() => onThemeChange({ ...theme, fontSize: opt.size })}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                    (theme?.fontSize || "14px") === opt.size
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
