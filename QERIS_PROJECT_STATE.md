# QERIS PROJECT STATE

**Last updated:** 2026-12-25 (IST) — final verification after Precision in Motion source changes: `npm run test:all` exit 0, full Playwright 63 passed, 6-width browser audit clean, baselines and visual review refreshed; local dev servers restored and running
**Permanent rules:** see `QERIS_MASTER_PROMPT.md` · **Session detail:** see `QERIS_SESSION_HANDOFF.md`
**Git:** branch `master`, only commit `b01e598` ("Stage 1: architecture, schema, API, security and deployment documentation"); all application implementation, tests, brand assets and docs remain uncommitted in the working tree (preserved; nothing committed/reset/deleted).

---

## 1. Project overview

QERIS Technologies is a premium technology and digital experience company. This repository contains its complete company platform: a public marketing website in the **QERIS Precision in Motion** permanent-light visual system, ten original Three.js precision-instrument service scenes, a five-phase procedural Three.js homepage hero, an enquiry pipeline, optional Firebase visitor accounts, a single-owner admin CMS dashboard, and a Cloudflare Worker API on D1/R2 with optional Resend email, Turnstile and direct-payment instructions.

**Current status:** Stages 0–11 (platform), Stage 13 (Obsidian Prism redesign + audit polish; visually superseded by Stage 14) and **Stage 14 — QERIS Precision in Motion redesign** are complete and locally verified. Stage 12 ("Beyond the Interface") is superseded; no code remains. Earlier 2026-12-25 sessions created the three permanent QERIS continuity files, fixed a confirmed D1 search edge case (long/wildcard search queries across public and admin list endpoints) via `containsText()`, and restored the local runtime after `connect ECONNREFUSED 127.0.0.1:8787` (the Worker had been stopped). **Both local dev servers are currently running** (`npm run dev:worker` on `:8787`, `npm run dev:web` on `:3000`) after the final Precision in Motion verification. **No local implementation task is pending.** Launch/deployment is blocked only on owner credentials/content and explicit deployment approval. Nothing has been deployed, purchased or configured externally.

---

## 2. Technology stack and architecture

| Layer | Technology / location |
| --- | --- |
| Frontend | Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5, Three.js 0.188, `firebase` Web SDK 13.5, `react-markdown` + `remark-gfm` — `apps/web` |
| API | Cloudflare Worker (TypeScript, explicit typed router, `jose` RS256 verification), Wrangler 4.177 — `apps/worker` |
| Data / storage | Cloudflare D1 (SQLite, raw SQL + migrations) and R2 (media, MIME/magic-byte validated) |
| Shared contracts | `packages/shared`: types, Zod validation, constants, animation specs, canonical 10-service JSON |
| Tests | Vitest 4.1 + `@cloudflare/vitest-plugin` Workers pool; Playwright 1.66 (system Chrome) + `@axe-core/playwright` |
| Tooling | ESLint 9 (`scripts/lint-web.mjs`), strict TypeScript, custom asset/seed/provisioning scripts |

**Architecture in brief**
- Public pages are Server Components fetching Worker `/api/v1` public endpoints with short revalidation; canonical services ship in `packages/shared` as fallback so pages stay indexable during API outage. Interactive pieces (drawer, 3D canvases, explorer, form, auth, admin) are client components.
- Worker: explicit router, CORS allowlist (`WEB_ORIGINS`), security headers, request IDs, error envelope; D1 parameterized queries; R2 streaming; audit logging with sensitive values stripped.
- Shared brand resolution: stored data defaults to `[COMPANY_NAME]`; `apps/web/src/lib/brand.ts` displays **QERIS Technologies** publicly and never exposes the placeholder.

---

## 3. Existing routes and features (all implemented)

### Public
| Route | Features |
| --- | --- |
| `/` | `AtelierHero` (eyebrow `QERIS TECHNOLOGIES`, H1 “Engineering the next dimension of digital.”, supporting copy, `Start a Project` / `Explore Our Work`, five-phase Precision Field Three.js scene, responsive `<picture>` desktop/mobile posters + media-scoped preloads, storyboard rail, brand reveal), `BrandManifesto`, `CapabilitiesSection` + `ServiceExplorer` (single live stage + ten index rows), `WorkShowcase`, `ProcessSequence` (4 stages), `ExpertiseSection`, `CompanyChamber`, conditional insights preview, `ConnectionFinale` |
| `/services` | Capability atlas header, `ServiceExplorer`, three craft principles, CTA |
| `/services/[slug]` | Ten SSG canonical service dossiers: “Capability scene NN / 10” eyebrow, numbered world index, bespoke Three.js precision-instrument scene + poster stage, dossier section nav, problems, what changes, approach, delivery stages, tools/technologies, FAQs, related projects, CTA “Enquire about this service” prefilled with service; unknown/inactive → 404 |
| `/work`, `/work/[slug]` | Filters by category, project type and GET search; honest empty states; internal demo labelled; case-study fields with disclosure, optional outcomes, gallery, links, CTA |
| `/about` | Focus, method principles, “This website, in practice”, CTA |
| `/team` | Published profiles only; honest empty state |
| `/insights`, `/insights/[slug]` | Search/category filters; article page with safe Markdown, cover, author, related, CTA; honest empty state |
| `/contact` | Exactly eight-field enquiry form, “What happens next”, privacy note, optional direct contact/payment instructions from settings only |
| `/privacy`, `/terms` | Policies describing real data flows, storage, processors, direct payment instructions |
| `/sign-in`, `/account` | Optional Firebase email/password sign-in, create-account and reset; profile editing (display name, bio, country); graceful unconfigured states; noindex |
| `/sitemap.xml`, `/robots.txt` | Published content only; disallows `/admin`, `/account`, `/sign-in`; 404 page branded |

### Admin (owner-only UI guard + server enforcement on every route)
`/admin` overview (real DB stats + recent activity/enquiries) · `/admin/enquiries` + detail (status workflow, private notes, activity) · `/admin/projects` (CRUD, categories, services, media, links, SEO, publish/archive, draft preview) · `/admin/services` (CRUD, reorder, media, publish/archive) · `/admin/insights` (CRUD, categories, cover, safe Markdown preview, publish workflow) · `/admin/media` (R2 upload, preview, search/filter, metadata, safe delete) · `/admin/team` (CRUD, portrait media) · `/admin/testimonials` (CRUD, recorded consent required before publish) · `/admin/settings` (branding, contact, socials, SEO, direct payment instructions, notification email) · `/admin/audit` (filterable audit log).

### Worker API (`/api/v1`)
- Public: `GET /health`, `/settings/public`, `/services`, `/services/:slug`, `/projects`, `/projects/:slug`, `/project-categories`, `/articles`, `/articles/:slug`, `/article-categories`, `/team`, `/testimonials`, `/media/:id/file`; `POST /enquiries`.
- User: `/me`, profile update (`/me/profile`); role is never accepted from clients.
- Admin (owner only): CRUD + publish/unpublish/delete/reorder for content entities, enquiries, notes/status, media upload/update/delete, settings, audit list.
- DB tables: `users`, `user_profiles`, `media_assets`, `project_categories`, `projects`, `project_media`, `project_services`, `services`, `enquiries`, `enquiry_notes`, `enquiry_activity`, `article_categories`, `articles`, `team_members`, `testimonials`, `site_settings`, `audit_logs`, `rate_limits`. Migrations: `apps/worker/migrations/0001_initial.sql`, `0002_seed_services.sql`.

---

## 4. Implemented components and assets

**Design system / shell**
- `apps/web/src/app/precision.css` — **Precision in Motion** visual authority (6,309 lines): bone/ivory folio tokens, Instrument Serif + Manrope + JetBrains Mono, dark basalt instrument panels, responsive rules, reduced-motion/print handling; maps legacy token aliases so shared/auth/admin surfaces inherit the palette.
- `apps/web/src/app/qeris.css` — previous Obsidian Prism layer retained as fallback/base; `apps/web/src/app/globals.css` — legacy base tokens + shared/auth/admin styles.
- `apps/web/src/app/layout.tsx` — imports `globals.css` → `qeris.css` → `precision.css`; `<html lang="en" data-theme="light">`, `colorScheme: "light"`, `themeColor: "#F2EEE4"`; no theme toggle or stored preference.
- `components/site/`: `BrandMark` (monogram/lockup/defs; retuned mid-tone metallic gradient `#DCC191 → #B08A52 → #8C6A3C → #4F8E82 → #7E939D → #DCC191`), `SiteHeader` (sticky nav, account menu, portaled focus-trapped mobile drawer), `SiteFooter` (resolved brand), `ServiceExplorer` (single sticky dark instrument stage with per-scene tints and ten rows), `WorkCard`, `Breadcrumbs`, `NotFoundContent`, `JsonLd`, `Reveal`.
- `lib/`: `brand`, `webgl` (hardware probe), `api`, `canonical`, `config`, `content`, `defaults`, `firebase`, `format`, `safe-path`, `seo`, `server-api`.

**Homepage and 3D**
- `components/home/AtelierHero.tsx` — Precision Field hero markup/copy, responsive `<picture>` posters, preload links, live/still fallback states, five-phase storyboard, brand reveal and interaction hint.
- `components/home/sections.tsx` — manifesto, capabilities, work, process, expertise, company, conditional insights, finale with Precision in Motion copy.
- `components/three/HeroAtelierCanvas.tsx` — five-phase Precision Field scene (20 s loop): anodised bezel, bone dial, brass rings/ticks, compass needle, illuminated core, verdigris orbit ring, GLSL polar calibration field, instanced needle field and vermilion beacon prisms.
- `components/three/scene-kit.ts` — renderer bootstrap, quality detection, basalt/bone/brass/vermilion/verdigris material helpers, procedural PMREM studio environment, loop/lifecycle controller.
- `components/three/scenes/*.ts` + `components/three/scenes/scene-helpers.ts` — ten new scene modules; `components/three/service-scenes.ts` maps each `AnimationKey` to its builder.
- `components/three/ServiceSceneCanvas.tsx`, `components/animations/ServiceAnimation.tsx` — dynamic canvas wrapper / poster-first stage with Pause/Play and status notes.

**Other surfaces**
- `components/forms/EnquiryForm.tsx` (exactly 8 fields), `components/auth/AuthProvider.tsx`, `components/admin/*` (AdminFrame, AdminContext, editors for projects/services/articles/team/testimonials, MediaLibrary/Picker, forms, CategoryManager, UI, focus-trap hook).

**Brand and public assets**
- `brand/`: updated `qeris-logo-primary.svg`, `qeris-logo-monochrome.svg` (currentColor ink default, `--qeris-cut` bone), `qeris-monogram.svg`, `qeris-monogram-mono.svg` (cut default `#0B0E0D`), regenerated `exports/qeris-logo-primary.png` and `exports/qeris-monogram-256.png`, `README.md` (guidelines).
- `apps/web/public/`: updated `favicon.svg`, matching `brand/*` copies, regenerated `icons/favicon-16.png`, `icons/favicon-32.png`, `icons/icon-512.png`, `apple-touch-icon.png`, redesigned `og-image.png` (1200×630), ten `animations/*.webp` (1200×750), `hero/atelier-poster.webp` (1320×1180), `hero/atelier-mobile-poster.webp` (900×760), fonts (`InstrumentSerif-Regular.woff2`, `InstrumentSerif-Italic.woff2`, `manrope-latin-var.woff2`, `jetbrains-mono-latin-var.woff2`, legacy `anybody-var.woff2`, `figtree-var.woff2`), `fonts/OFL.txt`, `fonts/licenses/*-OFL.txt` (including `instrument-serif-OFL.txt`).

**Scripts**
- `scripts/capture-assets.mjs` (`npm run posters`), `generate-seed-sql.mjs` (`npm run seed:sql`), `admin-provision.mjs` (`npm run admin:provision`), `dev-e2e-worker.mjs`, `lint-web.mjs`.

---

## 5. Completed milestones

| Stage | Scope | Status |
| --- | --- | --- |
| 0 | Environment inspection, isolation, taste-skill v2.6.0 installed/read | Complete |
| 1 | Architecture, schema, API, security, testing, design, animation, deployment docs; env template; Git init | Complete |
| 2 | Monorepo scaffold, shared package, tooling | Complete |
| 3 | Initial design system/theme/shell/public pages | Complete (visually superseded by Stage 13) |
| 4 | Ten service animations with posters/fallbacks | Complete (rebuilt as Three.js worlds in Stage 13) |
| 5 | Worker API, D1 migrations, R2, seed, integration tests | Complete |
| 6 | Firebase auth client, sign-in, account, admin guard | Complete |
| 7 | Admin dashboard (all editors, enquiries, media, settings, audit) | Complete |
| 8 | Enquiry E2E, D1 rate limits, Resend status handling | Complete |
| 9 | SEO, sitemap/robots/JSON-LD, policies, accessibility, responsive | Complete |
| 10 | Unit/integration/E2E/security/visual/accessibility tests and browser review | Complete |
| 11 | Deployment docs, secret scan, handover, quality audit | Complete (no deployment performed) |
| 12 | Beyond the Interface redesign | Superseded by Stage 13; no live code remains |
| 13 | QERIS Obsidian Prism redesign + brand + 10 Three.js worlds + hero + copy/mobile/docs polish + visual evidence | Complete; visually superseded by Stage 14 |
| 14 | QERIS Precision in Motion redesign: permanent-light folio system, Instrument Serif, five-phase hero, ten new precision-instrument scenes, brand/metadata/copy updates, regenerated posters/OG, refreshed baselines + 52 visual-review captures | Complete and verified 2026-12-25 |

**Stage 13 polish pass (2026-12-24 → 2026-12-25)** covered: public copy cleanup across pages/sections, mobile hero stacked full-width CTAs with visible ghost outline + dedicated mobile poster and media-scoped preloads, `brand/README.md`, complete OFL licence files, stale comment cleanup, full docs rewrite, refreshed visual baselines (9 tests / 11 images) and `docs/visual-review/` captures (52 PNGs), and full QA.

**Stage 14 — Precision in Motion (2026-12-25)** replaced Obsidian Prism across the site: added Instrument Serif + licences; wrote `precision.css`; rebuilt the hero around the five-phase Precision Field (Calibrate/Align/Vector/Flow/Resolve) with new copy; rewrote `scene-kit.ts`, `HeroAtelierCanvas.tsx`, all ten scenes under `components/three/scenes/` plus `scene-helpers.ts`, `service-scenes.ts`; retuned `BrandMark` gradient and brand/favicon SVGs; regenerated raster brand exports and favicon/app icons from the updated SVGs; updated home/services/service-detail copy and metadata; updated tests for permanent-light theme; regenerated all 13 poster/hero/OG assets; refreshed 11 Playwright visual baselines; regenerated 52 visual-review PNGs; completed 6-width responsive audit and final suites. Resolved the 4.27:1 dossier eyebrow contrast issue with text-safe `--world-accent` tints and removed all 7 unused-variable ESLint warnings.

---

## 6. Known bugs, limitations and unresolved items

- **No failing tests, typecheck, lint, build or axe violations known; ESLint reports 0 errors / 0 warnings.**
- **Resolved 2026-12-25 (Precision in Motion):** service-dossier `.instrument-label` world accents failed axe contrast at 4.27:1 on bone (`digital-structure` `#8c6a3c`); replaced with text-safe `--world-accent` tints (`#6E522C`, `#1E6E60`, `#4A6470`, `#B23A16`) and verified all ten service pages clean via axe. Removed 7 unused-variable ESLint warnings in hero/scene modules.
- **Raw Playwright screenshot overlay (tooling, not app):** dev-only “N 1 Issue” hydration notice in raw review screenshots was caused by helper scripts mutating `<html style="scroll-behavior">`; fixed in the `/tmp/opencode` review helper (`behavior: "instant"`, hide `nextjs-portal`). App browser console is clean; production build unaffected.
- **Resolved 2026-12-25 (API connection outage):** the site showed `connect ECONNREFUSED 127.0.0.1:8787` because the local Worker dev process was not running while Next.js was on `:3000`. The request comes from SSR `fetch()` in `apps/web/src/lib/server-api.ts` using the local fallback `http://localhost:8787` in `apps/web/src/lib/config.ts`; no `.env.local` or `.dev.vars` overrides existed and the site is not deployed. Starting the Worker via `npm run dev:worker` restored all functionality. No code/config fix was required; keep both servers running for local use (`npm run dev` alone starts web only).
- **Resolved 2026-12-25:** D1 rejected `LIKE` patterns ≥50 characters with `SQLITE_ERROR: LIKE or GLOB pattern too complex`, so long search queries returned 500 on public and admin search endpoints. All 11 search clauses now use `containsText()` (`instr(lower(column), lower(?)) > 0`) in `apps/worker/src/services/utils.ts`; regression coverage in `apps/worker/test/search.test.ts`.
- **Service-list discrepancy (needs owner confirmation):** original brief lists Content Creation and Video Editing; canonical implemented services instead include Data Analytics & BI and API & Cloud Integration. See `QERIS_MASTER_PROMPT.md` §1.
- Dev-only React notice from inline JSON-LD `<script>` in `JsonLd` is benign (Next.js 16 documented pattern), absent in production console; structured data verified in SSR HTML/tests.
- Unconfigured external integrations behave honestly: sign-in shows "not configured"; email reports `not_configured`; public lists show empty/unavailable states. Real Firebase browser auth, Resend delivery, Turnstile and production R2 cannot be exercised locally without credentials; covered by signed RS256 test tokens/stubs.
- Auth/admin gate browser tests ran against the unconfigured local Firebase state; full authenticated browser CRUD journeys need live Firebase config/emulator locally and are covered at API/guard level by Worker integration tests with signed RS256 test tokens (auth-admin gate tests self-skip only when Firebase env vars are configured).
- **No automated PII retention/deletion job yet** (documented in `docs/DEPLOYMENT.md` §7); owner must define retention.
- Root helper scripts `.audit-tmp.mjs` and `.capture-tmp.mjs` from an earlier undocumented session remain untracked and are preserved (not part of the build).
- Only initial commit exists; all application work is uncommitted. Commit intentionally when the owner wants a checkpoint; do not commit `.env*` or secrets.
- **Current dev servers (after Stage 14 verification):** both `npm run dev:worker` (`:8787`) and `npm run dev:web` (`:3000`) are running; see `QERIS_SESSION_HANDOFF.md` §8 for commands/PIDs/logs. Stop only when intentional — local site SSR fails without the Worker.

---

## 7. Backend and integration status

| Integration | Status | Notes |
| --- | --- | --- |
| Cloudflare Worker + D1/R2 (local) | Working locally | Wrangler dev; migrations + dev seed scripts; 54 integration tests pass in Workers pool |
| Cloudflare production (D1/R2/Worker) | Not deployed / not configured | Requires owner account, D1 database ID, R2 bucket, domain, secrets, explicit approval |
| Firebase Auth | Implemented, unconfigured locally | Needs Firebase Web app config + owner UID/email; Email/Password provider; owner via `admin:provision` |
| Resend email | Implemented, `not_configured` | Needs API key + verified sender; truthful statuses tested with stubs |
| Turnstile | Implemented, optional/off | Needs site key + server secret |
| Direct payments | Implemented as optional instructions | Blank defaults hidden; no checkout/gateway; owner must supply verified identifiers |
| Vercel hosting | Not deployed | Frontend env vars documented in `docs/DEPLOYMENT.md` |
| Domain / canonical URL | Not configured | Falls back to `http://localhost:3000`; set `NEXT_PUBLIC_SITE_URL` in production |

**Config notes (no secrets stored here):** `.env.example` documents all env vars. Local copies may be `.env.local` (web) and `apps/worker/.dev.vars` (worker), both gitignored; do not overwrite them if present. In the 2026-12-25 restore session neither file existed; local defaults (`http://localhost:8787` for the API, `http://localhost:3000` for the site) worked without env files. Production requires `NEXT_PUBLIC_API_URL` (and optionally `API_URL`) set to the deployed Worker origin — never localhost. Production secrets are set with `wrangler secret put` (`RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `RATE_LIMIT_SALT`). `FIREBASE_JWKS_JSON` is test-only and ignored when `ENVIRONMENT=production`.

---

## 8. Testing status

**Suites**
- Shared unit tests: 2 files, **21 tests** (`packages/shared/src/*.test.ts`) — validation/schemas, enquiry fields, budgets, safe URLs, constants.
- Web unit tests: 2 files, **21 tests** (`apps/web/tests/`) — `EnquiryForm`, lib helpers.
- Worker integration tests: 9 files, **54 tests** (`apps/worker/test/`) — migrations/seed, auth/JWKS, owner guard, CRUD, enquiry pipeline, rate limits, media, audit, settings, HTTP security, long/wildcard search regression.
- Playwright: **63 tests** across `tests/*.spec.ts` — public journeys, ten service pages, animations/fallbacks/reduced-motion/WebGL, enquiry E2E, auth/admin gates, responsive/permanent-dark/drawer/overflow, security/SEO/CORS/search escaping, a11y axe scans (15), visual snapshots (9 tests / 11 images).
- Build: Next.js production build outputs **40 generated static pages** (ten SSG service pages, etc.).

**Latest verified results (2026-12-25, final Precision in Motion state after all source changes):**
- `npm run test:all` — **exit 0** (`/tmp/opencode/qeris-precision-test-all.log`): strict typecheck shared/worker/web; ESLint 0 errors / 0 warnings; **21 shared + 21 web + 54 Worker = 96 unit/integration tests passed**; Next.js production build generated **40 static pages**.
- `npx playwright test --config playwright.config.ts` — **exit 0: 63 passed (2.6m)** (`/tmp/opencode/playwright-final.log`) against pre-started isolated e2e Worker + Next dev web; includes 15 axe scans, 4 animation/fallback/reduced-motion/WebGL tests, unconfigured auth/admin gate journeys, enquiry E2E, public navigation/work filters/empty states, responsive/permanent-light/drawer/overflow, security/SEO/CORS/search escaping, and 9 `@visual` snapshot tests.
- **Visual baselines refreshed:** `npx playwright test --config playwright.config.ts --update-snapshots` regenerated all 11 images across 9 `@visual` tests in `tests/visual.spec.ts-snapshots/` for Precision in Motion; full suite then passed against them and key images were visually inspected.
- **Visual review captures:** 52 PNGs in `docs/visual-review/` refreshed from the current design via `/tmp/opencode/capture-review.mjs` (hidden `nextjs-portal`, light `colorScheme`, no inline-style mutation), with zero new hydration/error/warn lines in dev log.
- **6-width responsive audit:** 1920 / 1440 / 1024 / 768 / 390 / 360 px across 14 routes (`/`, `/services`, `/services/ai-machine-learning`, `/services/web-development`, `/work`, `/about`, `/team`, `/insights`, `/contact`, `/privacy`, `/sign-in`, `/admin`, `/account`, `/does-not-exist`): zero console/page errors and zero horizontal overflow; inspected home/services/service-detail at every width plus mobile drawer at 390/360.
- **Axe service sweep:** all 10 canonical service detail pages scanned at 1440 px — zero serious/critical violations after text-safe `--world-accent` tints.
- **Assets refreshed:** `npm run posters` generated all 10 service posters + 2 hero posters + OG image with `errors=0` per scene; visually inspected. Hero forced-live capture confirmed new 3D instrument renders.
- **Earlier same-day sessions:** D1 long/wildcard search fix (`containsText()`, 11 queries, regression test), restore of local Worker runtime. Earlier visual baselines/captures are superseded by the Stage 14 refresh above.

**Known test-environment notes**
- No real Firebase/Cloudflare/Resend/domain credentials are used by tests.
- Local full-stack dev requires **both** `npm run dev:worker` (`:8787`) and `npm run dev:web` (`:3000`). Root `npm run dev` starts only the web app; without the Worker, SSR `server-api.ts` fetches fail (`TypeError: fetch failed`, cause `ECONNREFUSED 127.0.0.1:8787`) and client API calls fail. Leave both running for local site use.
- `npm run posters` requires local web + Worker running and uses software WebGL only for capture via `window.__QERIS_FORCE_LIVE_3D__`.
- Playwright config reuses existing servers when `CI` is unset; `scripts/dev-e2e-worker.mjs` boots an isolated local D1/R2 on `:8787`; web runs on `:3000`. When Playwright spawns the e2e worker itself, the detached `wrangler dev` child can keep the runner waiting on shutdown after all 63 tests pass; pre-starting the isolated worker (so Playwright reuses it) lets the run exit cleanly (`EXIT=0`). Stop only the temporary e2e Worker and its dev web server after tests, then restore the real dev pair on `:8787` / `:3000`.
- Playwright must launch with `channel: "chrome"`; the bundled Chromium headless shell is not installed. Headless Chrome uses SwiftShader, so live 3D falls back to posters unless `window.__QERIS_FORCE_LIVE_3D__ = true` is set by captures/tests.
- Worker search must avoid SQL `LIKE` because of the D1 50-character pattern limit; keep `instr(lower(...), lower(...))` and the regression test when changing queries.

---

## 9. Important file locations

| Purpose | Path |
| --- | --- |
| Permanent creative/technical rules | `QERIS_MASTER_PROMPT.md` |
| Project state (this file) | `QERIS_PROJECT_STATE.md` |
| Session continuity | `QERIS_SESSION_HANDOFF.md` |
| Historical handoff / plan | `SESSION_HANDOFF.md`, `DEVELOPMENT_PLAN.md` |
| Architecture / schema / API / security / testing / deployment | `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `docs/DEPLOYMENT.md` |
| Design & copy direction | `docs/DESIGN_AND_COPY.md` |
| Animation specs | `docs/ANIMATIONS.md`, `packages/shared/src/animations.ts` |
| Brand assets & guidelines | `brand/README.md`, `brand/`, `apps/web/public/` |
| Visual system | `apps/web/src/app/precision.css` (authority), `qeris.css` (previous layer), `globals.css`, `layout.tsx` |
| Precision scenes | `apps/web/src/components/three/scenes/`, `service-scenes.ts`, `scene-kit.ts`, `HeroAtelierCanvas.tsx` |
| Frontend source | `apps/web/src/` |
| Worker source / migrations / seeds | `apps/worker/src/`, `apps/worker/migrations/`, `apps/worker/seed/dev_seed.sql` |
| Shared package | `packages/shared/src/`, `packages/shared/data/services.json` |
| Scripts | `scripts/` |
| Tests and baselines | `tests/`, `tests/visual.spec.ts-snapshots/`, `apps/web/tests/`, `apps/worker/test/`, `packages/shared/src/*.test.ts` |
| Visual review captures | `docs/visual-review/` |
| Env template | `.env.example` |
| Git repo | branch `master`, commit `b01e598` |

---

## 10. Pending owner inputs before launch

1. Confirmed company/legal name, contact details, real social links, legal policy review; confirm the service-list gap above.
2. Firebase project Web app config + owner UID/email for provisioning.
3. Cloudflare account, D1 database ID, R2 bucket name, production domain, Worker origin.
4. Resend API key, verified sender, admin notification email (optional); Turnstile keys (optional).
5. Real projects, articles, team profiles, consented testimonials, verified payment instructions.
6. Explicit owner approval before any deploy, domain purchase or external infrastructure change.

Next operational steps once provided: follow `docs/DEPLOYMENT.md` in order, then re-run `npm run test:all` and Playwright against deployed origins.
