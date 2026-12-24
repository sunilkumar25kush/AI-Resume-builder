import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Copy,
  List,
  Search,
  Share2,
  Sparkles,
  User,
} from "lucide-react";

import { blogApi, type BlogPostRecord } from "@/api/blog";
import { LandingCta } from "@/components/landing/LandingCta";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BLOG_POSTS } from "@/data/blogPosts";

const ARTICLES_PER_PAGE = 4;

function formatDateLabel(value?: string | null): string {
  if (!value) return "Unpublished";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value).slice(0, 10);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function ArticleCard({ post }: { post: BlogPostRecord }) {
  return (
    <Card className="flex flex-col overflow-hidden border-border/80 bg-card/70 transition-colors hover:border-primary/40">
      {post.featuredImage && (
        <Link to={`/blog/${post.slug}`} className="block aspect-[16/9] overflow-hidden border-b border-border/60 bg-muted">
          <img
            src={post.featuredImage}
            alt={post.featuredImageAlt || post.title}
            width={1200}
            height={630}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
          />
        </Link>
      )}
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-1.5">
          <Badge variant="outline">{post.category}</Badge>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {post.readingTime}
          </span>
        </div>
        <CardTitle className="text-lg leading-snug">
          <Link to={`/blog/${post.slug}`} className="hover:text-primary transition-colors">
            {post.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{post.description}</p>
      </CardContent>
      <CardFooter className="flex items-center justify-between gap-2 border-t border-border/60 pt-4 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 truncate">
            <User className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {post.author}
          </span>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Calendar className="h-3.5 w-3.5" aria-hidden />
            {formatDateLabel(post.publishedAt)}
          </span>
        </div>
        <Link
          to={`/blog/${post.slug}`}
          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline shrink-0"
        >
          Read
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </CardFooter>
    </Card>
  );
}

export function BlogIndexPage() {
  const [posts, setPosts] = useState<BlogPostRecord[]>(BLOG_POSTS);
  const [categories, setCategories] = useState<string[]>(() =>
    Array.from(new Set(BLOG_POSTS.map((p) => p.category))).sort(),
  );
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await blogApi.listPublished({ limit: 50 });
        if (active && Array.isArray(res.posts) && res.posts.length > 0) {
          setPosts(res.posts);
          setCategories(res.categories);
        }
      } catch {
        // Keep curated static fallback posts if API is unreachable
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const featuredPosts = useMemo(
    () => posts.filter((p) => p.featured).slice(0, 2),
    [posts],
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const catMatch = activeCategory === "all" || post.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.description.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q) ||
        (post.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, posts, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / ARTICLES_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedPosts = useMemo(
    () =>
      filteredPosts.slice(
        (safePage - 1) * ARTICLES_PER_PAGE,
        safePage * ARTICLES_PER_PAGE,
      ),
    [filteredPosts, safePage],
  );

  const showFeaturedSpotlight =
    activeCategory === "all" && searchQuery.trim() === "" && safePage === 1 && featuredPosts.length > 0;

  return (
    <>
      <PageSeo
        title="Blog — ATS Resume & Developer Portfolio Guides | ResumeBuddy"
        description="Research-backed engineering career guides on ATS resume parsing, quantifying impact metrics truthfully, developer portfolios, and GitHub profile READMEs."
        path="/blog"
        image="/blog/ats-parsing-guide.svg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ]}
        schema={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "ResumeBuddy Engineering Career Blog",
          description: "Practical guides on ATS optimization, resumes, portfolios, and GitHub READMEs.",
        }}
      />

      {/* Blog Hero Section */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-12 space-y-10">
        <div className="mx-auto max-w-3xl text-center space-y-4">
          <Badge variant="secondary" className="px-3 py-1 text-xs font-medium">
            <BookOpen className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Engineering Career Guides · {posts.length} Articles
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground text-balance">
            Resume, ATS &amp; Developer Portfolio Playbooks
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground text-pretty">
            Original, fact-checked guides on clearing Applicant Tracking Systems, writing truthful engineering bullets, and building standout developer sites.
          </p>

          {/* Search Bar & Category Filters */}
          <div className="pt-2 space-y-4">
            <div className="relative mx-auto max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id="blog-search"
                name="blogSearch"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search articles, ATS, portfolio, GitHub..."
                aria-label="Search blog articles"
                className="pl-9 rounded-xl"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Filter articles by category">
              <Button
                type="button"
                size="sm"
                variant={activeCategory === "all" ? "default" : "outline"}
                onClick={() => {
                  setActiveCategory("all");
                  setPage(1);
                }}
                className="rounded-full text-xs"
              >
                All Categories
              </Button>
              {categories.map((cat) => (
                <Button
                  key={cat}
                  type="button"
                  size="sm"
                  variant={activeCategory === cat ? "default" : "outline"}
                  onClick={() => {
                    setActiveCategory(cat);
                    setPage(1);
                  }}
                  className="rounded-full text-xs"
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Featured Articles */}
        {showFeaturedSpotlight && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden />
                Featured Guides
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {featuredPosts.map((post) => (
                <ArticleCard key={post.slug} post={post} />
              ))}
            </div>
          </div>
        )}

        {/* Latest / Filtered Articles */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {activeCategory === "all" && !searchQuery.trim()
                ? "Latest Articles"
                : `${filteredPosts.length} Matching Article${filteredPosts.length === 1 ? "" : "s"}`}
            </h2>
            {loading && <span className="text-xs text-muted-foreground">Refreshing feed…</span>}
          </div>

          {paginatedPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-3">
              <p className="text-sm font-medium text-foreground">No matching articles found</p>
              <p className="text-xs text-muted-foreground">
                Try clearing your search filter or picking another category.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveCategory("all");
                  setSearchQuery("");
                  setPage(1);
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {paginatedPosts.map((post) => (
                <ArticleCard key={post.slug} post={post} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav aria-label="Blog pagination" className="flex items-center justify-center gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl text-xs"
              >
                Previous
              </Button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                <Button
                  key={num}
                  type="button"
                  size="sm"
                  variant={num === safePage ? "default" : "outline"}
                  onClick={() => setPage(num)}
                  aria-current={num === safePage ? "page" : undefined}
                  className="h-8 w-8 rounded-xl p-0 text-xs"
                >
                  {num}
                </Button>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-xl text-xs"
              >
                Next
              </Button>
            </nav>
          )}
        </div>
      </section>

      <LandingCta />
    </>
  );
}

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPostRecord | null>(() => {
    const fallback = BLOG_POSTS.find((p) => p.slug === slug);
    return fallback && fallback.status === "published" ? fallback : null;
  });
  const [allPosts, setAllPosts] = useState<BlogPostRecord[]>(BLOG_POSTS);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const [fetchedPost, listRes] = await Promise.all([
          blogApi.getPublishedBySlug(slug || ""),
          blogApi.listPublished({ limit: 20 }).catch(() => null),
        ]);
        if (active) {
          setPost(fetchedPost);
          if (listRes?.posts?.length) {
            setAllPosts(listRes.posts);
          }
        }
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (active) {
          if (status === 404) {
            setPost(null);
            setNotFound(true);
          } else {
            const fallback = BLOG_POSTS.find((p) => p.slug === slug);
            if (fallback) {
              setPost(fallback);
            } else {
              setNotFound(true);
            }
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  const relatedArticles = useMemo(() => {
    if (!post) return [];
    const others = allPosts.filter((p) => p.slug !== post.slug && p.status === "published");
    const sameCategory = others.filter((p) => p.category === post.category);
    const diffCategory = others.filter((p) => p.category !== post.category);
    return [...sameCategory, ...diffCategory].slice(0, 3);
  }, [allPosts, post]);

  if (notFound || (!loading && !post)) {
    return (
      <>
        <PageSeo
          title="404 — Article Not Found | ResumeBuddy Blog"
          description="The requested article could not be found or is not published."
          path={`/blog/${slug ?? ""}`}
          noindex
        />
        <section className="mx-auto max-w-2xl px-4 py-20 text-center space-y-5">
          <Badge variant="outline">404 — Article Not Found</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            We could not find that article
          </h1>
          <p className="text-sm text-muted-foreground">
            The blog post you requested may have moved, or is currently saved as an unpublished draft.
          </p>
          <Button asChild className="rounded-xl">
            <Link to="/blog">Browse All Published Articles</Link>
          </Button>
        </section>
      </>
    );
  }

  if (!post) {
    return (
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16 space-y-6">
        <div className="h-8 w-40 rounded bg-muted animate-pulse" />
        <div className="h-12 w-3/4 rounded bg-muted animate-pulse" />
        <div className="aspect-[16/9] rounded-2xl bg-muted animate-pulse" />
      </section>
    );
  }

  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://ai-resume-builder-client-three.vercel.app";
  const articleUrl = `${origin}/blog/${post.slug}`;
  const ogImage = post.featuredImage || "/blog/ats-parsing-guide.svg";
  const absoluteOgImage = ogImage.startsWith("http") ? ogImage : `${origin}${ogImage}`;
  const publishedIso = post.publishedAt || new Date().toISOString();
  const modifiedIso = post.updatedAt || publishedIso;

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(articleUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const shareText = encodeURIComponent(post.title);
  const shareUrlEncoded = encodeURIComponent(articleUrl);

  return (
    <>
      <PageSeo
        title={post.seoTitle || `${post.title} | ResumeBuddy`}
        description={post.metaDescription || post.description}
        path={`/blog/${post.slug}`}
        type="article"
        image={ogImage}
        publishedTime={publishedIso}
        modifiedTime={modifiedIso}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.metaDescription || post.description,
            image: [absoluteOgImage],
            datePublished: publishedIso,
            dateModified: modifiedIso,
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": articleUrl,
            },
            author: {
              "@type": post.author === "ResumeBuddy Editorial" ? "Organization" : "Person",
              name: post.author,
            },
            publisher: {
              "@type": "Organization",
              name: "ResumeBuddy",
              logo: {
                "@type": "ImageObject",
                url: `${origin}/icon-512.png`,
              },
            },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
              { "@type": "ListItem", position: 2, name: "Blog", item: `${origin}/blog` },
              { "@type": "ListItem", position: 3, name: post.title, item: articleUrl },
            ],
          },
        ]}
      />

      <article className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-16">
        {/* Breadcrumb Navigation */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <Link to="/blog" className="hover:text-foreground transition-colors">
              Blog
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="font-medium text-foreground truncate max-w-[260px] sm:max-w-md">
              {post.title}
            </span>
          </nav>

          <Button asChild variant="ghost" size="sm" className="text-xs text-muted-foreground">
            <Link to="/blog" className="inline-flex items-center gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              All Articles
            </Link>
          </Button>
        </div>

        {/* Main 2-column reading + sticky ToC shell */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_270px] lg:items-start">
          <div className="min-w-0 space-y-8">
            <header className="space-y-5 border-b border-border pb-8">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
                <Badge variant="secondary">{post.category}</Badge>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden />
                  Published {formatDateLabel(post.publishedAt)}
                </span>
                {post.updatedAt && (
                  <>
                    <span aria-hidden>·</span>
                    <span>Updated {formatDateLabel(post.updatedAt)}</span>
                  </>
                )}
                <span aria-hidden>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden />
                  {post.readingTime}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground leading-tight">
                {post.title}
              </h1>

              {/* Introduction */}
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                {post.description}
              </p>

              {/* Author + Social Share Row */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-xs">
                    {post.author.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-xs">
                    <p className="font-semibold text-foreground">{post.author}</p>
                    <p className="text-muted-foreground">{post.authorRole || "Editorial Team"}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center gap-1 text-muted-foreground mr-1">
                    <Share2 className="h-3.5 w-3.5" aria-hidden />
                    Share:
                  </span>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrlEncoded}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-border px-2.5 py-1 hover:bg-muted transition-colors"
                  >
                    X / Twitter
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrlEncoded}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-border px-2.5 py-1 hover:bg-muted transition-colors"
                  >
                    LinkedIn
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 hover:bg-muted transition-colors cursor-pointer"
                  >
                    {copiedUrl ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedUrl ? "Copied" : "Copy link"}</span>
                  </button>
                </div>
              </div>
            </header>

            {/* Featured Image */}
            {post.featuredImage && (
              <figure className="overflow-hidden rounded-2xl border border-border/80 bg-muted shadow-xs">
                <img
                  src={post.featuredImage}
                  alt={post.featuredImageAlt || post.title}
                  width={1200}
                  height={630}
                  fetchPriority="high"
                  decoding="async"
                  className="aspect-[16/9] w-full object-cover"
                />
              </figure>
            )}

            {/* Mobile Table of Contents */}
            {post.sections.length > 0 && (
              <nav
                aria-label="Article table of contents"
                className="rounded-2xl border border-border/80 bg-muted/30 p-4 lg:hidden space-y-2"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <List className="h-3.5 w-3.5" aria-hidden />
                  On This Page
                </p>
                <ul className="space-y-1.5 text-sm">
                  {post.sections.map((section) => (
                    <li key={section.id} className={section.level === 3 ? "pl-4" : ""}>
                      <a
                        href={`#${section.id}`}
                        className="text-muted-foreground hover:text-primary transition-colors block"
                      >
                        {section.heading}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {/* Article Body (H2 & H3 Hierarchy) */}
            <div className="space-y-8">
              {post.sections.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-24 space-y-3">
                  {section.level === 3 ? (
                    <h3 className="text-lg font-semibold tracking-tight text-foreground">
                      {section.heading}
                    </h3>
                  ) : (
                    <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                      {section.heading}
                    </h2>
                  )}
                  {section.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-base text-muted-foreground leading-relaxed">
                      {p}
                    </p>
                  ))}
                </section>
              ))}
            </div>

            {/* Contextual Product Links */}
            <div className="rounded-2xl border border-border/80 bg-muted/35 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Put this playbook into practice
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Apply these techniques directly inside ResumeBuddy tools.
                  </p>
                </div>
                <Button asChild className="rounded-xl w-full sm:w-auto sm:shrink-0 h-auto min-h-9 py-2.5 whitespace-normal text-center">
                  <Link to={post.relatedCta.to} className="inline-flex items-center justify-center gap-2">
                    <span>{post.relatedCta.label}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                  </Link>
                </Button>
              </div>
              <div className="flex flex-wrap gap-3 border-t border-border/60 pt-3 text-xs">
                <Link to="/ai-resume-builder" className="text-primary hover:underline font-medium">
                  AI Resume Builder →
                </Link>
                <Link to="/ats-resume-checker" className="text-primary hover:underline font-medium">
                  ATS Resume Checker →
                </Link>
                <Link to="/portfolio-builder" className="text-primary hover:underline font-medium">
                  Portfolio Builder →
                </Link>
                <Link to="/github-readme-generator" className="text-primary hover:underline font-medium">
                  GitHub README Generator →
                </Link>
              </div>
            </div>
          </div>

          {/* Desktop Sticky Table of Contents & Tags */}
          <aside className="hidden lg:block sticky top-24 space-y-5">
            {post.sections.length > 0 && (
              <nav
                aria-label="Table of contents"
                className="rounded-2xl border border-border/80 bg-card p-5 space-y-3"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <List className="h-3.5 w-3.5" aria-hidden />
                  Table of Contents
                </p>
                <ul className="space-y-2 text-xs leading-relaxed">
                  {post.sections.map((section) => (
                    <li key={section.id} className={section.level === 3 ? "pl-3 border-l border-border" : ""}>
                      <a
                        href={`#${section.id}`}
                        className="text-muted-foreground hover:text-primary transition-colors block"
                      >
                        {section.heading}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {(post.tags || []).length > 0 && (
              <div className="rounded-2xl border border-border/80 bg-card p-5 space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Topics
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(post.tags || []).map((tag) => (
                    <Badge key={tag} variant="outline" className="text-[11px]">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Related Articles */}
        {relatedArticles.length > 0 && (
          <div className="mt-16 border-t border-border pt-10 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                Related Career Articles
              </h2>
              <Link to="/blog" className="text-xs font-medium text-primary hover:underline">
                View all articles →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedArticles.map((item) => (
                <ArticleCard key={item.slug} post={item} />
              ))}
            </div>
          </div>
        )}
      </article>

      <LandingCta />
    </>
  );
}
