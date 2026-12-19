import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AnimatedMetricValue, SpotlightCard } from "./ReactBitsEffects";

export interface AdminStatCardProps {
  label: string;
  value?: number | null;
  displayText?: string;
  sublabel?: string;
  icon: LucideIcon;
  tone?: "default" | "emerald" | "blue" | "violet" | "amber";
  loading?: boolean;
  badge?: ReactNode;
}

const TONE_CLASSES: Record<NonNullable<AdminStatCardProps["tone"]>, string> = {
  default: "bg-muted text-foreground",
  emerald: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  blue: "bg-blue-500/12 text-blue-700 dark:text-blue-400",
  violet: "bg-violet-500/12 text-violet-700 dark:text-violet-400",
  amber: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
};

export function AdminStatCard({
  label,
  value,
  displayText,
  sublabel,
  icon: Icon,
  tone = "default",
  loading = false,
  badge,
}: AdminStatCardProps) {
  return (
    <SpotlightCard className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", TONE_CLASSES[tone])}>
          <Icon className="h-3.5 w-3.5" aria-hidden />
        </span>
      </div>

      <div className="mt-3">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl font-semibold tracking-tight text-foreground">
                {displayText ? (
                  <span className="tabular-nums">{displayText}</span>
                ) : typeof value === "number" ? (
                  <AnimatedMetricValue value={value} />
                ) : (
                  <span>—</span>
                )}
              </div>
              {badge}
            </div>
            {sublabel && <p className="mt-1 truncate text-xs text-muted-foreground">{sublabel}</p>}
          </>
        )}
      </div>
    </SpotlightCard>
  );
}

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
        <p className="text-xs sm:text-sm text-muted-foreground">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}
