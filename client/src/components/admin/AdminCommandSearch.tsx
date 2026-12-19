import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, FileText, Globe, Loader2, Search, User as UserIcon } from "lucide-react";

import { adminApi } from "@/api/admin";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ADMIN_NAV_ITEMS, hasAdminPermission } from "@/constants/roles";
import { useAuthStore } from "@/stores/auth";

interface SearchHit {
  id: string;
  label: string;
  meta: string;
  href: string;
  kind: "page" | "user" | "resume" | "portfolio";
}

export function AdminCommandSearch() {
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.user?.role);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [remoteHits, setRemoteHits] = useState<SearchHit[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const sectionHits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    return ADMIN_NAV_ITEMS.filter((item) => hasAdminPermission(role, item.permission))
      .filter((item) => !q || item.label.toLowerCase().includes(q) || item.href.toLowerCase().includes(q))
      .map((item) => ({
        id: `page:${item.href}`,
        label: item.label,
        meta: item.href,
        href: item.href,
        kind: "page",
      }));
  }, [query, role]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      setRemoteHits([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const hits: SearchHit[] = [];
        const tasks: Promise<void>[] = [];

        if (hasAdminPermission(role, "users:read")) {
          tasks.push(
            adminApi.listUsers({ search: trimmed, limit: 4 }).then((res) => {
              for (const u of res.users) {
                hits.push({
                  id: `user:${u.id}`,
                  label: u.name,
                  meta: `${u.email} · ${u.role}`,
                  href: "/admin/users",
                  kind: "user",
                });
              }
            }),
          );
        }
        if (hasAdminPermission(role, "resumes:read")) {
          tasks.push(
            adminApi.listResumes({ search: trimmed, limit: 4 }).then((res) => {
              for (const r of res.items) {
                hits.push({
                  id: `resume:${r.id}`,
                  label: r.title,
                  meta: `Resume · ${r.template}`,
                  href: "/admin/resumes",
                  kind: "resume",
                });
              }
            }),
          );
        }
        if (hasAdminPermission(role, "portfolios:read")) {
          tasks.push(
            adminApi.listPortfolios({ search: trimmed, limit: 4 }).then((res) => {
              for (const p of res.items) {
                hits.push({
                  id: `portfolio:${p.id}`,
                  label: p.title,
                  meta: `/p/${p.slug} · ${p.status}`,
                  href: "/admin/portfolios",
                  kind: "portfolio",
                });
              }
            }),
          );
        }

        await Promise.allSettled(tasks);
        if (!cancelled) setRemoteHits(hits);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, role]);

  const handleSelect = (href: string) => {
    setOpen(false);
    setQuery("");
    navigate(href);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-9 justify-between gap-3 rounded-lg border-border/80 bg-muted/35 px-2.5 text-xs font-normal text-muted-foreground hover:bg-muted/60 hover:text-foreground sm:w-56 lg:w-72"
        aria-label="Global admin search"
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="hidden sm:inline truncate">Search users, resumes, sections…</span>
          <span className="sm:hidden">Search</span>
        </span>
        <kbd className="hidden md:inline-flex h-5 items-center rounded border bg-background px-1.5 font-mono text-[10px] text-muted-foreground">
          Ctrl K
        </kbd>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden gap-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Admin Global Search</DialogTitle>
          </DialogHeader>
          <div className="flex items-center border-b px-3.5 py-2.5 gap-2">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to section or search users, resumes, portfolios…"
              className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 h-8 text-sm"
            />
            {searching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground shrink-0" aria-hidden />}
          </div>

          <div className="max-h-80 overflow-y-auto p-2 space-y-3">
            {sectionHits.length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Admin Sections
                </p>
                <div className="space-y-0.5">
                  {sectionHits.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => handleSelect(hit.href)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-accent transition-colors"
                    >
                      <span className="font-medium text-foreground">{hit.label}</span>
                      <span className="flex items-center gap-1.5 text-muted-foreground font-mono text-[11px]">
                        {hit.meta}
                        <ArrowRight className="h-3 w-3" aria-hidden />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {remoteHits.length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Matching Records
                </p>
                <div className="space-y-0.5">
                  {remoteHits.map((hit) => {
                    const Icon =
                      hit.kind === "user" ? UserIcon : hit.kind === "portfolio" ? Globe : FileText;
                    return (
                      <button
                        key={hit.id}
                        type="button"
                        onClick={() => handleSelect(hit.href)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-accent transition-colors"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden />
                          <span className="font-medium text-foreground truncate">{hit.label}</span>
                        </span>
                        <span className="text-[11px] text-muted-foreground truncate">{hit.meta}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {sectionHits.length === 0 && remoteHits.length === 0 && !searching && (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No matching admin sections or records for &ldquo;{query}&rdquo;.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
