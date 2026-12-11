# IMPLEMENTATION_PLAN.md — Phased Refactoring & Stabilization Roadmap

**Project:** AI Resume Builder (`AI-Resume-builder/`)  
**Precondition:** Phase 0 Audit approved by project owner before modifying any code.  
**Non-Negotiable Constraints:**
- Preserve all **10 registered resume templates** (`T1`–`T10`), all **8 portfolio template components / 10 IDs**, and all **17 GitHub README templates** (`24` DB enum IDs).
- Preserve all canonical and alias API routes (`/api/jds`, `/api/optimizations`, `/api/ats`, `/api/readmes`, `/resumes/blank`, `/resumes/:id/generate`, etc.).
- Preserve `/print/:id` headless Puppeteer rendering contract (`#print-ready` marker, print token verification).

---

## Exact Implementation Sequence

### Phase 1: Critical Bug Fixes & Security Hardening (Zero Breaking Contract Changes)
**Goal:** Fix verified functional bugs and upload/path security flaws without changing UI layouts, database schemas, or API contracts.

1. **Fix `computeMatchMetrics` Tokenization Bug** (`server/src/services/optimizer.service.js`):
   - Tokenize words **before** stripping separators, and compute normalized n-grams/phrases (`react`, `node.js`, `c++`, multi-word phrases) cleanly so `atsKeywords`, `keywordDensity`, and `atsScore` compute accurately.
   - Extract shared `normalizeToken`, `resumeSnapshot`, and deterministic match helper into a dedicated shared utility (`server/src/services/scoring.shared.js`) reused by both `optimizer.service.js` and `ats.service.js`.
2. **Fix `ats.controller.js` JD Parsing Bug** (`server/src/controllers/ats.controller.js`):
   - Replace `normalizeResumeText(jdText)` with `parseJdText(jdText)` so ad-hoc pasted JD text in `AtsCheckPage` receives proper `skills`, `atsKeywords`, and `qualifications` extraction.
3. **Fix `githubReadme.service.js` Resume-to-README Context** (`server/src/services/githubReadme.service.js`):
   - Read from `resume.parsedData` (`contact`, `skills`, `experience`, `projects`, `education`, `summary`) when generating a README from a saved `Resume` document.
4. **Fix Asset Upload & Export Path Security**:
   - Guard `findLocalUploadedFile` in `server/src/services/portfolioExport.service.js` and `server/src/services/githubReadme.service.js` using a shared upload-resolution helper ensuring `path.resolve(root, subPath)` stays strictly inside `root`.
   - Fix `uploads/readme-assets`: either disallow inline untrusted SVG (`image/svg+xml` -> restrict to raster JPEG/PNG/WebP/GIF or Cloudinary) and mount `/uploads/readme-assets` in `server/src/app.js` with safe headers (`Content-Disposition: attachment` or `X-Content-Type-Options: nosniff` + MIME allowlist).
   - Delete temporary JD upload files in `server/src/services/jd.service.js` (`createFromFile`) inside a `try/finally` block after `extractText` finishes (matching `resume.service.js`).
   - Fix `versions.service.js` (`duplicateVersion`) to preserve `customization` alongside `parsedData` and `template`.
5. **Fix `exportDocx.ts` Candidate Name Bug & Add Print Hide Classes**:
   - In `client/src/utils/exportDocx.ts:77`, prioritize `data.name` over the file-name `title` fallback.
   - Add `.no-print` utility classes cleanly to non-resume UI chrome in `ResumePreviewPage.tsx` and `PreviewPane.tsx` so `window.print()` fallback prints only the A4 resume canvas.

---

### Phase 2: Single Source of Truth (Registries, Exporters & Shared Helpers)
**Goal:** Eliminate duplicated registries, template metadata conflicts, and inconsistent normalization across client and server.

1. **Unify Resume Template Registry & Legacy ID Mapping**:
   - Consolidate `client/src/templates/index.js` and `client/src/templates/resumeTemplates.ts` so `LEGACY_MAP` (including `compact`, `creative`, `google`, `microsoft`, `harvard`, `elegant`, `modern-two-column-pro`, `tech-engineer-clean`) lives in **one** place.
   - Decide disposition of orphaned `ModernTwoColumnPro.jsx` and `TechEngineerClean.jsx` (either expose intentionally or map `types/resume.ts` aliases cleanly without breaking saved data).
   - Align `server/src/models/ResumeVersion.js` and `createBlankResume` default template from `"classic"` to canonical `"classic-rose-serif"` while keeping `LEGACY_MAP` resolution intact.
2. **Unify Resume Export Normalization**:
   - Route `client/src/utils/exportPdf.ts` and `client/src/utils/exportDocx.ts` through `normalizeResume()` so `experience`, `skills`, `sectionOrder`, and `hiddenSections` stay consistent with on-screen templates.
   - Add safe fallback resolution in `client/src/utils/exportStyles.ts` (`getExportStyle(templateId)`) referencing the unified legacy map.
   - Fix `ResumeEditorPage.tsx` `onDownload("pdf")` to pass full customization or rely cleanly on persisted `resume.customization` without stale URL override.
3. **Unify Portfolio Template Metadata**:
   - Merge conflicting titles, descriptions, badges, and default colors from `PortfolioTemplateShowcaseCard.tsx` and `CreatePortfolioDialog.tsx` into `client/src/components/portfolios/templates/registry.ts` as the single metadata source.
   - Update inaccurate `"20 templates"` strings/comments (`PortfolioPreviewPage.tsx`, `resumePortfolioAdapter.ts`) to match the real registry count dynamically (`TEMPLATE_METADATA.length`).
4. **Unify GitHub README Template Presets & Dialogs**:
   - Align server `githubReadme.validation.js` default template (`"developer"` -> `"developer-tech-stack"`) with `GithubReadme.js`.
   - Fix `CreateReadmeDialog.tsx` (`defaultTemplate` -> `"hugo-starry-cyber"` or `"developer-tech-stack"`, preserve incoming `selectedTemplateId` prop on open, align category filter tabs with `README_TEMPLATES`, wire actual `onDragOver`/`onDrop` or reuse `UploadDropzone`).
   - Update `GithubReadmeLandingPage.tsx` count copy to read `README_TEMPLATES.length` (`17`) dynamically and fix `"hacker-terminal"` reference in `ReadmeTemplateSwitcher.tsx`.
5. **Deduplicate Client Helpers & Server Extractors**:
   - Replace inline `Blob` download DOM snippets (`api/portfolios.ts`, `api/githubReadme.ts`, `GithubReadmeLandingPage.tsx`, `GithubReadmePreviewPage.tsx`) with `client/src/utils/download.ts` (`downloadBlob`).
   - Reuse `resumeParser.js` `extractText` inside `portfolio.service.js` (`extractResumeDocumentText`).

---

### Phase 3: State Synchronization, Navigation & Responsive UI Polish
**Goal:** Fix broken store updates, route titles, mobile overflows, and editor ergonomics.

1. **Zustand Store Synchronization**:
   - Add `update(item)` to `useResumesStore` and `usePortfoliosStore` (matching `useJdsStore`).
   - Sync store mutations across `ResumeWizardPage`, `ScratchBuildPage`, `ResumeEditorPage`, `ResumePreviewPage`, `OptimizeResultPage`, `AtsCheckPage`, `JDPreviewPage`, `JDEditPage`, `PortfolioEditorPage`, and `PortfolioPreviewPage` so sidebar/list counts and titles update immediately without stale UI caches.
   - Replace `AtsCheckPage.tsx` direct `resumesApi.list()` call with `useResumesStore`.
2. **Navigation, Topbar & Mobile Shell Fixes**:
   - Update `Topbar.tsx` `usePageTitle` and `NavLinks.tsx` active matching to support `/dashboard` as well as nested routes (`/resumes/*`, `/jds/*`, `/optimize/*`, `/portfolios/*`, `/github-readme/*`).
   - Remove static `aria-current="page"` in `NavLinks.tsx` so React Router sets it solely on active links.
   - Stop persisting transient `drawerOpen` in `useUiStore` (`partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed })`).
   - Fix `GithubReadmeEditorPage.tsx` layout collision inside `AppLayout` (either render it as a standalone full-viewport editor route like `PortfolioPreviewPage` or adapt container height cleanly to `min-h-[calc(100dvh-4rem)]`).
3. **Responsive & UX Fixes**:
   - Add `flex-wrap` to `ResumePreviewPage.tsx` density bar; persist `theme` changes via `resumesApi.update`.
   - Expose color/font controls cleanly on mobile/tablet in `PortfolioPreviewPage` dock instead of hiding with `hidden xl:flex` / `hidden 2xl:flex`.
   - Replace raw HTML `<select>`/`<textarea>` in `AtsCheckPage` and `AiSuggestPanel` and native `window.confirm()` in `PortfoliosPage` / `GithubReadmeLandingPage` with Shadcn UI primitives (`<Select>`, `<Textarea>`, confirmation `<Dialog>`).
   - Remove/gate `LandingShowcase` Hinglish/unused template variables (`AiSuggestPanel.tsx:58` toast copy, unused template `contactItems` arrays, `hooks/useAutoDensity.ts`, `AttributionFooter.tsx`).

---

### Phase 4: Workflow Consolidation & Operational Guardrails
**Goal:** Clarify product flows, wire missing template parameters, and prevent API/Puppeteer exhaustion.

1. **Resume Workflow Clarity**:
   - Wire `?template=` query param in `ResumeWizardPage.tsx` (`useSearchParams`) so clicking any resume template card on the Landing Page pre-selects that template in the Wizard.
   - Streamline `ResumeWizardPage` steps 5–8 so the user isn't shown redundant `Template` / `Edit` / `Export` placeholders after `DesignChoiceDialog` finishes.
   - Harmonize UI entry points cleanly (e.g., clear labeling distinguishing **Quick ATS Scorecheck** vs **AI Job Optimization & Rewrite**, and **Upload Resume** vs **Guided Wizard** vs **Start from Scratch**) without breaking any existing URL route.
2. **AI Rate Limiting & Puppeteer Concurrency Protection**:
   - Apply `aiLimiter` to `ai.routes.js`, `optimization.routes.js` (`POST /`), and `resume.routes.js` (`/generate`, `/generate-from-jd`).
   - Add a concurrency limiter/queue (e.g., max 1–2 concurrent Puppeteer pages + page close guarantee) in `pdfExport.service.js`, and tighten print token lifetime (`expiresIn: "5m"`) + `REQUIRE_AUTH=false` compatibility on `print-preview`.
   - Add TTL pruning / max-entry bound on `githubApi.service.js` in-memory `cache`.
   - Move `T2`, `T4`, `T6`, `T9`, `T10` resume templates toward `sectionOrder` / `awards` / `customSections` awareness if custom section reordering is exposed for those templates.

---

### Phase 5: Auth Restoration & Optional Monetization / Credits (Only When Explicitly Approved)
**Goal:** Re-enable authentication when ready, harden cross-origin security, and (if desired later) introduce usage credits.

1. **Auth & Security Restoration (When Requested)**:
   - Flip `REQUIRE_AUTH` to `true` on client and server.
   - Replace wildcard `origin.endsWith(".vercel.app")` CORS in `server/src/app.js` with explicit deployment origins.
   - Secure GitHub OAuth `state` validation (CSRF protection) and token handling (stop passing tokens in `GET` query params or keeping raw OAuth token unprotected in browser state).
   - Add `profile.email`/`phone` public visibility toggle and `customCss` sanitization on `GET /api/portfolios/public/:slug`.
2. **Future Credits / Subscriptions (If Product Adds Billing)**:
   - Add `User` plan/credit fields + `UsageLedger` model + atomic MongoDB conditional `$inc` deduction middleware prior to `aiLimiter` AI calls (refund on failure), Stripe webhook handler, and `/pricing` UI.

---

## Execution Order Summary
`Phase 1 (Bugs & Security)` → `Phase 2 (Registries & Exporters)` → `Phase 3 (Stores, Nav & Responsive UX)` → `Phase 4 (Workflow Polish & Operational Limits)` → `Phase 5 (Auth Restoration & Optional Billing)`.
