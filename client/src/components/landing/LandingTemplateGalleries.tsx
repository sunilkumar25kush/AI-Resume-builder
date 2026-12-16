import { Link } from "react-router";
import { ArrowRight, FileText, Globe } from "lucide-react";

import { SHOWCASE_TEMPLATES } from "@/components/portfolios/common/PortfolioTemplateShowcaseCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TEMPLATES } from "@/templates";

export function LandingTemplateGalleries() {
  const featuredPortfolios = SHOWCASE_TEMPLATES.slice(0, 5);

  return (
    <div className="divide-y divide-border/60">
      {/* 7. Resume Templates Gallery (all 10 templates) */}
      <section className="py-18 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-2">
              Resume Templates Gallery
            </span>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
              All 10 ATS-ready resume templates
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-2xl">
              From single-column monochrome ATS layouts to structured two-column developer formats—inspect any template live before creating your resume.
            </p>
          </div>
          <Button asChild variant="outline" className="rounded-xl w-fit shrink-0">
            <Link to="/resume-templates" className="inline-flex items-center gap-2">
              <FileText className="h-4 w-4" aria-hidden />
              <span>View All 10 Templates</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {TEMPLATES.map((tpl) => (
            <Link
              key={tpl.id}
              to={`/resume-templates/${tpl.id}`}
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-card dark:bg-[#181818] p-4 transition-colors hover:border-primary/50"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="h-2 w-8 rounded-full"
                    style={{ backgroundColor: tpl.defaultTheme.accentColor }}
                  />
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {tpl.reference}
                  </Badge>
                </div>
                <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                  {tpl.name}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                  {tpl.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary pt-2 border-t border-border/60">
                Preview template
                <ArrowRight className="h-3 w-3" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 8. Portfolio Templates Gallery (5 featured + link to full gallery) */}
      <section className="py-18 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold block mb-2">
              Portfolio Templates Gallery
            </span>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
              Interactive developer portfolio themes
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-2xl">
              Preview responsive developer websites generated automatically from your resume—ready for custom public slugs or clean code export.
            </p>
          </div>
          <Button asChild variant="outline" className="rounded-xl w-fit shrink-0">
            <Link to="/portfolio-templates" className="inline-flex items-center gap-2">
              <Globe className="h-4 w-4" aria-hidden />
              <span>Browse Portfolio Gallery</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {featuredPortfolios.map((tpl) => (
            <Link
              key={tpl.id}
              to={`/portfolio-templates/${tpl.id}`}
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-card dark:bg-[#181818] p-4 transition-colors hover:border-primary/50"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="h-2 w-8 rounded-full"
                    style={{ backgroundColor: tpl.primaryColor }}
                  />
                  <Badge variant="secondary" className="text-[10px] capitalize">
                    {tpl.category}
                  </Badge>
                </div>
                <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                  {tpl.name}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                  {tpl.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary pt-2 border-t border-border/60">
                Live preview
                <ArrowRight className="h-3 w-3" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
