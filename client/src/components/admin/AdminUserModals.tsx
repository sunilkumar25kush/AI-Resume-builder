import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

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
import { PLAN_LABELS, PLAN_TIERS, type PlanTier } from "@/constants/roles";
import { toast } from "@/lib/toast";

export interface EditableUserSnapshot {
  id: string;
  name: string;
  email: string;
  phone?: string;
  location?: string;
  targetJobTitle?: string;
  linkedin?: string;
  github?: string;
  website?: string;
  planTier: PlanTier;
}

export function EditUserDialog({
  target,
  onOpenChange,
  onSaved,
}: {
  target: EditableUserSnapshot | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [targetJobTitle, setTargetJobTitle] = useState("");
  const [planTier, setPlanTier] = useState<PlanTier>("free");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (target) {
      setName(target.name || "");
      setEmail(target.email || "");
      setPhone(target.phone || "");
      setLocation(target.location || "");
      setTargetJobTitle(target.targetJobTitle || "");
      setPlanTier(target.planTier || "free");
    }
  }, [target]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || saving) return;
    setSaving(true);
    try {
      await adminApi.updateUserDetails(target.id, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        location: location.trim(),
        targetJobTitle: targetJobTitle.trim(),
        planTier,
      });
      toast.success(`Updated details for ${email.trim()}`);
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit User Details</DialogTitle>
          <DialogDescription>
            Update personal metadata and subscription tier. Changes are recorded in Admin Audit Logs.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 py-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="edit-user-name">Full Name</Label>
              <Input id="edit-user-name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-user-email">Email</Label>
              <Input id="edit-user-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-user-phone">Phone</Label>
              <Input id="edit-user-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-user-location">Location</Label>
              <Input id="edit-user-location" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="edit-user-title">Target Job Title</Label>
              <Input id="edit-user-title" value={targetJobTitle} onChange={(e) => setTargetJobTitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-user-plan">Subscription Plan</Label>
              <select
                id="edit-user-plan"
                value={planTier}
                onChange={(e) => setPlanTier(e.target.value as PlanTier)}
                className="h-9 w-full rounded-md border bg-background px-2.5 text-sm"
              >
                {PLAN_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {PLAN_LABELS[tier]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteUserDialog({
  target,
  onOpenChange,
  onDeleted,
}: {
  target: { id: string; email: string; name: string } | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}) {
  const [confirmEmail, setConfirmEmail] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setConfirmEmail("");
  }, [target]);

  const matches = Boolean(target && confirmEmail.trim().toLowerCase() === target.email.toLowerCase());

  const handleDelete = async () => {
    if (!target || !matches || deleting) return;
    setDeleting(true);
    try {
      await adminApi.deleteUser(target.id);
      toast.success(`Permanently deleted ${target.email}`);
      onOpenChange(false);
      onDeleted();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete User Account Permanently?</DialogTitle>
          <DialogDescription>
            This permanently removes <strong>{target?.email}</strong> along with all their resumes, versions, portfolios, GitHub READMEs, and ATS history. Type their exact email to confirm.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-1">
          <Label htmlFor="delete-confirm-email">Confirm Email</Label>
          <Input
            id="delete-confirm-email"
            placeholder={target?.email || "user@example.com"}
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
          />
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" disabled={deleting} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" disabled={!matches || deleting} onClick={() => void handleDelete()}>
            {deleting && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
            Delete Permanently
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
