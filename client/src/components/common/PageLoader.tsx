import { MorphingInfinity } from "@/components/loading-ui";
import { cn } from "@/lib/utils";

interface PageLoaderProps {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

/** Website loading UI powered by MorphingInfinity for route and page transitions. */
export function PageLoader({
  label = "Loading workspace",
  fullScreen = false,
  className,
}: PageLoaderProps) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center gap-3.5 px-4 text-center",
        fullScreen ? "min-h-dvh bg-background text-foreground" : "min-h-[55vh]",
        className,
      )}
      role="status"
      aria-label={label}
    >
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-border/60 bg-card/80 shadow-sm backdrop-blur-sm">
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl bg-primary/10 blur-md"
          aria-hidden="true"
        />
        <MorphingInfinity className="relative h-10 w-10 text-primary" aria-hidden="true" />
      </div>
      {label ? (
        <p className="text-xs font-medium tracking-wide text-muted-foreground">
          {label}
        </p>
      ) : null}
    </div>
  );
}
