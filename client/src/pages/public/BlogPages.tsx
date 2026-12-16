import { Link, useParams } from "react-router";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Clock } from "lucide-react";

import { LandingCta } from "@/components/landing/LandingCta";
import { PageSeo } from "@/components/seo/PageSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { BLOG_POSTS } from "@/data/blogPosts";

export function BlogIndexPage() {
  return (
    <>
      <PageSeo
        title="Blog — ATS Resume & Developer Portfolio Guides | ResumeBuddy"
        description="Engineering career guides on ATS resume parsing, quantifying impact metrics truthfully, developer portfolios, and GitHub profile READMEs."
        path="/blog"
        schema={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "ResumeBuddy Engineering Career Blog",
          description: "Practical guides on ATS optimization, resumes, portfolios, and GitHub READMEs.",
        }}
      />

      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 pb-12">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            <BookOpen className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Engineering Career Guides
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
            Resume, ATS &amp; Developer Portfolio Playbooks
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground">
            Practical, research-backed guides on clearing automated screening and showcasing engineering work clearly.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {BLOG_POSTS.map((post) => (
            <Card key={post.slug} className="flex flex-col border-border/80 bg-card/60">
              <CardHeader>
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-1">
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
                <p className="text-sm text-muted-foreground leading-relaxed">{post.description}</p>
              </CardContent>
              <CardFooter className="flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden />
                  {post.publishedAt}
                </span>
                <Link
                  to={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Read article
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      <LandingCta />
    </>
  );
}

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const post = BLOG_POSTS.find((p) => p.slug === slug);

  if (!post) {
    return (
      <>
        <PageSeo
          title="Article Not Found | ResumeBuddy Blog"
          description="The requested article could not be found."
          path={`/blog/${slug ?? ""}`}
          noindex
        />
        <section className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-semibold">Article Not Found</h1>
          <p className="text-sm text-muted-foreground">
            The blog post you requested does not exist or may have moved.
          </p>
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/blog">Back to All Articles</Link>
          </Button>
        </section>
      </>
    );
  }

  return (
    <>
      <PageSeo
        title={`${post.title} | ResumeBuddy`}
        description={post.description}
        path={`/blog/${post.slug}`}
        type="article"
        schema={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.description,
          datePublished: post.publishedAt,
          author: { "@type": "Organization", name: post.author },
        }}
      />

      <article className="mx-auto max-w-3xl px-4 sm:px-6 pt-6 pb-16">
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm" className="-ml-2 text-xs text-muted-foreground">
            <Link to="/blog" className="inline-flex items-center gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              All Articles
            </Link>
          </Button>
        </div>

        <header className="space-y-4 border-b border-border pb-8">
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <Badge variant="secondary">{post.category}</Badge>
            <span>{post.publishedAt}</span>
            <span>·</span>
            <span>{post.readingTime}</span>
            <span>·</span>
            <span>{post.author}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground leading-tight">
            {post.title}
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            {post.description}
          </p>
        </header>

        <div className="mt-8 space-y-8">
          {post.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                {section.heading}
              </h2>
              {section.paragraphs.map((p, idx) => (
                <p key={idx} className="text-base text-muted-foreground leading-relaxed">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-border/80 bg-muted/40 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm font-medium text-foreground">
            Ready to put these guidelines into practice on your own resume?
          </p>
          <Button asChild className="rounded-xl shrink-0">
            <Link to={post.relatedCta.to} className="inline-flex items-center gap-2">
              {post.relatedCta.label}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
        </div>
      </article>
    </>
  );
}
