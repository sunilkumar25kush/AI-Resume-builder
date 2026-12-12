import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, FileText, FolderOpen, ScanSearch, Search, X } from "lucide-react";
import { toast } from "@/lib/toast";

import { getApiErrorMessage } from "@/api/client";
import { jdsApi } from "@/api/jds";
import { resumesApi } from "@/api/resumes";
import { Ring, TextDots } from "@/components/loading-ui";
import { UploadDropzone } from "@/components/resumes/UploadDropzone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useJdsStore } from "@/stores/jds";
import type { JobDescription, Resume } from "@/types";

export type ExperienceLevel = "fresher" | "junior" | "senior";

const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string; hint: string }[] = [
  { value: "fresher", label: "Fresher", hint: "0 years — campus / first job" },
  { value: "junior", label: "1-3 Years", hint: "Early career" },
  { value: "senior", label: "Senior", hint: "5+ years — leadership" },
];

/** Wizard Step 1 — target job title + experience level. */
export function StepTarget({
  targetTitle,
  setTargetTitle,
  experienceLevel,
  setExperienceLevel,
}: {
  targetTitle: string;
  setTargetTitle: (value: string) => void;
  experienceLevel: ExperienceLevel;
  setExperienceLevel: (value: ExperienceLevel) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="wizard-title" className="text-sm font-medium">
          Target job title
        </label>
        <Input
          id="wizard-title"
          value={targetTitle}
          onChange={(event) => setTargetTitle(event.target.value)}
          placeholder="e.g. Frontend React Developer"
          maxLength={200}
        />
        <p className="text-xs text-muted-foreground">Used to tailor the summary and file name. Leave empty to infer from the job description.</p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Experience level</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {EXPERIENCE_LEVELS.map((level) => (
            <button
              key={level.value}
              type="button"
              aria-pressed={experienceLevel === level.value}
              onClick={() => setExperienceLevel(level.value)}
              className={cn(
                "flex flex-col gap-1 rounded-xl border p-4 text-left transition-colors",
                experienceLevel === level.value
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:border-primary/50",
              )}
            >
              <span className="font-semibold">{level.label}</span>
              <span className="text-xs text-muted-foreground">{level.hint}</span>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** Wizard Step 2 — existing resume? Yes → upload; No → fresher path. */
export function StepResume({
  hasResume,
  setHasResume,
  resume,
  setResume,
}: {
  hasResume: boolean | null;
  setHasResume: (value: boolean | null) => void;
  resume: Resume | null;
  setResume: (value: Resume | null) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (file: File) => {
    if (uploading) return;
    setUploading(true);
    setError(null);
    setProgress(0);
    try {
      const uploaded = await resumesApi.upload(file, setProgress);
      setResume(uploaded);
      toast.success("Resume uploaded and parsed");
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      setProgress(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          aria-pressed={hasResume === true}
          onClick={() => {
            setError(null);
            setHasResume(true);
          }}
          className={cn(
            "flex flex-col gap-1 rounded-xl border p-4 text-left transition-colors",
            hasResume === true ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:border-primary/50",
          )}
        >
          <span className="font-semibold">Yes, I have a resume</span>
          <span className="text-xs text-muted-foreground">Upload it — AI optimizes it against the job description</span>
        </button>
        <button
          type="button"
          aria-pressed={hasResume === false}
          onClick={() => {
            setError(null);
            setHasResume(false);
          }}
          className={cn(
            "flex flex-col gap-1 rounded-xl border p-4 text-left transition-colors",
            hasResume === false ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:border-primary/50",
          )}
        >
          <span className="font-semibold">No, start fresh</span>
          <span className="text-xs text-muted-foreground">AI builds a fresher-friendly resume from the job description</span>
        </button>
      </div>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive" role="alert">
          {error}
        </div>
      ) : null}

      {hasResume === true ? (
        resume ? (
          <Card className="border-emerald-200 bg-emerald-50/50">
            <CardContent className="flex items-center gap-3 p-4">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{resume.fileName}</p>
                <p className="text-xs text-muted-foreground">Parsed — {resume.parsedData?.skills?.length ?? 0} skills extracted</p>
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label="Remove resume" onClick={() => setResume(null)}>
                <X className="h-4 w-4" aria-hidden />
              </Button>
            </CardContent>
          </Card>
        ) : (
          <UploadDropzone
            uploading={uploading}
            progress={progress}
            onFile={(file) => void onFile(file)}
            copyTitle="Drag & drop your existing resume"
            copyHint="or click to browse — PDF or DOCX, up to 10 MB"
            ariaLabel="Upload existing resume"
          />
        )
      ) : null}
    </div>
  );
}

/** Wizard Step 3 — optional job description: paste text, upload PDF/DOCX/TXT, or pick an already parsed JD. */
export function StepJd({
  jd,
  setJd,
}: {
  jd: JobDescription | null;
  setJd: (value: JobDescription | null) => void;
}) {
  const { items: savedJds, loading: loadingSavedJds, fetch: fetchJds, prepend: prependJd } = useJdsStore();
  const [tab, setTab] = useState("paste");
  const [text, setText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchJds();
  }, [fetchJds]);

  const filteredSavedJds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedJds;
    return savedJds.filter((item) => {
      const hay = [item.title, item.company, item.fileName, ...(item.skills ?? [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [savedJds, searchQuery]);

  const onPaste = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const parsed = await jdsApi.createFromText(text);
      prependJd(parsed);
      setJd(parsed);
      toast.success("Job description parsed");
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (file: File) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const parsed = await jdsApi.uploadFile(file, setProgress);
      prependJd(parsed);
      setJd(parsed);
      toast.success("Job description uploaded and parsed");
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  if (jd) {
    return (
      <div className="flex flex-col gap-3">
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardContent className="flex items-center gap-3 p-4">
            <ScanSearch className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {jd.title || jd.fileName || "Job description"}
                {jd.company ? ` — ${jd.company}` : ""}
              </p>
              <p className="text-xs text-muted-foreground">
                {jd.skills?.length ?? 0} skills · {jd.responsibilities?.length ?? 0} responsibilities · {jd.atsKeywords?.length ?? 0} ATS keywords
              </p>
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label="Remove job description" onClick={() => setJd(null)}>
              <X className="h-4 w-4" aria-hidden />
            </Button>
          </CardContent>
        </Card>
        <p className="text-xs text-muted-foreground">
          Job description selected — click Next to continue, or remove it to pick a different one or skip.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive" role="alert">
          {error}
        </div>
      ) : null}

      <Tabs value={tab} onValueChange={(val: string) => { setError(null); setTab(val); }}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="paste" className="px-2 text-xs sm:text-sm">
            <ClipboardList className="mr-1.5 h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">Paste text</span>
          </TabsTrigger>
          <TabsTrigger value="upload" className="px-2 text-xs sm:text-sm">
            <FileText className="mr-1.5 h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">Upload file</span>
          </TabsTrigger>
          <TabsTrigger value="saved" className="px-2 text-xs sm:text-sm">
            <FolderOpen className="mr-1.5 h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">Saved{savedJds.length > 0 ? ` (${savedJds.length})` : ""}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="paste" className="flex flex-col gap-3">
          <Textarea
            value={text}
            onChange={(event) => {
              if (error) setError(null);
              setText(event.target.value);
            }}
            placeholder="Paste the full job description here…"
            rows={10}
            maxLength={50000}
            aria-label="Job description text"
          />
          <Button type="button" onClick={() => void onPaste()} disabled={busy || !text.trim()}>
            {busy ? <Ring className="mr-1.5 h-4 w-4" aria-hidden /> : null}
            {busy ? <TextDots>Thinking</TextDots> : "Parse job description"}
          </Button>
        </TabsContent>

        <TabsContent value="upload">
          <UploadDropzone
            uploading={busy}
            progress={progress}
            onFile={(file) => void onFile(file)}
            accept=".pdf,.docx,.txt"
            copyTitle="Drag & drop the job description"
            copyHint="or click to browse — PDF, DOCX or TXT, up to 10 MB"
            ariaLabel="Upload job description"
          />
        </TabsContent>

        <TabsContent value="saved" className="flex flex-col gap-3">
          {loadingSavedJds && savedJds.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground">
              <Ring className="h-5 w-5 text-primary" aria-hidden />
              <span>Loading saved job descriptions…</span>
            </div>
          ) : savedJds.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No parsed job descriptions saved yet. Paste or upload a job description, or click Next to continue without one.
            </div>
          ) : (
            <>
              {savedJds.length > 3 ? (
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search saved job descriptions by title, company, or skill…"
                    className="pl-9"
                    aria-label="Search saved job descriptions"
                  />
                </div>
              ) : null}

              {filteredSavedJds.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No saved job descriptions match "{searchQuery}".
                </p>
              ) : (
                <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
                  {filteredSavedJds.map((item) => (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => {
                        setJd(item);
                        toast.success("Job description selected");
                      }}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 text-left transition-colors hover:border-primary/60 hover:bg-primary/5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.title || item.fileName || "Untitled Job Description"}
                          {item.company ? ` — ${item.company}` : ""}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {item.skills?.length ?? 0} skills · {item.atsKeywords?.length ?? 0} keywords
                          {item.createdAt ? ` · ${new Date(item.createdAt).toLocaleDateString()}` : ""}
                        </p>
                      </div>
                      <Badge variant="outline" className="shrink-0">
                        Select
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

      <p className="text-xs text-muted-foreground">
        Optional — select a saved JD, paste text, or upload a file, or click <span className="font-medium text-foreground">Next</span> to continue without a job description.
      </p>
    </div>
  );
}
