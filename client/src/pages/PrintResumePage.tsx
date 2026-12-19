import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { apiClient } from "@/api/client";
import { PageSeo } from "@/components/seo/PageSeo";
import { useTemplatesStore } from "@/stores/templates";
import { getCustomizationCssVariables, getCustomizationClassNames } from "@/utils/customization";
import type { Resume } from "@/types";
import "@/styles/resume-canvas.css";

export default function PrintResumePage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const densityParam = searchParams.get("density") || "density-1";
  const atsMode = searchParams.get("atsMode") === "true";
  const autoPrint = searchParams.get("autoPrint") === "true";

  const [resume, setResume] = useState<Resume | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  // Parse optional theme overrides
  let theme: { accentColor?: string; fontSize?: string } = {};
  const themeParam = searchParams.get("theme");
  if (themeParam) {
    try {
      theme = JSON.parse(decodeURIComponent(themeParam));
    } catch {
      theme = {};
    }
  }

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const url = `/resumes/${id}/print-preview${token ? `?token=${encodeURIComponent(token)}` : ""}`;
    apiClient
      .get(url)
      .then((res) => {
        if (!cancelled) {
          setResume(res.data.data.resume);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.message || err.message || "Failed to load resume for printing");
        }
      });

    // Wait for fonts to be ready
    if (document.fonts) {
      document.fonts.ready.then(() => {
        if (!cancelled) setFontsLoaded(true);
      });
    } else {
      setFontsLoaded(true);
    }

    return () => {
      cancelled = true;
    };
  }, [id, token]);

  useEffect(() => {
    if (autoPrint && resume && fontsLoaded) {
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [autoPrint, resume, fontsLoaded]);

  if (error) {
    return (
      <div className="p-8 text-center text-red-600 font-sans">
        <h2 className="text-xl font-bold mb-2">Print Error</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!resume) {
    return (
      <div className="p-8 text-center text-neutral-500 font-sans">
        <p>Loading resume for print...</p>
      </div>
    );
  }

  const effectiveTemplate = atsMode ? "classic-ats-executive" : resume.template;
  const serverResolved = (
    resume as Resume & { resolvedTemplate?: { baseRendererId?: string; designTokens?: Record<string, unknown> } }
  ).resolvedTemplate;
  const templateDef = useTemplatesStore.getState().resolveResumeRenderer(effectiveTemplate, atsMode ? null : serverResolved);
  const TemplateComponent = templateDef.component;
  const effectiveCustomization = atsMode
    ? {
      ...(resume.customization ?? {}),
      showPhoto: false,
      accentColor: "#000000",
      headerLayout: "center" as const,
    }
    : {
      ...(templateDef.designTokens.fontFamily ? { fontFamily: templateDef.designTokens.fontFamily } : {}),
      ...(templateDef.designTokens.headerLayout
        ? { headerLayout: templateDef.designTokens.headerLayout as "split" | "center" | "left" }
        : {}),
      ...(templateDef.designTokens.showPhoto !== undefined ? { showPhoto: templateDef.designTokens.showPhoto } : {}),
      ...(resume.customization ?? {}),
    };

  const mergedTheme = {
    ...templateDef.defaultTheme,
    accentColor: atsMode
      ? "#000000"
      : effectiveCustomization?.accentColor || theme.accentColor || templateDef.defaultTheme.accentColor,
    fontSize:
      effectiveCustomization?.baseFontSize ||
      effectiveCustomization?.fontSize ||
      theme.fontSize ||
      templateDef.defaultTheme.fontSize,
    ...(atsMode ? {} : theme),
  };

  const customCssVariables = getCustomizationCssVariables(effectiveCustomization, mergedTheme.accentColor);

  return (
    <div
      id="print-root"
      className={`resume-print-canvas ${atsMode ? "density-1" : densityParam} resume-custom-container ${getCustomizationClassNames(effectiveCustomization)}`}
      style={{
        width: "210mm",
        margin: "0 auto",
        backgroundColor: "#ffffff",
        minHeight: "auto",
        position: "relative",
        ...customCssVariables,
      }}
    >
      <PageSeo title="Print Preview | ResumeBuddy" description="Resume print preview" noindex />
      <TemplateComponent data={resume.parsedData} theme={mergedTheme} customization={effectiveCustomization} />

      {/* Puppeteer wait marker: rendered when fonts and data are completely loaded */}
      {fontsLoaded && <div id="print-ready" style={{ display: "none" }} data-status="ready" />}
    </div>
  );
}
