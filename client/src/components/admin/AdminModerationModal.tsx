import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, RotateCcw } from "lucide-react";

import { adminApi } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/lib/toast";

export interface ModerateContentTarget {
  kind: "resume" | "portfolio";
  mode: "remove" | "restore";
  id: string;
  title: string;
  ownerEmail?: string;
}

export function AdminModerationDialog({
  target,
  onOpenChange,
  onCompleted,
}: {
  target: ModerateContentTarget | null;
  onOpenChange: (open: boolean) => void;
  onCompleted: () => void;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setReason("");
  }, [target]);

  const isRemove = target?.mode === "remove";
  const reasonValid = !isRemove || reason.trim().length >= 3;

  const handleSubmit = async () => {
    if (!target || !reasonValid || busy) return;
    setBusy(true);
    try {
      if (target.kind === "resume") {
        if (isRemove) {
          await adminApi.removeResume(target.id, reason.trim());
          toast.success(`Removed resume "${target.title}" from user access`);
        } else {
          await adminApi.restoreResume(target.id);
          toast.success(`Restored resume "${target.title}"`);
        }
      } else if (isRemove) {
        await adminApi.removePortfolio(target.id, reason.trim());
        toast.success(`Unpublished and removed portfolio "${target.title}"`);
      } else {
        await adminApi.restorePortfolio(target.id);
        toast.success(`Restored portfolio "${target.title}"`);
      }
      onOpenChange(false);
      onCompleted();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isRemove ? (
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0" aria-hidden />
            ) : (
              <RotateCcw className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden />
            )}
            {isRemove
              ? `Remove ${target?.kind === "resume" ? "Resume" : "Portfolio"} Content?`
              : `Restore ${target?.kind === "resume" ? "Resume" : "Portfolio"}?`}
          </DialogTitle>
          <DialogDescription>
            {isRemove ? (
              <>
                This hides <strong>{target?.title}</strong>
                {target?.ownerEmail ? ` (${target.ownerEmail})` : ""} from end-user dashboards
                {target?.kind === "portfolio" ? " and takes any live public link offline" : ""}. Records remain recoverable in the Admin Panel and the action is audit-logged.
              </>
            ) : (
              <>
                Restore <strong>{target?.title}</strong>
                {target?.ownerEmail ? ` (${target.ownerEmail})` : ""} so the owner can access it again.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {isRemove && (
          <div className="space-y-1.5 py-1">
            <Label htmlFor="moderation-reason">Moderation Reason (required, min 3 chars)</Label>
            <Input
              id="moderation-reason"
              placeholder="e.g. Spam / abusive content violation"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={isRemove ? "destructive" : "default"}
            disabled={!reasonValid || busy}
            onClick={() => void handleSubmit()}
          >
            {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
            {isRemove ? "Confirm Removal" : "Restore Record"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
