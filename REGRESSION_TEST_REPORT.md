# Phase 9 — Regression Test Report

All regression checks listed below were executed **strictly after the final code edit**.

---

## 1. Automated Build & Static Analysis

| Check | Scope | Result | Timing / Output |
|---|---|---|---|
| Targeted `oxlint` | Final 5 modified client files (`LandingHero.tsx`, `UploadDropzone.tsx`, `billing.ts`, `PortfolioTemplateShowcaseCard.tsx`, `ResumeEditorPage.tsx`) | **PASS** | `0 warnings, 0 errors` (93ms) |
| Production Build (`tsc -b && vite build`) | Full client TypeScript check & production bundle | **PASS** | Built cleanly (`✓ built in 3.40s`, 3,278 modules) |
| Server Syntax Checks (`node --check`) | Modified backend files (`pdfExport.service.js`, `resume.service.js`, `resume.controller.js`) | **PASS** | Exited `0` |

*(Note: Repo-wide `npm --prefix AI-Resume-builder/client run lint` still reports pre-existing unrelated lint items in untouched files such as `GithubReadmeEditorPage.tsx` and legacy template locals; `ReadmeMarkdownPreview.tsx` retains 1 pre-existing `no-useless-escape` warning on `/^\> /gim`.)*

---

## 2. All 10 Resume Templates & Client Export Fidelity (`test_all_10_export.mjs`)

- **Command**: `node ".../scratch/test_all_10_export.mjs"`
- **Outcome**: **`ALL_10_TEMPLATE_EXPORT_TESTS_PASSED`**

Verified across all **10** templates (`classic-rose-serif`, `navy-sidebar-timeline`, `classic-ats-executive`, `photo-header-split-timeline`, `dense-analyst-serif`, `right-sidebar-light`, `banner-header`, `compact-fresher-ats`, `creative-blocks`, `elegant-serif-gold`):

- React SSR HTML preview (`normalizeResume`) vs `@react-pdf/renderer` PDF (`PDFParse`) vs `buildResumeDocx` DOCX (`JSZip` OOXML + `mammoth`):
  - Preserved body text, section headings, special characters (`C++20`, `€50M+`, `99.99%`), bullet formatting (`w:numPr`), external hyperlinks (`w:hyperlink`), `sectionOrder`, `awards`, `certifications`, `languages`, `customSections`, and `references`.
  - Verified short resume + omitted optional sections stayed **1 page** on every template without leaking empty section headers.
  - Verified **`atsMode: true`** strict single-column reading order over sidebar templates (`navy-sidebar-timeline`, `right-sidebar-light`).
  - Verified multi-page pagination (8 experiences + 5 projects + ultra-long URLs) spanning **2–3 PDF pages** with 8/8 experiences and 5/5 projects intact across representative single-col, sidebar, banner, and creative templates.

---

## 3. End-to-End Backend API & Integration Suite (`phase9_backend_qa.mjs`)

- **Command**: `node ".../scratch/phase9_backend_qa.mjs"`
- **Outcome**: **`13 passed, 0 failed`**

1. Health check (`GET /api/health`): `200`, `db=connected`
2. Unauthenticated `GET /api/auth/me`: `200`, `{ user: null }`
3. Auth lifecycle (`POST /auth/register` -> invalid password `401` -> valid `POST /auth/login` -> authenticated `GET /auth/me` -> `POST /auth/logout`): `PASS`
4. Billing & credits (`GET /billing/status`, `GET /billing/transactions`, `GET /billing/preflight/ats_analysis`): `PASS` (`plan="Free Plan (Open Access)"`, `9` features, `ats_allowed=true`)
5. DOCX Upload & Parsing (`POST /api/resumes`): `201`, parsed candidate `Jordan Taylor`
6. 2-Column PDF Upload & Parsing (`POST /api/resumes`): `201`, `status=parsed`
7. Empty 0-byte PDF Guard (`POST /api/resumes`): `400` rejection
8. Scratch Creation, Edit & Version Snapshots (`POST /resumes/blank` -> `PATCH /resumes/:id` -> `GET /resumes/:id/versions`): `PASS`, `2` versions recorded
9. ATS Evaluation (`POST /ats/check` w/o JD and w/ `POST /job-descriptions` JD): `PASS` (`atsScore=61`, `jobMatch=45`, `quality=77`, `parsing=65`, `factors`, `disclaimer`)
10. AI Optimization (`POST /optimizations`): `201`, clean structured result
11. Server Puppeteer PDF (`GET /resumes/:id/pdf?atsMode=true`): `200`, `195,272` bytes `%PDF-`, 1 page, verified via `PDFParse`
12. Portfolio Full Lifecycle (`POST /portfolios`, `PATCH` across all `10` backend template IDs, `GET /export?format=static` [6,971B ZIP with `index.html`], `GET /export?format=source` [57,646B ZIP with `package.json`], `POST /publish` -> public `GET /public/:slug` -> `POST /unpublish`): `PASS`
13. GitHub README Full Lifecycle (`GET /github-readme`, `POST /github-readme`, `POST /:id/export-zip` [620B ZIP with `README.md`]): `PASS`

*(Note: Previously executed standalone `server/scripts/test-portfolio-export.mjs` passed `6/7` checks including cross-user isolation and Vite build of exported React source; the 1 expected failure was unauthenticated export returning `400` rather than `401` while `REQUIRE_AUTH = false`.)*

---

## 4. Post-Fix Chrome DevTools & Lighthouse Re-Verification

- **Lighthouse Desktop Audits**:
  - `/` (`LandingPage`): **Accessibility 100**, **Best Practices 100**, **SEO 100** (`color-contrast`, `heading-order`, `label-content-name-mismatch` **PASS**)
  - `/resumes/new`: **Accessibility 100**, **Best Practices 100**, **SEO 100** (`label-content-name-mismatch` **PASS**)
  - `/intelligence`: **Accessibility 100**, **Best Practices 100**, **SEO 100** (`label-content-name-mismatch` **PASS**)
- **Network Requests**:
  - `/dashboard`: 7 unique API calls (1x each), `0` `429` errors, `0` console errors.
  - `/usage`: 9 unique API calls (`GET /api/billing/transactions?page=1&limit=20` fired once), `0` `429` errors, `0` console errors.
  - `/resumes/:id/edit`: `0` phantom `PATCH` requests on initial load; `Edit \| Preview` toggle and `Preview` pane fit `768x1024` tablet width with `0` horizontal overflow.
- **UI Checks**:
  - `/resumes` displays horizontal rows across `1440x900` and `390x844`.
  - `/github-readme` template preview modal renders wide (`max-w-4xl`), crisp bullet contrast on `#0d1117`, and fallback notices for `503`/`402` external widgets.
  - `/portfolios` renders `"Preview experience"` cleanly in the card metadata row below thumbnails with `0` overlap across all 8 templates.
