import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ExternalLink, Monitor, Moon, Smartphone, Sparkles, Sun } from "lucide-react";

import { PortfolioRenderer } from "@/components/portfolios/PortfolioRenderer";
import {
  COMMON_COLOR_PRESETS,
  getDefaultDesignSettings,
  getTemplateCustomizationConfig,
} from "@/components/portfolios/customization/templateCustomizationConfig";
import { SHOWCASE_DEMO_PORTFOLIO } from "@/components/portfolios/common/PortfolioTemplateShowcaseCard";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";
import type { Portfolio, PortfolioTemplateId } from "@/types/portfolio";

export interface PortfolioLiveStagePreviewProps {
  templateId: PortfolioTemplateId;
  templateName: string;
  initialTheme?: "light" | "dark";
  initialColor?: string;
  initialFont?: string;
  showFullScreenButton?: boolean;
  showUseTemplateButton?: boolean;
}

export function PortfolioLiveStagePreview({
  templateId,
  templateName,
  initialTheme,
  initialColor,
  initialFont,
  showFullScreenButton = true,
  showUseTemplateButton = true,
}: PortfolioLiveStagePreviewProps) {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  const capability = useMemo(() => getTemplateCustomizationConfig(templateId), [templateId]);
  const defaults = useMemo(() => getDefaultDesignSettings(templateId), [templateId]);

  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [theme, setTheme] = useState<"light" | "dark">(
    initialTheme || (defaults.theme === "dark" ? "dark" : "light"),
  );
  const [primaryColor, setPrimaryColor] = useState<string>(
    initialColor || defaults.primaryColor || "#e3141f",
  );
  const [fontFamily, setFontFamily] = useState<string>(
    initialFont || defaults.fontFamily || "Inter",
  );

  // Sync defaults when caller switches selected template
  const [trackedTemplate, setTrackedTemplate] = useState<PortfolioTemplateId>(templateId);
  if (trackedTemplate !== templateId) {
    setTrackedTemplate(templateId);
    setTheme(initialTheme || (defaults.theme === "dark" ? "dark" : "light"));
    setPrimaryColor(initialColor || defaults.primaryColor || "#e3141f");
    setFontFamily(initialFont || defaults.fontFamily || "Inter");
  }

  const previewPortfolio: Portfolio = useMemo(
    () => ({
      ...SHOWCASE_DEMO_PORTFOLIO,
      design: {
        ...defaults,
        template: templateId,
        theme,
        primaryColor,
        fontFamily,
      },
    }),
    [defaults, fontFamily, primaryColor, templateId, theme],
  );

  const ctaHref =
    isAuthenticated || !REQUIRE_AUTH ? `/portfolios?template=${templateId}` : "/login";

  return (
    <div className="rounded-3xl border border-border/80 bg-card dark:bg-[#161618] shadow-sm overflow-hidden">
      {/* Stage Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-muted/35 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Viewport Switcher */}
          <div
            role="group"
            aria-label="Preview device width"
            className="inline-flex items-center rounded-lg border border-border/70 bg-background p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              aria-pressed={viewport === "desktop"}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewport === "desktop"
                  ? "bg-foreground text-background shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              aria-pressed={viewport === "mobile"}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewport === "mobile"
                  ? "bg-foreground text-background shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden />
              <span>Mobile</span>
            </button>
          </div>

          {/* Theme Toggle */}
          {capability.supportsThemeToggle && (
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label={`Switch preview to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-500" aria-hidden />
                  <span>Dark</span>
                </>
              )}
            </button>
          )}

          {/* Accent Swatches */}
          {capability.supportsColorAccent && (
            <div className="hidden sm:flex items-center gap-1 rounded-lg border border-border/70 bg-background px-1.5 py-1">
              {COMMON_COLOR_PRESETS.slice(0, 5).map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => setPrimaryColor(preset.hex)}
                  aria-label={`Apply ${preset.name} accent color`}
                  title={preset.name}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full cursor-pointer hover:bg-muted/60"
                >
                  <span
                    className={`h-4 w-4 rounded-full transition-transform ${
                      primaryColor.toLowerCase() === preset.hex.toLowerCase()
                        ? "ring-2 ring-foreground ring-offset-1 scale-110"
                        : ""
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                </button>
              ))}
            </div>
          )}

          {/* Font Quick Switch */}
          {capability.supportsTypography && capability.supportedFonts.length > 1 && (
            <select
              id="preview-font-family"
              name="fontFamily"
              aria-label="Preview font family"
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value)}
              className="hidden md:inline-block rounded-lg border border-border/70 bg-background px-2.5 py-1 text-xs font-medium text-foreground cursor-pointer"
            >
              {capability.supportedFonts.map((font) => (
                <option key={font} value={font}>
                  Font: {font}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showFullScreenButton && (
            <Button asChild variant="outline" size="sm" className="h-8 rounded-lg text-xs">
              <Link
                to={`/portfolio-templates/${templateId}/preview`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                <span>Full-Page Preview</span>
              </Link>
            </Button>
          )}
          {showUseTemplateButton && (
            <Button asChild size="sm" className="h-8 rounded-lg text-xs font-semibold">
              <Link to={ctaHref} className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                <span>Use {templateName}</span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Live Preview Canvas (aria-hidden + inert so embedded portfolio links/headings stay outside accessibility tree) */}
      <div className="bg-muted/25 p-3 sm:p-5 flex justify-center">
        <div
          className={`relative overflow-y-auto overflow-x-hidden rounded-2xl border border-border bg-background shadow-md transition-all duration-300 ${
            viewport === "mobile"
              ? "w-full max-w-[390px] h-[580px] ring-4 ring-foreground/5"
              : "w-full h-[540px] sm:h-[620px]"
          }`}
        >
          <div aria-hidden="true" inert>
            <PortfolioRenderer
              portfolio={previewPortfolio}
              previewMode={viewport}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
