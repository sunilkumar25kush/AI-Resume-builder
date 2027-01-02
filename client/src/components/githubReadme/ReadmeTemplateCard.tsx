import { ArrowRight, Eye, CheckCircle2, Sparkles, Gamepad2, LayoutDashboard, Feather, Shield, Laptop, Palette } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReadmeTemplateMeta } from "@/types";

interface ReadmeTemplateCardProps {
  template: ReadmeTemplateMeta;
  onUse: (templateId: ReadmeTemplateMeta["id"]) => void;
  onPreview: (template: ReadmeTemplateMeta) => void;
}

export function ReadmeTemplateCard({ template, onUse, onPreview }: ReadmeTemplateCardProps) {
  const getTemplateIcon = () => {
    switch (template.id) {
      case "shady-creation-backend":
        return <Feather className="h-4 w-4 text-sky-300" />;
      case "anandhan-monochrome":
      case "kkyago-manga-noir":
      case "dore-void-rice":
        return <Feather className="h-4 w-4 text-zinc-200" />;
      case "mohabbat-tokyo-ghoul":
      case "edson-persona-crimson":
        return <Gamepad2 className="h-4 w-4 text-rose-400" />;
      case "gruvbox-eva-telemetry":
        return <LayoutDashboard className="h-4 w-4 text-amber-400" />;
      case "crimson-code-matrix":
        return <Shield className="h-4 w-4 text-rose-400" />;
      case "claude-data-wave":
      case "pixel-skull-hacker":
        return <Palette className="h-4 w-4 text-sky-400" />;
      default:
        return <Laptop className="h-4 w-4 text-blue-400" />;
    }
  };

  return (
    <Card className="group flex flex-col justify-between overflow-hidden border border-border/80 bg-card hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <div>
        {/* Real Asset Thumbnail Banner */}
        <div className="relative h-48 w-full overflow-hidden bg-[#0d1117] border-b border-border/60">
          {template.thumbnailUrl ? (
            <img
              src={template.thumbnailUrl}
              alt={template.name}
              className="h-full w-full object-cover object-center opacity-90 group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-muted-foreground/40" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1117] via-[#0d1117]/40 to-transparent" />

          {/* Top overlay badges */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
            <span className="px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-xs border border-white/10 font-mono text-[10px] text-neutral-300 flex items-center gap-1.5">
              {getTemplateIcon()}
              <span>README.md</span>
            </span>
            <Badge
              variant="secondary"
              className="text-[10px] font-semibold bg-black/75 text-white border border-white/15 backdrop-blur-xs"
            >
              {template.badge}
            </Badge>
          </div>

          {/* Bottom metadata strip */}
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-neutral-300 z-10">
            <span className="truncate">
              {template.sourceType === "reference" ? "Exact Reference Design" : "Original Creative Studio"}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white/10 text-white">Editable Visuals</span>
          </div>
        </div>

        <CardHeader className="p-5 pb-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold group-hover:text-primary transition-colors">
                {template.name}
              </CardTitle>
              <CardDescription className="text-xs mt-1 line-clamp-2 leading-relaxed">
                {template.description}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-5 pb-4 space-y-3">
          {template.features && (
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              {template.features.slice(0, 3).map((feat, idx) => (
                <li key={idx} className="flex items-center gap-1.5 truncate">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="truncate">{feat}</span>
                </li>
              ))}
            </ul>
          )}

          {template.tags && template.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {template.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-muted text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </div>

      <CardFooter className="p-5 pt-0 flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPreview(template)}
          className="flex-1 text-xs gap-1.5 h-8 cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Preview</span>
        </Button>
        <Button
          variant="default"
          size="sm"
          onClick={() => onUse(template.id)}
          className="flex-1 text-xs gap-1.5 h-8 cursor-pointer"
        >
          <span>Use Template</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </CardFooter>
    </Card>
  );
}

export default ReadmeTemplateCard;
