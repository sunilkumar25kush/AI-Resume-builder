# POTENTIAL_BREAKING_CHANGES.md — Risk Register & Migration Safeguards

**Project:** AI Resume Builder (`AI-Resume-builder/`)  
**Purpose:** Identifies coupling, data migration, export, security, and runtime risks that could break existing functionality during Phase 1–5 restructuring.

---

## 1. Template ID, Schema & Legacy Data Risks

### 1.1 Resume `LEGACY_MAP` Divergence
- **Coupling:** Existing `Resume` documents in MongoDB may contain legacy `template` values (`"classic"`, `"modern"`, `"minimal"`, `"compact"`, `"executive"`, `"creative"`, `"startup"`, `"google"`, `"microsoft"`, `"harvard"`, `"elegant"`, `"modern-pro"`, `"tech-engineer"`, `"navy-executive"`, `"timeline"`) or default `"classic"` on `ResumeVersion` snapshots.
- **Risk:** Currently `templates/index.js:126-143` maps `"compact"` → `"compact-fresher-ats"` and `"creative"` → `"creative-blocks"`, whereas `templates/resumeTemplates.ts:89-91` maps `"compact"` → `"dense-analyst-serif"` and `"creative"` → `"classic-rose-serif"` (and misses `google`, `microsoft`, `harvard`, `elegant`). Unifying them changes which visual template renders in Preview/Print vs TemplatePicker for older saved resumes.
- **Mitigation:** Preserve canonical mapping from `templates/index.js` (`getTemplateById`), verify existing DB documents before migrating default strings, and never delete legacy aliases from `LEGACY_MAP`.

### 1.2 `Resume.parsedData` Mixed Shapes & Partial Template Support
- **Coupling:** `Resume.js` stores `skills`, `certifications`, `languages`, `awards`, `coursework`, and `ResumeVersion.parsedData` as Mongoose `Schema.Types.Mixed`. Templates consume these only after passing through `client/src/templates/normalizeResume.js`.
- **Risk:** Updating `ResumeEditorPage` (`editorForm.ts`), `exportPdf.ts`, or `exportDocx.ts` without matching `normalizeResume.js` can silently drop user skills, coursework, references, or custom sections on save/export.
- **Mitigation:** Always preserve unknown fields during `ResumeEditorPage` form serialization and keep `normalizeResume.js` backward-compatible with both flat `string[]` skills and `{ category, items }` objects.

### 1.3 Portfolio & GitHub README Enum Drift
- **Risk:**
  - `Portfolio.js` accepts `["spotlight", "poster", "devport", "creative", "developer", "minimal", "modern", "executive", "editorial", "doodle"]`, while `portfolioExport.service.js` maps `modern` → `creative`, `executive` → `minimal`, and unknown → `devport`. Renaming `modern`/`executive` on backend breaks old DB records.
  - `GithubReadme.js` defaults to `"developer-tech-stack"` with 24 enum values, while `githubReadme.validation.js` defaults to `"developer"`. Removing any of the 24 backend enum strings will cause Mongoose validation failures when reading/updating older README documents.
- **Mitigation:** Keep all 10 Portfolio enum IDs and 24 GitHub README enum IDs valid in Mongoose schemas; handle template normalization cleanly via additive alias maps.

---

## 2. Export & Headless Print Compatibility Risks

### 2.1 Puppeteer `/print/:id` Contract Fragility
- **Coupling:** `pdfExport.service.js` launches Chromium, navigates to `${clientUrl}/print/${resumeId}?token=...&density=...&theme=...`, and blocks until `#print-ready` appears in the DOM after `document.fonts.ready`.
- **Risk:**
  - Changing the `/print/:id` URL path, removing `#print-ready`, renaming `--resume-*` CSS variables in `styles/resume-canvas.css`, or showing `WebsiteSplashLoader` on `/print/*` will break or hang server PDF export globally.
  - `GET /api/resumes/:id/print-preview` bypasses `protect` middleware; removing `?token=` support or failing to accommodate `REQUIRE_AUTH=false` guest sessions breaks `/print/:id` access.
  - Running Puppeteer on low-memory containers (e.g., 512MB Render free tier) without a concurrency queue can crash the Node process with Chromium OOM during concurrent PDF downloads.
- **Mitigation:** Keep `/print/:id` route, `#print-ready`, and `WebsiteSplashLoader` `/print/` exclusion untouched; add a concurrency limit (`1–2` concurrent renders) and `try/finally` `page.close()` cleanup.

### 2.2 Client PDF Fallback (`@react-pdf/renderer`) vs Server Puppeteer Mismatch
- **Risk:** If server Puppeteer fails or times out, `exportPdfClient.ts` falls back to `@react-pdf/renderer` (`exportPdf.ts`), which currently ignores `normalizeResume()`, `sectionOrder`, and throws if `template` is absent from `EXPORT_STYLES`.
- **Mitigation:** Add safe `getExportStyle()` fallback and `normalizeResume()` adapter before touching any export buttons.

### 2.3 Portfolio & GitHub README ZIP Export Asset Resolution
- **Risk:** Both `portfolioExport.service.js` and `githubReadme.service.js` inspect `/uploads/...` URLs and `data:image/...;base64,...` to bundle files into exported ZIP archives. Fixing the path-traversal vulnerability (`path.resolve` boundary check) too restrictively could break legitimate relative URLs like `/uploads/avatars/...`.
- **Mitigation:** Normalize paths and assert `resolved.startsWith(path.resolve(root) + path.sep)` against allowed upload roots (`uploads/avatars`, `uploads/readme-assets`, etc.) and verify with tests.

### 2.4 README Upload Static Mount & SVG XSS Risk
- **Risk:** `uploadReadmeAsset` stores files under `uploads/readme-assets/`, which is currently **not mounted** in `app.js`, and accepts `image/svg+xml`. Simply mounting it with `express.static` would expose stored XSS via uploaded SVG scripts.
- **Mitigation:** Disallow raw inline SVG execution (restrict to PNG/JPEG/WebP/GIF or serve SVGs strictly as `Content-Disposition: attachment` with `X-Content-Type-Options: nosniff` / upload to Cloudinary).

---

## 3. API Contract, Scoring & Store State Risks

### 3.1 Scoring Algorithm Shifts (`optimizer.service.js` & `ats.controller.js`)
- **Risk:** Fixing `computeMatchMetrics` (word tokenization before delimiter stripping) and `ats.controller.js` (`parseJdText` instead of `normalizeResumeText`) will change numeric `atsScore` and `keywordDensity` outputs for the same Resume + JD pair compared to historical `Optimization` records stored in MongoDB.
- **Mitigation:** Existing historical `Optimization` documents store snapshot results inline (`result.atsScore`, etc.) and will remain intact, while newly generated runs produce accurate scores. Document this clearly for QA.

### 3.2 Route Aliases Removal Risk
- **Coupling:** Backend `routes/index.js` and feature routers expose duplicate alias paths (`/api/jds` & `/api/job-descriptions`, `/api/optimizations` & `/api/resume-optimizations`, `/api/ats` & `/api/ats-evaluations`, `/api/readmes` & `/api/github-readme`, `/resumes/blank` & `/resumes/templates/blank`, etc.).
- **Mitigation:** Retain all aliases during Phase 1–4; never remove an alias unless all client callers and external links have been verified migrated.

### 3.3 Zustand Store Cache & Multi-Component Sync
- **Risk:** Adding `update()` sync or shared `useResumesStore` caching in `AtsCheckPage` / `ResumeEditorPage` / `PortfolioEditorPage` requires handling stale pagination (`list()` defaults to `limit=20` on backend). If a user has >20 resumes/portfolios, relying solely on `store.items` without an `itemsById` lookup fallback on detail pages could miss older items.
- **Mitigation:** Detail/editor pages should continue fetching by `:id` when absent from store, while also updating matching items inside the Zustand store.

---

## 4. Authentication, Privacy & Future Monetization Risks

### 4.1 Temporary Open Guest Mode (`REQUIRE_AUTH = false`)
- **Risk:**
  - All anonymous visitors currently share one MongoDB user (`guest@resumebuddy.app`). Any visitor can view, edit, or delete resumes, JDs, optimizations, portfolios, READMEs, and `/uploads/resumes` + `/uploads/jds` created by another anonymous visitor.
  - Because `app.js` permits any `*.vercel.app` origin with `credentials: true`, any third-party Vercel preview app can make credentialed browser requests against the backend when a user is signed in.
  - `ResumeWizardPage` / `ProfilePage` / `SettingsPage` behave differently when transitioning between `guest@resumebuddy.app` and authenticated users once `REQUIRE_AUTH` is re-enabled: data created during guest mode remains under `guest@resumebuddy.app` and will **not** automatically transfer to newly registered personal accounts.
- **Mitigation:** Keep `REQUIRE_AUTH` strictly temporary for demo/exploration; avoid seeding sensitive personal data into guest mode; migrate `app.js` CORS to an explicit origin allowlist before restoring production user accounts.

### 4.2 Public Portfolio PII & Custom CSS Exposure
- **Risk:** `GET /api/portfolios/public/:slug` omits internal IDs (`_id`, `userId`, `resumeId`), but returns `profile.email`, `profile.phone`, and un-sanitized `design.customCss` (up to 10KB). Injecting raw `customCss` or exposing phone numbers publicly introduces privacy and CSS-injection risks.
- **Mitigation:** Add explicit contact-visibility toggles before hiding `email`/`phone` (to avoid breaking Contact sections on published portfolios) and sanitize/scope `customCss`.

### 4.3 GitHub OAuth & Access Token Handling
- **Risk:** `exchangeGithubOAuthCode` returns raw GitHub `access_token` in response JSON, `checkProfileRepo` accepts `token` in `req.query.token` (exposing tokens in proxy/server access logs), and `getGithubOAuthUrl` trusts arbitrary client `state`.
- **Mitigation:** Move `token` from query params to request body or `Authorization` header (keeping backward compatibility during transition), validate OAuth `state` against a signed/short-lived nonce, and avoid logging request headers/queries.

### 4.4 Future Credit / Subscription Integration Risks
- **Risk:** Because no billing or credit schema exists today, adding paid AI quotas later requires:
  1. Re-enabling authentication (`REQUIRE_AUTH = true`) so credits belong to real user accounts rather than a shared guest pool.
  2. Atomic DB deduction (`User.findOneAndUpdate({ _id, credits: { $gte: cost } }, { $inc: { credits: -cost } })`) **before** calling Gemini, with compensating refund if Gemini fails, to prevent race-condition negative balances or double-charging on retries (`retry.js`).
  3. Differentiating `aiLimiter` rate limits from billable credit consumption (and exempting deterministic fallbacks from charging credits when AI is unavailable).
