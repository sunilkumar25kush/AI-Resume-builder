import { Ring } from "@/components/loading-ui";
import { cn } from "@/lib/utils";

interface PageLoaderProps {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

/** Subtle fallback loader for lazy-loaded route chunks during internal navigation. */
export function PageLoader({
  label = "Loading…",
  fullScreen = false,
  className,
}: PageLoaderProps) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center gap-2.5 px-4 text-center",
        fullScreen ? "min-h-dvh bg-background text-foreground" : "min-h-[55vh]",
        className,
      )}
      role="status"
      aria-label={label}
    >
      <Ring className="h-7 w-7 text-primary" aria-hidden="true" />
      {label ? (
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
      ) : null}
    </div>
  );
}
