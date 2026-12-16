import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Globe } from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import {
  PortfolioTemplateShowcaseCard,
  SHOWCASE_TEMPLATES,
} from "@/components/portfolios/common/PortfolioTemplateShowcaseCard";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { REQUIRE_AUTH } from "@/constants";
import { useAuthStore } from "@/stores/auth";
import type { PortfolioDesignSettings } from "@/types";

const CATEGORIES = [
  { id: "all", label: "All Templates" },
  { id: "creative", label: "Creative" },
  { id: "technical", label: "Technical" },
  { id: "minimal", label: "Minimal" },
] as const;

export default function PortfolioTemplatesPublicPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["id"]>("all");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    if (category === "all") return SHOWCASE_TEMPLATES;
    return SHOWCASE_TEMPLATES.filter((t) => t.category === category);
  }, [category]);

  const toggleId = (list: string[], id: string) =>
    list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

  const handleUseTemplate = (id: PortfolioDesignSettings["template"]) => {
    if (isAuthenticated || !REQUIRE_AUTH) {
      navigate(`/portfolios?template=${id}`);
    } else {
      navigate("/login");
    }
  };

  return (
    <>
      <PageSeo
        title="Developer Portfolio Templates — 8 Interactive Themes | ResumeBuddy"
        description="Preview all 8 interactive developer portfolio templates including Kinetic Editorial, Spotlight, Poster, Doodle Scrapbook, DevPort Cosmic, and One-Page Résumé."
        path="/portfolio-templates"
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "ResumeBuddy Developer Portfolio Templates",
          description: "Collection of 8 interactive developer portfolio website templates.",
        }}
      />

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-12">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            <Globe className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            {SHOWCASE_TEMPLATES.length} Portfolio Templates
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance">
            Developer portfolio website templates ready in one click
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground text-pretty">
            Preview any theme live, populate it automatically from your resume, and publish to a custom URL or export clean React code.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {CATEGORIES.map((cat) => (
              <Button
                key={cat.id}
                type="button"
                variant={category === cat.id ? "default" : "outline"}
                size="sm"
                onClick={() => setCategory(cat.id)}
                className="rounded-full text-xs"
              >
                {cat.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isLiked = likedIds.includes(item.id);
            const isBookmarked = bookmarkedIds.includes(item.id);
            return (
              <PortfolioTemplateShowcaseCard
                key={item.id}
                template={item}
                liked={isLiked}
                likeCount={item.defaultLikes + (isLiked ? 1 : 0)}
                bookmarked={isBookmarked}
                onToggleLike={(id) => setLikedIds((prev) => toggleId(prev, id))}
                onToggleBookmark={(id) => setBookmarkedIds((prev) => toggleId(prev, id))}
                onUseTemplate={handleUseTemplate}
              />
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/portfolio-builder">Learn how Portfolio Generation works</Link>
          </Button>
        </div>
      </section>

      <LandingCta />
    </>
  );
}
