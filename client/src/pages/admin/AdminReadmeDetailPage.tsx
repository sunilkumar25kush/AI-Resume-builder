import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  FileCode,
  FileCode2,
  Laptop,
  Moon,
  Smartphone,
  Sun,
  User as UserIcon,
} from "lucide-react";

import { adminApi, type AdminReadmeDetailsResponse } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { EmptyState } from "@/components/common/EmptyState";
import { compileReadmeToMarkdown, getDefaultSections } from "@/components/githubReadme/compiler";
import { ReadmeMarkdownPreview } from "@/components/githubReadme/ReadmeMarkdownPreview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ROLE_LABELS } from "@/constants/roles";
import { toast } from "@/lib/toast";
import type { GithubReadmeTemplateId } from "@/types";

export default function AdminReadmeDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [details, setDetails] = useState<AdminReadmeDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<"preview" | "raw">("preview");
  const [githubTheme, setGithubTheme] = useState<"dark" | "light">("dark");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [copied, setCopied] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getReadmeDetails(id);
      setDetails(data);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const markdown = useMemo(() => {
    const rm = details?.previewReadme;
    if (!rm) return "";
    if (rm.content?.trim()) return rm.content;
    const sections =
      Array.isArray(rm.sections) && rm.sections.length > 0
        ? rm.sections
        : getDefaultSections((rm.template as GithubReadmeTemplateId) || "developer-tech-stack");
    return compileReadmeToMarkdown({ ...rm, sections });
  }, [details]);

  const handleCopy = () => {
    if (!markdown) return;
    void navigator.clipboard.writeText(markdown);
    setCopied(true);
    toast.success("README Markdown copied to clipboard");
    setTimeout(() => setCopied(false), 1800);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/readmes">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Back to GitHub READMEs
          </Link>
        </Button>
        <EmptyState
          icon={FileCode2}
          title="Unable to load GitHub README"
          description={error || "The requested GitHub README record could not be found."}
        />
      </div>
    );
  }

  const { metadata, owner } = details;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/readmes">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Back to GitHub READMEs
          </Link>
        </Button>
        <span className="font-mono text-[11px] text-muted-foreground">ID: {metadata.id}</span>
      </div>

      {/* Header & Owner Summary */}
      <Card className="border-border/75 shadow-2xs">
        <CardContent className="p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight truncate">{metadata.title}</h1>
              <Badge variant={metadata.status === "published" ? "default" : "secondary"} className="text-[11px]">
                {metadata.status}
              </Badge>
              <Badge variant="outline" className="font-mono text-[11px]">
                {metadata.template}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {owner && (
                <Link to={`/admin/users/${owner.id}`} className="inline-flex items-center gap-1 hover:text-foreground">
                  <UserIcon className="h-3.5 w-3.5" aria-hidden />
                  <span>
                    {owner.name} ({owner.email}) · {owner.role ? ROLE_LABELS[owner.role] : "User"}
                  </span>
                </Link>
              )}
              {metadata.githubUsername && <span>· GitHub: @{metadata.githubUsername}</span>}
              <span>· Updated {new Date(metadata.updatedAt).toLocaleString()}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border bg-muted/40 p-1">
              <Button
                type="button"
                size="sm"
                variant={viewMode === "preview" ? "secondary" : "ghost"}
                onClick={() => setViewMode("preview")}
                className="h-7 px-2.5 text-xs gap-1"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden />
                Rendered
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === "raw" ? "secondary" : "ghost"}
                onClick={() => setViewMode("raw")}
                className="h-7 px-2.5 text-xs gap-1"
              >
                <FileCode className="h-3.5 w-3.5" aria-hidden />
                Raw Markdown
              </Button>
            </div>

            {viewMode === "preview" && (
              <>
                <div className="flex items-center rounded-lg border bg-muted/40 p-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={githubTheme === "dark" ? "secondary" : "ghost"}
                    onClick={() => setGithubTheme("dark")}
                    className="h-7 px-2 text-xs"
                    aria-label="GitHub dark preview theme"
                  >
                    <Moon className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={githubTheme === "light" ? "secondary" : "ghost"}
                    onClick={() => setGithubTheme("light")}
                    className="h-7 px-2 text-xs"
                    aria-label="GitHub light preview theme"
                  >
                    <Sun className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </div>

                <div className="flex items-center rounded-lg border bg-muted/40 p-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={device === "desktop" ? "secondary" : "ghost"}
                    onClick={() => setDevice("desktop")}
                    className="h-7 px-2 text-xs"
                    aria-label="Desktop width preview"
                  >
                    <Laptop className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={device === "mobile" ? "secondary" : "ghost"}
                    onClick={() => setDevice("mobile")}
                    className="h-7 px-2 text-xs"
                    aria-label="Mobile width preview"
                  >
                    <Smartphone className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </div>
              </>
            )}

            <Button type="button" size="sm" variant="outline" onClick={handleCopy} className="h-8 text-xs">
              {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" aria-hidden /> : <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
              {copied ? "Copied" : "Copy Markdown"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Full Rendered README Preview */}
      <Card className="border-border/75 shadow-2xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {viewMode === "preview" ? "Live GitHub Profile README Preview" : "Raw README.md Source"}
          </CardTitle>
          <CardDescription className="text-xs">
            {markdown.length} characters · Source: {metadata.sourceOption}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center p-4 sm:p-6 bg-muted/25 rounded-b-xl overflow-x-auto">
          {viewMode === "raw" ? (
            <pre className="w-full p-5 text-xs font-mono bg-neutral-950 text-neutral-100 rounded-xl border overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {markdown || "Empty Markdown"}
            </pre>
          ) : (
            <div
              className={`w-full transition-all duration-200 rounded-xl border shadow-lg overflow-hidden ${
                device === "mobile" ? "max-w-[420px]" : "max-w-5xl"
              } ${githubTheme === "dark" ? "bg-[#0d1117] border-[#30363d]" : "bg-white border-[#d0d7de]"}`}
            >
              <div
                className={`px-4 py-2.5 border-b flex items-center justify-between text-xs font-mono ${
                  githubTheme === "dark"
                    ? "bg-[#161b22] border-[#30363d] text-[#8b949e]"
                    : "bg-[#f6f8fa] border-[#d0d7de] text-[#57606a]"
                }`}
              >
                <span>{metadata.githubUsername || owner?.name || "user"} / README.md</span>
                <Badge variant="outline" className="text-[10px]">
                  {githubTheme}
                </Badge>
              </div>
              <div className="p-5 sm:p-8">
                <ReadmeMarkdownPreview
                  markdown={markdown}
                  title={metadata.title}
                  theme={githubTheme}
                  showToolbar={false}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
