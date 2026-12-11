import { useEffect } from "react";
import { Link } from "react-router";
import { CheckCircle2, Coins, ShieldCheck } from "lucide-react";

import type { BillingOperationId } from "@/api/billing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBillingStore } from "@/stores/billing";

interface OperationDisclosureProps {
  operation: BillingOperationId;
  secondaryOperation?: BillingOperationId;
  compact?: boolean;
}

/**
 * Displays backend-verified pricing, required credits, and export transparency
 * BEFORE a user initiates creation, AI execution, or export.
 */
export function OperationDisclosure({
  operation,
  secondaryOperation,
  compact = false,
}: OperationDisclosureProps) {
  const { status, fetchStatus, getFeature } = useBillingStore();

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const primary = getFeature(operation);
  const secondary = secondaryOperation ? getFeature(secondaryOperation) : null;

  if (!status || !primary) return null;

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
        <span className="font-medium text-foreground">{primary.label}:</span>
        <Badge
          variant={primary.access === "free" ? "secondary" : "default"}
          className="text-[11px]"
        >
          {primary.access === "free"
            ? "Free (0 credits)"
            : `${primary.creditsRequired} credits required`}
        </Badge>
        {secondary && (
          <Badge variant="outline" className="text-[11px]">
            {secondary.label}: {secondary.access === "free" ? "Free" : `${secondary.creditsRequired} cr`}
          </Badge>
        )}
        {!compact && (
          <span className="text-xs text-muted-foreground">
            {primary.whatYouReceive} — {primary.exportRestriction}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="text-[11px]">
          Plan: <strong className="text-foreground">{status.planName}</strong> ·{" "}
          {status.availableCreditsLabel}
        </span>
        <Link to="/plans" className="text-[11px] font-medium text-primary hover:underline">
          Policy
        </Link>
      </div>
    </div>
  );
}

interface CreditConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  operation: BillingOperationId;
  busy?: boolean;
  onConfirm: () => void;
}

/**
 * Pre-execution confirmation dialog used whenever billing is active and
 * credits are required — explicitly states cost, available balance, and deliverable.
 */
export function CreditConfirmationDialog({
  open,
  onOpenChange,
  operation,
  busy = false,
  onConfirm,
}: CreditConfirmationDialogProps) {
  const { status, getFeature } = useBillingStore();
  const feature = getFeature(operation);

  if (!status || !feature) return null;

  const insufficient =
    status.billingConfigured &&
    status.availableCredits !== null &&
    status.availableCredits < feature.creditsRequired;

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Coins className="h-4 w-4 text-primary" aria-hidden />
            Confirm {feature.label}
          </DialogTitle>
          <DialogDescription>
            Review required credits and what you receive before running this action.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border bg-muted/20 p-3">
              <dt className="text-xs text-muted-foreground">Required Credits</dt>
              <dd className="mt-0.5 font-semibold">{feature.creditsRequired} credits</dd>
            </div>
            <div className="rounded-xl border bg-muted/20 p-3">
              <dt className="text-xs text-muted-foreground">Available Credits</dt>
              <dd className="mt-0.5 font-semibold">{status.availableCreditsLabel}</dd>
            </div>
          </dl>

          <div className="rounded-xl border p-3 text-xs text-muted-foreground space-y-1">
            <p className="flex items-center gap-1.5 font-medium text-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />
              What you receive
            </p>
            <p>{feature.whatYouReceive}</p>
            <p className="pt-1 text-[11px]">{feature.exportRestriction}</p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={busy || insufficient} onClick={onConfirm}>
            {insufficient ? "Insufficient Credits" : "Confirm & Continue"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
