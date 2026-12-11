# PROJECT_AUDIT.md — Phase 0 Full-Stack Architecture & QA Audit

**Project:** AI Resume Builder (`AI-Resume-builder/`)  
**Scope:** Complete read-only audit of `client/src/` and `server/src/` prior to any refactoring.  
**Status:** Phase 0 deliverable (no application code was modified during this audit).

---

## 1. Executive Summary

The application is a full-stack MERN + Vite/React 19 + TypeScript + Tailwind v4 career suite combining **five active product pillars** under one repository:

1. **AI Resume Suite**: Resume upload & parsing (`PDF`/`DOCX`), Scratch Builder, 8-step AI Resume Wizard, live visual Resume Editor with FlowCV-style Customization Studio, 15-snapshot versioning, and multi-format export (`PDF` via server Puppeteer + client `@react-pdf/renderer` fallback, `DOCX`, `JSON`).
2. **JD Parser & ATS / AI Optimization**: Job Description ingestion (text or file), deterministic 13-check ATS scorecard (`AtsCheckPage`), and Gemini-powered resume-vs-JD optimization (`OptimizationsPage` / `OptimizeResultPage`).
3. **Developer Portfolio Generator**: Resume-to-portfolio AI extraction, 8 distinct React portfolio templates (`10` template IDs including aliases), dual-pane live editor, public `/p/:slug` hosting, and React+Vite source or static HTML ZIP export.
4. **GitHub Profile README Builder**: 17 curated README presets (`24` schema enum values), live section/markdown editor, GitHub stats preview simulator, AI generation/assist, GitHub API profile sync & OAuth publishing, and asset-bundled ZIP export.
5. **Auth, Profiles & Platform Shell**: JWT cookie auth + Google OAuth + password reset, user profile auto-population defaults, notifications, dark/light themes, responsive sidebar/drawer/bottom-nav, loading splash, and animated 404 scene.

> **Important Auth State Observation:** Both `server/src/constants/index.js` (`REQUIRE_AUTH = process.env.REQUIRE_AUTH === "true"`) and `client/src/constants/index.ts` (`REQUIRE_AUTH = import.meta.env.VITE_REQUIRE_AUTH === "true"`) currently default to `false` for temporary unauthenticated exploration via a shared `guest@resumebuddy.app` MongoDB account.  
> **Subscriptions / Credits Status:** **Not configured.** Zero Stripe, checkout, billing, subscription tier, or credit deduction logic exists in either frontend or backend; only `express-rate-limit` (`apiLimiter`, `authLimiter`, `aiLimiter`) and upload size limits exist.

---

## 2. Frontend Audit (`client/src/`)

### 2.1 App Shell, Dashboard & Navigation
- **Router & Entry (`client/src/routes/index.tsx`)**:
  - `/` uses `RootGate`: renders `LandingPage` when `status === "guest"` and `AppLayout` + `DashboardPage` when `status === "authenticated"`.
  - `/dashboard` renders `DashboardPage` inside `<ProtectedRoute><AppLayout /></ProtectedRoute>`.
  - Public routes: `/landing`, `/p/:slug`, `/portfolio-templates/:templateId`, `/print/:id`.
  - Auth routes (`/login`, `/register`, `/forgot-password`, `/reset-password`) redirect to `/dashboard` in `GuestOnlyRoute` while `REQUIRE_AUTH` is `false`.
- **Dashboard (`client/src/pages/DashboardPage.tsx`)**: Displays 9 cards across 3 states (`Live` / `Soon`), including `AI Resume Wizard` (`/wizard`), `ATS Checker` (`/ats-check`), `Scratch Builder` (`/build`), `Resume Builder` (`/resumes`), `JD Parser` (`/jds`), `AI Optimization` (`/optimize`), `Portfolio Generator` (`/portfolios`), `GitHub README` (`/github-readme`), and upcoming `Generators`.
- **Sidebar, Topbar, Mobile Navigation (`client/src/constants/nav.ts`, `components/navigation/NavLinks.tsx`, `components/layout/Sidebar.tsx`, `Topbar.tsx`, `MobileDrawer.tsx`, `layouts/AppLayout.tsx`)**:
  - `NAV_GROUPS` defines 4 groups (`main`, `generators`, `analytics`, `account`), yet `NavLinks.tsx:21` only renders `[MAIN_NAV, GENERATORS_NAV, ACCOUNT_NAV]`, omitting `Insights -> Analytics (Soon)`.
  - `NAV_GROUPS` points `Dashboard` to `"/"`, whereas `AppLayout` links and Landing CTAs route to `"/dashboard"`. `Topbar.tsx:12-19` uses strict `item.href === pathname`, leaving the topbar page title blank on `/dashboard` and all nested detail/edit routes (`/resumes/:id`, `/resumes/:id/edit`, `/jds/:id`, `/optimize/:id`, `/portfolios/:id/edit`, `/github-readme/:id/edit`).
  - `NavLinks.tsx:75` sets static `aria-current="page"` on every `<NavLink>` instead of deriving it from active route state.
  - `Sidebar.tsx` JSDoc states `< lg -> icon rail`, but CSS classes (`hidden ... lg:flex`) hide the sidebar completely below `1024px`. Mobile/tablet relies on `MobileDrawer` + `BottomNav` (`Home`, `Wizard`, `Profile`, `Settings`).
  - `useUiStore` (`stores/ui.ts`) persists `drawerOpen` in `localStorage` (`ai-resume-ui`), causing a previously opened mobile drawer to re-open on page reload.

### 2.2 Resume Entry Points, Editing, ATS & Optimization
- **4 Overlapping Entry Points**:
  1. `ResumesPage.tsx` (`/resumes`): Upload `PDF`/`DOCX` via `UploadDropzone` -> `POST /api/resumes` -> `/resumes/:id`.
  2. `ScratchBuildPage.tsx` (`/build`): Pick template (defaults to legacy `"classic"`) -> `POST /api/resumes/blank` -> `/resumes/:id/edit`.
  3. `ResumeWizardPage.tsx` (`/wizard`): 8-step stepper (`Target`, `Resume`, `Job Description`, `Analysis`, `Generate`, `Template`, `Edit`, `Export`). Reads neither `useSearchParams()` (so `LandingShowcase.tsx` links `/wizard?template=...` are ignored) nor Zustand stores. Steps 5–7 (`Template`, `Edit`, `Export`) render duplicated fallback cards because `onGenerate` triggers `DesignChoiceDialog` immediately at step 4 and navigates to `/resumes/:id/edit`.
  4. `AtsCheckPage.tsx` (`/ats-check`) & `OptimizationsPage.tsx` (`/optimize`): `AtsCheckPage` fetches `resumesApi.list()` locally (bypassing `useResumesStore`), uses raw HTML `<select>`/`<textarea>` instead of UI primitives, and evaluates deterministic scorecard via `/ats-evaluations`. `OptimizationsPage` uses `useResumesStore`, `useJdsStore`, `useOptimizationsStore` to run AI optimization and then `OptimizeResultPage` can generate a tailored resume via `resumesApi.generate`.
- **Editing & Customization (`ResumeEditorPage.tsx`, `EditorFormCards.tsx`, `editorForm.ts`, `CustomizationStudio.tsx`, `VersionDrawer.tsx`)**:
  - `ResumeEditorPage` (600ms debounced autosave + unmount flush + 50-entry undo/redo stack) supports `Content` mode (`AiSuggestPanel` + form cards + `AiAssistMenu`) and `Customize` mode (`CustomizationStudio`).
  - **Field Gap**: `EditorFormCards.tsx` / `editorForm.ts` do not expose form inputs for `coursework`, `references`, `education.location`, `education.grade`, `projects.date`, `personal.dob`, or `personal.availability`, even though several templates render them via `normalizeResume.js`.
  - **Print/Export Bugs**:
    - `ResumePreviewPage.tsx:176` and `PreviewPane.tsx:27` call `window.print()` directly, printing surrounding editor/template-picker chrome because those controls lack `.no-print`.
    - `ResumePreviewPage.tsx` maintains local `theme` state from `TemplatePicker.onThemeChange`, which is never persisted via `resumesApi.update`.
    - `ResumeEditorPage.tsx:241-252` only forwards `{ accentColor, fontSize }` to `exportResumePdf` (losing advanced `CustomizationStudio` parameters if client fallback runs).
    - `utils/exportDocx.ts:77` renders `title ?? data.name ?? "Resume"` as the DOCX top heading, while callers pass `resume.fileName` (without extension) as `title`, writing the filename instead of the candidate's name into the Word header.
    - `utils/exportPdf.ts` and `utils/exportDocx.ts` read raw unnormalized fields, ignore `sectionOrder`, and have no safe lookup fallback if `template` is missing from `EXPORT_STYLES` (`exportStyles.ts`).

### 2.3 Resume Templates Inventory (`client/src/templates/`)
- **10 registered templates** (`templates/index.js` & `templates/resumeTemplates.ts`):
  - `T1 classic-rose-serif` (`ClassicRoseSerif`)
  - `T2 navy-sidebar-timeline` (`NavySidebarTimeline`) — ignores `sectionOrder`, `awards`, `customSections`, `coursework`
  - `T3 classic-ats-executive` (`ClassicAtsExecutive`)
  - `T4 photo-header-split-timeline` (`PhotoHeaderSplitTimeline`) — ignores `sectionOrder`, `certifications`, `languages`, `awards`, `customSections`
  - `T5 dense-analyst-serif` (`DenseAnalystSerif`)
  - `T6 right-sidebar-light` (`RightSidebarLight`) — ignores `sectionOrder`, `awards`, `customSections`
  - `T7 banner-header` (`BannerHeader`)
  - `T8 compact-fresher-ats` (`CompactFresherAts`)
  - `T9 creative-blocks` (`CreativeBlocks`) — ignores `sectionOrder`, `awards`, `customSections`
  - `T10 elegant-serif-gold` (`ElegantSerifGold`) — ignores `sectionOrder`, `awards`, `customSections`
- **2 unregistered `.jsx` files** on disk: `ModernTwoColumnPro.jsx`, `TechEngineerClean.jsx` (declared in `types/resume.ts:81-82`, referenced nowhere in code).
- **Primitives bugs**:
  - `primitives/BulletList.jsx` accepts `bulletStyle` prop but hides `.resume-bullet-dash` / `.resume-bullet-arrow` via Tailwind `hidden` unless `CustomizationStudio` CSS ancestor classes are present.
  - `ClassicRoseSerif.jsx:52-58` renders a double horizontal divider under Summary.
  - 8 templates compute unused local `contactItems`/`contactParts`/`renderContactItem` variables while delegating rendering to `<HeaderContactRow>`.

### 2.4 Portfolio Generator (`client/src/components/portfolios/`, `pages/Portfolio*.tsx`)
- **Templates**: **8** distinct React components (`SpotlightTemplate`, `PosterTemplate`, `DevPortTemplate`, `ModernCreativeTemplate`, `DeveloperTemplate`, `MinimalTemplate`, `EditorialTemplate`, `DoodleTemplate`), mapped across **10** `PortfolioTemplateId`s (`modern` -> `ModernCreativeTemplate`, `executive` -> `MinimalTemplate`).
- **UI Copy & Metadata Drift**:
  - `PortfolioPreviewPage.tsx:489` and `resumePortfolioAdapter.ts:562` still refer to `"20 templates"`.
  - Template names, accents, and descriptions conflict across `registry.ts` (`TEMPLATE_METADATA`), `PortfolioTemplateShowcaseCard.tsx` (`SHOWCASE_TEMPLATES`), and `CreatePortfolioDialog.tsx` (`TEMPLATE_OPTIONS`).
- **Pages**: `PortfoliosPage` uses native `window.confirm()` on delete; `PortfolioEditorPage` (750ms autosave + unmount flush) calls `portfoliosApi.update` without syncing `usePortfoliosStore`; `PortfolioPreviewPage` hides color picker below `xl` (`1280px`) and font picker below `2xl` (`1536px`).

### 2.5 GitHub README Generator (`client/src/components/githubReadme/`, `pages/GithubReadme*.tsx`)
- **Templates**: `registry.ts` defines **17** template entries; `types/githubReadme.ts` defines **24** union IDs; `GithubReadmeLandingPage.tsx:358` inaccurately states `"12 distinct visual identities"`. `getTemplatePreset()` maps those 17 templates down to 7 shared presets.
- **Bugs**:
  - `CreateReadmeDialog.tsx:55,138-143` resets `selectedTemplate` to `"developer"` (not in `README_TEMPLATES`) on open, overriding template clicks from the gallery; its `.md` upload box (`lines 631-649`) lacks drag-and-drop event handlers despite claiming `"or drag & drop"`.
  - `ReadmeTemplateSwitcher.tsx:118` references non-existent `"hacker-terminal"`.
  - `GithubReadmeEditorPage.tsx:475` renders `h-screen overflow-hidden` with its own `<header>` inside `AppLayout` (`Topbar` + `BottomNav`), creating nested full-viewport scroll clipping.

### 2.6 Pricing / Subscription UI
- **Confirmed Absent**: No pricing page, checkout modal, plan badge, credit counter, or paywall UI exists in `client/src/`.

---

## 3. Backend Audit (`server/src/`)

### 3.1 Server Entry, Config & Security Middleware
- **Entry & DB (`server/src/server.js`, `config/env.js`, `config/db.js`, `app.js`)**:
  - Express 5 server with `helmet`, `cookieParser`, `1mb` JSON/urlencoded limits, and reverse-proxy trust (`trust proxy = 1`).
  - Zod env validation requires `JWT_SECRET` (min 32 chars); `MONGO_URI`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_*`, `GITHUB_CLIENT_*`, and `CLOUDINARY_*` are optional.
  - `/api` cold-start DB gate waits if Mongoose `readyState === 2`, permits `/health`, `/auth/me`, `/users/me`, and returns `503` otherwise.
  - Static file routes: `/uploads/avatars` is public; `/uploads/resumes`, `/uploads/job-descriptions`, `/uploads/jds` are guarded by `protect`; **`/uploads/readme-assets` is NOT mounted in `app.js`**, causing uploaded README image URLs to 404.
- **Auth & Rate Limiting (`middlewares/auth.js`, `middlewares/rateLimiter.js`, `constants/index.js`)**:
  - `REQUIRE_AUTH` defaults to `false`: unauthenticated or invalid-token requests on `protect` resolve to shared `guest@resumebuddy.app`.
  - `rateLimiter.js` uses default in-memory `MemoryStore` (`GLOBAL`: 300/15m, `AUTH`: 50/15m, `AI`: 20/1m).
  - **`aiLimiter` gaps**: Applied to `/portfolios/generate/*` and `/github-readme/generate/ai` & `/:id/assist`, but **missing** from `ai.routes.js` (`/section-rewrites`, `/content-suggestions`), `optimization.routes.js` (`POST /`), and `resume.routes.js` (`/generate`, `/generate-from-jd`).

### 3.2 API Routes, Models & Services
- **Route Surface (`routes/index.js`)**: 11 route modules mounted under `/api` with canonical + legacy alias mounts (`/github-readme` & `/readmes`, `/job-descriptions` & `/jds`, `/resume-optimizations` & `/optimizations`, `/ats-evaluations` & `/ats`).
- **Mongoose Models (`models/*.js`)**:
  - `User`: Profile defaults + auth credentials + reset token. No `githubAccessToken` field (even though `githubReadme.controller.js` checks `req.user?.githubAccessToken`), no credit/subscription fields.
  - `Resume`: `user`, file metadata, `parsedData` (`skills` is `Mixed`), `aiChanges`, `template` (String, no enum, default `"classic-rose-serif"`), `customization` (`Mixed`).
  - `ResumeVersion`: `user`, `resume`, `version`, `parsedData` (`Mixed`), `template` (default `"classic"`), `customization` (`Mixed`). Indexed `{ resume: 1, version: -1 }`.
  - `JobDescription`: `user`, `source` (`paste|file`), `text`, extracted JD arrays & `experienceRequired`.
  - `Optimization`: `user`, `resumeId`, `jdId`, `result` scorecard & suggestions.
  - `Portfolio`: `userId` (virtual `user`), `resumeId`, unique `slug`, `status`, content sections, `design` (10-value `template` enum), `publication`.
  - `GithubReadme`: `userId`, 24-value `template` enum (default `"developer-tech-stack"`), `sourceOption`, `content`, `profile`, `statsConfig`, `sections`, `competitive`, `settings`.
  - `Notification`: `user`, `type`, `title`, `body`, `link`, `readAt`.

### 3.3 AI Layer, ATS Scoring, Parsers & Export Services
- **Gemini AI Integration (`services/ai/gemini.service.js`, `base.js`, `retry.js`, `json.js`, `prompts.js`)**:
  - Direct `fetch` to Google Generative Language API (`gemini-2.5-flash` with `thinkingBudget: 0`), 2-attempt retry (`withRetry`), fence/comma-tolerant JSON extraction (`extractJson`), typed `AiError` HTTP mapping.
  - `optimization`, `generation`, `portfolio` extraction, and `githubReadme` generation implement deterministic fallbacks on AI failure; `assist.service.js` and `suggestions.service.js` fail directly without deterministic fallback.
- **PDF & Portfolio/README Exports**:
  - `pdfExport.service.js` maintains one shared Puppeteer browser promise (`getBrowser()`) without a concurrent page semaphore; mints print tokens using `env.JWT_EXPIRES_IN` (`7d`) instead of a short TTL; and `GET /resumes/:id/print-preview` has no `REQUIRE_AUTH=false` guest fallback.
  - `portfolioExport.service.js`, `editorialExport.service.js`, `doodleExport.service.js`, `githubReadme.service.js` build ZIP archives (`archiver`) and bundle local uploads or data URIs.

---

## 4. Verified Critical & High-Priority Bugs

1. **`optimizer.service.js` (`computeMatchMetrics`, lines 39–53) — Critical Scoring Bug**:
   `normalizeToken` strips whitespace (`replace(/[^a-z0-9+#.]/g, "")`), and `rawText.split(" ")` then splits an already space-stripped string, producing a 1-element `Set` containing the entire concatenated resume. Single-word `atsKeywords` fail `resumeTokens.has(normalized)`, corrupting `keywordDensity` and `atsScore`.
2. **`githubReadme.service.js` (`generateReadmeWithAi`, lines 914–920) — Broken Resume-to-README Context**:
   Reads top-level `resume.contact`, `resume.skills`, etc. instead of `resume.parsedData.*`, sending empty `{}` resume context to Gemini.
3. **`ats.controller.js` (`evaluateAtsScorecard`, lines 22–27) — Wrong Parser on Raw JD Text**:
   Parses raw `jdText` with `normalizeResumeText(jdText)` (the resume parser) instead of `parseJdText(jdText)`, passing empty `atsKeywords: []`.
4. **Path Traversal in Export Asset Bundling (`portfolioExport.service.js` & `githubReadme.service.js`)**:
   `findLocalUploadedFile` resolves `/uploads/...` paths via `path.resolve(root, uploadSubPath)` without verifying the resolved target stays inside `root`.
5. **README Asset Upload Bugs (`middlewares/upload.js`, `app.js`)**:
   `uploadReadmeAsset` accepts `image/svg+xml` (stored XSS vector if served inline) and saves under `uploads/readme-assets/`, which is never mounted in `app.js`.
6. **Disk Leak in `jd.service.js` (`createFromFile`)**:
   Uploaded JD files in `uploads/jds/` are never deleted after text extraction.
7. **`versions.service.js` (`duplicateVersion`)**:
   Drops `customization` when duplicating a resume version snapshot.
8. **`CreateReadmeDialog.tsx` (`lines 55, 138-143`)**:
   Resets template selection to non-existent `"developer"` when modal opens, overwriting gallery selection.
9. **`utils/exportDocx.ts` (`line 77`) & `utils/exportPdf.ts`**:
   DOCX export renders `resume.fileName` as candidate heading instead of `data.name`; PDF/DOCX fallback exporters bypass `normalizeResume` and lack unknown-template fallback styles.

---

## 5. Summary of Duplications Found

- **Workflows**: 4 overlapping resume entry paths (`/wizard`, `/build`, `/resumes`, `/optimize` + `/ats-check`) without unified store synchronization.
- **Registry Files**: Resume `templates/index.js` vs `templates/resumeTemplates.ts` (conflicting `LEGACY_MAP`s); Portfolio `registry.ts` vs `PortfolioTemplateShowcaseCard.tsx` vs `CreatePortfolioDialog.tsx`.
- **Scoring & Prompting**: `ats.service.js` (`0.6*structure + 0.4*match`) vs `optimizer.service.js` (`0.6*density + 0.4*match`), while LLM prompt still asks for scores that backend immediately overwrites.
- **Server Utilities**: `normalizeToken` + `resumeSnapshot` (`optimizer.service.js` & `generation.service.js`); PDF/DOCX extraction (`resumeParser.js` & `portfolio.service.js`); `getUploadsSearchRoots` + `findLocalUploadedFile` (`portfolioExport.service.js` & `githubReadme.service.js`).
- **Client Utilities**: `downloadBlob` in `utils/download.ts` duplicated inline across `api/portfolios.ts`, `api/githubReadme.ts`, `GithubReadmeLandingPage.tsx`, `GithubReadmePreviewPage.tsx`; Zustand stores bypasses across detail/editor/checker pages.
