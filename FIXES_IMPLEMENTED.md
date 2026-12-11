# Phase 9 — Fixes Implemented

All fixes below were applied minimally within affected components/stores and verified post-edit via TypeScript + Vite build, targeted `oxlint`, automated Playwright/Node suites, and Chrome DevTools + Lighthouse audits.

---

## 1. Store Deduplication, Short-TTL Caching & Graceful Error Handling

- [`client/src/stores/auth.ts`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/stores/auth.ts): Added module-level `inflightFetchMe` lock so concurrent `fetchMe()` calls collapse into one network request.
- [`client/src/stores/resumes.ts`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/stores/resumes.ts): Added `error: string | null`, `lastFetchedAt`, `CACHE_TTL_MS = 15_000`, `inflightResumesFetch`, and safe `catch` error capture instead of throwing unhandled rejections.
- [`client/src/stores/portfolios.ts`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/stores/portfolios.ts), [`client/src/stores/jds.ts`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/stores/jds.ts), [`client/src/stores/githubReadme.ts`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/stores/githubReadme.ts): Added `CACHE_TTL_MS = 15_000`, inflight promise deduplication, and `getApiErrorMessage` error capture.
- [`client/src/stores/billing.ts`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/stores/billing.ts): Added `inflightTransactionsFetch`, `transactionsFetchedAt`, and `CACHE_TTL_MS` guard to `fetchTransactions()` so `/usage` fetches transactions only once.
- [`client/src/pages/DashboardPage.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/pages/DashboardPage.tsx): Added explicit error banner + `Retry` button inside Recent Resumes when `resumesError` is set instead of rendering `"No resumes yet"`.

## 2. GitHub README Preview Modal, Contrast & Image Error Fallback

- [`client/src/pages/GithubReadmeLandingPage.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/pages/GithubReadmeLandingPage.tsx):
  - Updated subtitle copy to dynamically read `{README_TEMPLATES.length}` (`17`) instead of hardcoded `12`.
  - Updated template and project preview `<DialogContent>` to `w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto` and added `pr-8` to `<DialogHeader>` so the close `X` button never overlaps titles.
- [`client/src/components/githubReadme/ReadmeMarkdownPreview.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/components/githubReadme/ReadmeMarkdownPreview.tsx):
  - Replaced `text-foreground/90` on `<li>` items with inherited color rules (`.gh-readme-${uniqueId} li, p { color: inherit; }`) so bullets remain crisp `#c9d1d9` on `#0d1117` dark preview cards.
  - Added a `useEffect` image `error` listener on `previewContainerRef` replacing broken external widget images (`503`/`402`) with inline `"Preview unavailable (<host>)"` notice badges.

## 3. My Resumes Horizontal Row Layout

- [`client/src/pages/ResumesPage.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/pages/ResumesPage.tsx): Added explicit `flex-row` to `<Card className="group flex flex-row items-center gap-3 p-4 ...">` (overriding shadcn `Card`'s default `flex-col`) and surfaced `error` + `Retry` UI.

## 4. Resume Editor Autosave Baseline & Tablet/Mobile Preview UX

- [`client/src/pages/ResumeEditorPage.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/pages/ResumeEditorPage.tsx):
  - Initialized `lastSavedRef.current` with serialized initial API payload on load, eliminating phantom `PATCH` writes immediately on page open.
  - Moved the `<1024px` (`lg:hidden`) `Edit | Preview` segmented toggle directly beside the `Content | Customize` mode bar and hid the `Template` card when `mobileTab === "preview"`.
  - Added `min-w-0 max-w-full overflow-x-hidden` on the editor grid and preview column to eliminate the ~40px horizontal overflow at `768x1024` tablet width.

## 5. Portfolio Showcase Card Pill Placement

- [`client/src/components/portfolios/common/PortfolioTemplateShowcaseCard.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/components/portfolios/common/PortfolioTemplateShowcaseCard.tsx): Removed the floating corner `"Preview experience"` overlay from the 16:10 thumbnail frame and placed it cleanly alongside `"Use template"` in the bottom card action bar, preventing overlap with any thumbnail hero text.

## 6. Lighthouse Accessibility & LCP Fixes

- [`client/src/components/resumes/UploadDropzone.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/components/resumes/UploadDropzone.tsx): Removed mismatched `aria-label` from `<div role="button">` so its accessible name comes directly from its visible text (resolving `label-content-name-mismatch` on `/resumes/new` and `/intelligence`), while keeping `aria-label` on the hidden `<input type="file">`.
- [`client/src/pages/LandingPage.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/pages/LandingPage.tsx): Updated company strip text color from `text-muted-foreground/60` to `text-neutral-600 dark:text-neutral-400` (`>= 4.5:1` contrast).
- [`client/src/components/landing/LandingShowcase.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/components/landing/LandingShowcase.tsx): Updated `PREMIUM ★` amber badge text from `text-amber-500` to `text-amber-800 dark:text-amber-300 border-amber-500/40`.
- [`client/src/components/landing/LandingHero.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/components/landing/LandingHero.tsx): Changed decorative preview card `<h3>` headings (`Senior Full Stack Engineer`, `Portfolio Website`) to `<p>` elements to preserve strict document heading hierarchy (`h1` -> `h2`).
- [`client/src/components/common/WebsiteSplashLoader.tsx`](file:///c:/Users/sunil/OneDrive/Desktop/project-resume/AI-Resume-builder/client/src/components/common/WebsiteSplashLoader.tsx): Added `fetchPriority="high"` to `loading-penguin.png`.
