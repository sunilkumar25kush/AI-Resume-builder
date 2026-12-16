import { Link, useParams } from "react-router";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";

import { ResumePreview } from "@/components/resumes/ResumePreview";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";
import { TEMPLATES, getTemplateById, sampleResume } from "@/templates";

export default function ResumeTemplateDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  const template = getTemplateById(slug);
  const related = TEMPLATES.filter((t) => t.id !== template.id).slice(0, 3);

  return (
    <>
      <PageSeo
        title={`${template.name} Resume Template — Preview & Customize | ResumeBuddy`}
        description={`${template.description} Preview ${template.name} at full A4 scale and export clean PDF or DOCX resumes.`}
        path={`/resume-templates/${template.id}`}
        schema={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${template.name} Resume Template`,
          description: template.description,
        }}
      />

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-16">
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm" className="-ml-2 text-xs text-muted-foreground">
            <Link to="/resume-templates" className="inline-flex items-center gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              All Resume Templates
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.35fr] lg:items-start">
          <div className="flex flex-col gap-5">
            <Badge variant="secondary" className="w-fit text-xs">
              Template {template.reference}
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
              {template.name}
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed">
              {template.description}
            </p>

            <div className="flex flex-col gap-2.5 rounded-2xl border border-border/80 bg-muted/30 p-5 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden />
                <span>A4 vector PDF &amp; Microsoft Word (.docx) export</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden />
                <span>Customizable accent color, base font size &amp; section ordering</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden />
                <span>Switch templates anytime without re-entering career data</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="lg" className="rounded-xl font-semibold">
                <Link
                  to={isAuthenticated || !REQUIRE_AUTH ? `/wizard?template=${template.id}` : "/login"}
                  className="inline-flex items-center gap-2"
                >
                  Use This Template
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-xl">
                <Link to="/ats-resume-checker">Check Resume ATS Score</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border/80 bg-muted/30 p-4 sm:p-6">
            <div className="mx-auto max-w-[680px] overflow-hidden rounded-xl border border-border bg-white shadow-sm">
              <ResumePreview data={sampleResume} template={template.id} theme={template.defaultTheme} />
            </div>
          </div>
        </div>

        {/* Related Templates */}
        <div className="mt-16 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight mb-6">Explore more templates</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`/resume-templates/${item.id}`}
                className="rounded-2xl border border-border/80 bg-card/60 p-5 transition-colors hover:border-primary/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{item.name}</span>
                  <Badge variant="outline" className="text-[11px]">{item.reference}</Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{item.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
