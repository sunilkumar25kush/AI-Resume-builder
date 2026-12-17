import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, CheckCircle2, FileText } from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";
import { TEMPLATES, sampleResume } from "@/templates";

function ScaledTemplatePreviewCard({ template }: { template: (typeof TEMPLATES)[number] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.32);

  useEffect(() => {
    const update = () => {
      if (ref.current?.clientWidth) {
        setScale(ref.current.clientWidth / 794);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const TemplateComponent = template.component;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative w-full aspect-[794/1060] overflow-hidden rounded-xl border border-border/80 bg-white shadow-2xs"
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
        <TemplateComponent data={sampleResume} theme={template.defaultTheme} />
      </div>
    </div>
  );
}

export default function ResumeTemplatesPublicPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  return (
    <>
      <PageSeo
        title="ATS Resume Templates — 10 Software Engineering Designs | ResumeBuddy"
        description="Browse all 10 ATS-friendly and executive resume templates. Preview live layouts, inspect formatting safety, and start editing or exporting PDF and DOCX."
        path="/resume-templates"
        image="/blog/column-layouts-comparison.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Resume Templates", path: "/resume-templates" },
        ]}
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "ResumeBuddy ATS Resume Templates",
          description: "Collection of 10 ATS-compatible and executive resume templates.",
        }}
      />

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-12">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            <FileText className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            {TEMPLATES.length} Resume Templates
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance">
            ATS-tested resume templates built for technical careers
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground text-pretty">
            Preview every template rendered with real typography and spacing before exporting to A4 PDF or editable Word DOCX.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATES.map((template) => (
            <Card key={template.id} className="flex flex-col overflow-hidden border-border/80 bg-card/60">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{template.name}</CardTitle>
                  <Badge variant="outline" className="text-[11px]">
                    {template.reference}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {template.description}
                </p>
              </CardHeader>

              <CardContent className="flex-1">
                <div
                  onClick={() => navigate(`/resume-templates/${template.id}`)}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  <ScaledTemplatePreviewCard template={template} />
                </div>
              </CardContent>

              <CardFooter className="flex items-center justify-between gap-2 border-t border-border/60 pt-4">
                <Button asChild variant="outline" size="sm" className="rounded-xl text-xs">
                  <Link to={`/resume-templates/${template.id}`}>Inspect Template</Link>
                </Button>
                <Button asChild size="sm" className="rounded-xl text-xs">
                  <Link
                    to={
                      isAuthenticated || !REQUIRE_AUTH
                        ? `/resumes/new?mode=scratch&template=${template.id}`
                        : "/login"
                    }
                    className="inline-flex items-center gap-1"
                  >
                    Use Template
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden />
            Selectable text PDF export
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden />
            Clean single-column ATS mode supported
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden />
            Customizable fonts, sizes &amp; accent colors
          </span>
        </div>
      </section>

      <LandingCta />
    </>
  );
}
