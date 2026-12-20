import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  BookOpen,
  FileText,
  Gauge,
  GitPullRequest,
  Globe,
  HelpCircle,
  MessageSquarePlus,
  Plus,
  Send,
} from "lucide-react";

import type { SupportCategory, SupportPriority, SupportStatus } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { supportApi, type UserSupportTicket } from "@/api/support";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/stores/auth";

const GUIDES = [
  {
    title: "Creating & Editing Resumes",
    description: "Use Create New Resume to upload PDF/DOCX into an editable review, build from scratch across 10 templates, or tailor directly to a job posting.",
    icon: FileText,
    href: "/resumes/new",
    cta: "Open Create Flow",
  },
  {
    title: "ATS Score & Resume Intelligence",
    description: "Scores reflect actual ATS structure checks and keyword overlap against your saved job descriptions — resumes with no analysis show Not analyzed.",
    icon: Gauge,
    href: "/intelligence",
    cta: "Open Resume Intelligence",
  },
  {
    title: "Developer Portfolio Websites",
    description: "Generate a responsive developer portfolio from any saved resume or upload, customize themes and colors, publish live at /p/:slug, or export ZIP code.",
    icon: Globe,
    href: "/portfolios",
    cta: "Open Portfolios",
  },
  {
    title: "GitHub Profile README Generator",
    description: "Pick from 17 README styles, inspect live GitHub preview rendering, validate Markdown links, download ZIP bundles, or publish to your profile repository.",
    icon: GitPullRequest,
    href: "/github-readme",
    cta: "Open README Builder",
  },
];

const CATEGORY_LABELS: Record<SupportCategory, string> = {
  support_request: "Support Request",
  bug_report: "Bug Report",
  feature_request: "Feature Request",
  feedback: "User Feedback",
};

const STATUS_LABELS: Record<SupportStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  waiting_for_user: "Waiting for User",
  resolved: "Resolved",
  closed: "Closed",
};

export default function HelpSupportPage() {
  const isAuthenticated = useAuthStore((s) => s.status === "authenticated");

  const [category, setCategory] = useState<SupportCategory>("support_request");
  const [priority, setPriority] = useState<SupportPriority>("medium");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [myTickets, setMyTickets] = useState<UserSupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const loadMyTickets = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingTickets(true);
    try {
      const list = await supportApi.listMine();
      setMyTickets(list);
    } catch {
      // keep silent on initial load
    } finally {
      setLoadingTickets(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadMyTickets();
  }, [loadMyTickets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 4) {
      toast.error("Please provide a subject of at least 4 characters.");
      return;
    }
    if (message.trim().length < 15) {
      toast.error("Please describe your feedback or issue in at least 15 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await supportApi.create({
        category,
        priority,
        subject: subject.trim(),
        message: message.trim(),
      });
      toast.success("Submitted! Support administrators have been notified.");
      setSubject("");
      setMessage("");
      await loadMyTickets();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <HelpCircle className="h-6 w-6 text-primary" aria-hidden />
            Help & Support
          </h1>
          <p className="text-sm text-muted-foreground">
            Quick guides, troubleshooting tips, and direct feedback, bug report, feature request, and support submission.
          </p>
        </div>
        <Button asChild size="sm" className="w-fit shrink-0">
          <Link to="/resumes/new">
            <Plus className="mr-1.5 h-4 w-4" aria-hidden />
            Create New Resume
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {GUIDES.map(({ title, description, icon: Icon, href, cta }) => (
          <Card key={title} className="flex flex-col justify-between">
            <CardHeader>
              <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <Button asChild variant="outline" size="sm">
                <Link to={href}>{cta}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Submit Feedback / Bug / Feature / Support Ticket */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquarePlus className="h-4 w-4 text-primary" aria-hidden />
              Submit Feedback or Support Request
            </CardTitle>
            <CardDescription>
              Send bug reports, feature requests, product feedback, or account support inquiries directly to our team.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isAuthenticated ? (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="support-category">Category</Label>
                    <select
                      id="support-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as SupportCategory)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="support_request">Support Request</option>
                      <option value="bug_report">Bug Report</option>
                      <option value="feature_request">Feature Request</option>
                      <option value="feedback">User Feedback</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="support-priority">Urgency</Label>
                    <select
                      id="support-priority"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as SupportPriority)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="support-subject">Subject</Label>
                  <Input
                    id="support-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your issue or suggestion"
                    maxLength={140}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="support-message">Details</Label>
                  <Textarea
                    id="support-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Include steps to reproduce, resume/portfolio details, or feedback..."
                    maxLength={3000}
                  />
                </div>

                <Button type="submit" disabled={submitting} size="sm">
                  <Send className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  {submitting ? "Submitting..." : "Submit Ticket"}
                </Button>
              </form>
            ) : (
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>Use our public Contact &amp; Support page to submit questions, bug reports, or feedback.</p>
                <Button asChild size="sm" variant="outline">
                  <Link to="/contact">Open Contact Page</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base">Your Recent Submissions ({myTickets.length})</CardTitle>
            <CardDescription>Live ticket status and replies from the support team.</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingTickets ? (
              <p className="text-xs text-muted-foreground">Loading your tickets...</p>
            ) : myTickets.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No tickets submitted yet. Any inquiry, bug report, or feature request you send will appear here.
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {myTickets.map((t) => (
                  <div key={t._id} className="rounded-lg border p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium truncate">
                        #{t.referenceId} · {t.subject}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px]">
                          {CATEGORY_LABELS[t.category] || t.topic}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {STATUS_LABELS[t.status] || t.status}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{t.message}</p>
                    {t.replies && t.replies.length > 0 && (
                      <div className="mt-2 rounded-md bg-muted/60 p-2 space-y-1">
                        <p className="text-[11px] font-medium text-foreground">
                          Latest Staff Reply ({t.replies[t.replies.length - 1].authorName}):
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t.replies[t.replies.length - 1].message}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-primary" aria-hidden />
            Troubleshooting Notes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            • <strong>Resume uploads</strong>: Only selectable-text <code>.pdf</code> and <code>.docx</code> files up to <code>10 MB</code> are supported. Scanned image-only PDFs cannot be extracted automatically.
          </p>
          <p>
            • <strong>PDF export</strong>: Uses server-side Chromium rendering for pixel-accurate A4 layout and falls back to client PDF generation if the renderer is unavailable.
          </p>
          <p>
            • <strong>Account defaults</strong>: Update your contact info, target title, and social URLs under Profile so new scratch resumes pre-fill cleanly.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
