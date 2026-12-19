import { Link } from "react-router";
import { AlertCircle, CheckCircle2 } from "lucide-react";

import type { AdminContentFailureEvent } from "@/api/admin";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";

const OP_LABELS: Record<string, string> = {
  resume_creation: "Blank Creation",
  resume_upload_parse: "Upload & Parse",
  ai_optimization: "AI Tailoring",
  ai_resume_generation: "AI Generation",
  pdf_export: "PDF Export",
  docx_export: "DOCX Export",
  portfolio_generation: "Portfolio Generation",
  portfolio_export: "Portfolio Export",
};

export function AdminFailuresList({
  failures,
  resourceBasePath,
  emptyTitle = "No generation or export failures logged",
  emptyDescription = "Recent AI tailoring, parsing, and export tasks succeeded cleanly.",
}: {
  failures: AdminContentFailureEvent[];
  resourceBasePath: "/admin/resumes" | "/admin/portfolios";
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (failures.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle2}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <ul className="divide-y divide-border/70">
      {failures.map((item) => (
        <li key={item.id} className="py-3 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between text-xs">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 text-destructive shrink-0" aria-hidden />
              <Badge variant={item.status === "failed" ? "destructive" : "outline"} className="text-[10px]">
                {item.status === "failed" ? "Failed" : "Blocked"}
              </Badge>
              <span className="font-medium text-foreground">
                {OP_LABELS[item.operation] || item.operation}
              </span>
              {item.resourceId && (
                <Link
                  to={`${resourceBasePath}/${item.resourceId}`}
                  className="font-mono text-[11px] text-primary hover:underline truncate"
                >
                  Record #{item.resourceId.slice(-6)}
                </Link>
              )}
            </div>
            <p className="text-muted-foreground break-words">{item.reason || "Unspecified error"}</p>
            {item.owner && (
              <p className="text-[11px] text-muted-foreground">
                User:{" "}
                <Link to={`/admin/users/${item.owner.id}`} className="text-primary hover:underline">
                  {item.owner.email || item.owner.name}
                </Link>
              </p>
            )}
          </div>
          <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
            {new Date(item.createdAt).toLocaleString()}
          </span>
        </li>
      ))}
    </ul>
  );
}
