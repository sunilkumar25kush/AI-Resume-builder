import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, FilePlus2, Info, Loader2 } from "lucide-react";

import { getApiErrorMessage } from "@/api/client";
import { resumesApi } from "@/api/resumes";
import { TemplatePicker } from "@/components/resumes/TemplatePicker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/lib/toast";
import { useResumesStore } from "@/stores/resumes";
import type { ResumeTemplate } from "@/types";

export interface ScratchResumeFlowProps {
  initialTemplate?: ResumeTemplate;
}

export function ScratchResumeFlow({ initialTemplate }: ScratchResumeFlowProps) {
  const navigate = useNavigate();
  const prependResume = useResumesStore((s) => s.prepend);
  const updateResumeInStore = useResumesStore((s) => s.update);

  const [template, setTemplate] = useState<ResumeTemplate>(initialTemplate || "classic-rose-serif");

  useEffect(() => {
    if (initialTemplate) {
      setTemplate(initialTemplate);
    }
  }, [initialTemplate]);
  const [resumeTitle, setResumeTitle] = useState("");
  const [fullName, setFullName] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (creating) return;
    setCreating(true);
    try {
      let resume = await resumesApi.createBlank(template);
      prependResume(resume);

      const trimmedTitle = resumeTitle.trim();
      const trimmedName = fullName.trim();
      const trimmedRole = targetRole.trim();

      if (trimmedTitle || trimmedName || trimmedRole) {
        resume = await resumesApi.update(resume._id, {
          ...(trimmedTitle ? { fileName: trimmedTitle } : {}),
          ...(trimmedName || trimmedRole
            ? {
                parsedData: {
                  ...resume.parsedData,
                  ...(trimmedName ? { name: trimmedName } : {}),
                  ...(trimmedRole ? { title: trimmedRole } : {}),
                },
              }
            : {}),
        });
        updateResumeInStore(resume);
      }

      toast.success("Blank resume created — opening live editor");
      navigate(`/resumes/${resume._id}/edit`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Optional Starter Details</CardTitle>
          <CardDescription>
            Leave blank to start completely fresh or auto-fill defaults from your profile, then fill everything in the live editor.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="scratch-title">Resume Title (optional)</Label>
            <Input
              id="scratch-title"
              value={resumeTitle}
              onChange={(e) => setResumeTitle(e.target.value)}
              placeholder="e.g. Full-Stack Resume 2026"
              maxLength={200}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="scratch-name">Full Name (optional)</Label>
            <Input
              id="scratch-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Alex Mercer"
              maxLength={120}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="scratch-role">Target Role (optional)</Label>
            <Input
              id="scratch-role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Software Engineer"
              maxLength={120}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FilePlus2 className="h-4 w-4 text-primary" aria-hidden />
            Choose Template (10 Templates)
          </CardTitle>
          <CardDescription>
            All 10 resume templates support live customization (fonts, sizes, colors, spacing, section order) and PDF export.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <TemplatePicker value={template} onChange={setTemplate} />

          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>
              Profile contact info and social links (when configured in Profile) auto-fill automatically — you can customize every section directly in the editor.
            </p>
          </div>

          <div className="flex justify-end">
            <Button type="button" size="lg" onClick={() => void handleCreate()} disabled={creating}>
              {creating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <ArrowRight className="mr-2 h-4 w-4" aria-hidden />
              )}
              {creating ? "Creating Resume…" : "Create & Open Live Editor"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
