# Development Plan

**Current stage:** Stages 0–14 complete. **Stage 14 — QERIS Precision in Motion** (permanent-light bone/ivory editorial folio with basalt instrument stages, five-phase Three.js hero and ten procedural service scenes) is the live visual system and is locally verified. Earlier directions (Stage 13 Obsidian Prism, Stage 12 Beyond the Interface, original Afterimage) are superseded and retained only as history. No local implementation task remains. Launch is blocked only on owner confirmation of the canonical service-list discrepancy, owner credentials/content and explicit deployment approval.
**Last updated:** 2026-12-25

## Verification snapshot (2026-12-25, final)

Verified from the current implementation, rendered browser review and final passing runs.

### Completed and verified

- Stage 0 — environment inspection, isolation, taste-skill v2.6.0 installed and read (`design-taste-frontend`, `taste-copywriting`).
- Stage 1 — architecture, schema, API, security, testing, design, animation and deployment documentation, `.env.example`, Git init.
- `packages/shared` — types, Zod validation, constants, animation specs, canonical service JSON (10 services), 21 unit tests.
- `apps/worker` — router, security headers/CORS, Firebase RS256 verification + test JWKS, single-owner guard, public routes, `/me`, enquiry pipeline, admin CRUD/audit/settings/media/enquiries routes, D1 migrations `0001_initial.sql` and `0002_seed_services.sql`, labelled internal-demo seed; 54 integration tests (including the long/wildcard search regression).
- `apps/web` — complete public site (home, services + 10 detail pages, work + case studies, about, team, insights + articles, contact, privacy, terms, 404), eight-field enquiry form, Firebase auth screens/account/admin guard, complete admin dashboard, SEO (metadata, sitemap, robots, JSON-LD); 21 component/unit tests.
- **Stage 14 — QERIS TECHNOLOGIES — PRECISION IN MOTION:**
  - `apps/web/src/app/precision.css` imported after `qeris.css` and `globals.css` in the root layout; permanent light folio theme (`html[data-theme="light"]`, `colorScheme: "light"`, `themeColor: "#F2EEE4"`, no toggle or stored preference); bone/ivory paper palette with basalt instrument panels; brass, signal vermilion, verdigris and steel accents; legacy token aliases map all public, auth and admin surfaces onto the new system.
  - Typography: self-hosted **Instrument Serif** (Regular + Italic) display, **Manrope** body/UI, **JetBrains Mono** labels; Figtree and Anybody remain legacy base fallbacks. All five SIL OFL 1.1 licence files and combined notice are in `apps/web/public/fonts/`.
  - Five-phase **Precision Field** hero (`HeroAtelierCanvas.tsx`, `AtelierHero.tsx`, 20 s loop: Calibrate · Align · Vector · Flow · Resolve) with brass/vermilion/verdigris instrument, GLSL polar calibration field, instanced needle field, pointer parallax, storyboard rail, responsive `<picture>` posters (desktop 1320 × 1180, mobile 900 × 760) and media-scoped preload hints.
  - Ten procedural Three.js/GLSL service scenes in `apps/web/src/components/three/scenes/*.ts` composed through `scene-helpers.ts`, `scene-kit.ts` and `service-scenes.ts`: The Inference Field, The Responsive Frame, Pocket Instruments, The Component Lattice, The Sequence Engine, The Exchange, The Signal Terrain, The Interface Study, The Mark and The Relay, with matching `packages/shared/src/animations.ts` metadata, WebP posters, alt text, summaries, Pause/Play, reduced-motion/software-WebGL/no-WebGL fallbacks, lazy near-viewport loading and disposal.
  - Updated homepage/services/service-detail copy and metadata, `ServiceExplorer` world tints, inline `BrandMark` metallic gradient, brand SVGs, PNG exports, web brand copies, favicon/favicon PNGs/app icons and OG image.
  - Text-safe service dossier accent tints (`#6E522C` brass, `#1E6E60` verdigris, `#4A6470` steel, `#B23A16` vermilion) fix axe contrast on all ten service pages.
  - Visual evidence refreshed: 9 Playwright visual tests / 11 baseline PNGs, 52 `docs/visual-review/` PNG captures, 10 service posters, 2 hero posters and the OG card (13 generated assets total).
  - Local Worker (`:8787`) and Next.js dev server (`:3000`) restored and smoke-verified after the final test/build runs.
  - Continuity and project docs updated: `QERIS_MASTER_PROMPT.md`, `QERIS_PROJECT_STATE.md`, `QERIS_SESSION_HANDOFF.md`, `docs/DESIGN_AND_COPY.md`, `docs/ANIMATIONS.md`, `TESTING.md`, `DEVELOPMENT_PLAN.md`, `SESSION_HANDOFF.md`, `README.md`, `ARCHITECTURE.md`, `brand/README.md`.
- **Final test results (2026-12-25):**
  - `npm run test:all` — **exit 0**: strict TypeScript across shared/worker/web, ESLint **0 errors / 0 warnings**, **21 shared + 21 web + 54 Worker = 96 unit/integration tests**, Next.js production build with **40 generated static pages** (ten SSG service pages).
  - `npx playwright test --config playwright.config.ts` — **exit 0, 63 passed (2.6m), 0 failed / 0 skipped / 0 flaky**: 15 axe scans, 4 animation/fallback/reduced-motion/WebGL tests, 4 auth/admin gate tests, 2 enquiry E2E journeys, 15 public navigation/work-filter/empty-state journeys, 5 responsive/permanent-light/drawer/overflow tests, 8 security/SEO/CORS/search cases, 9 visual snapshot tests. Browser admin CRUD needing a live Firebase project/emulator was not run locally; Worker integration tests cover owner guards and CRUD with signed RS256 test tokens.
  - **Browser audit:** 6 widths (1920, 1440, 1024, 768, 390, 360 px) across 14 routes: zero console/page errors and zero horizontal overflow; mobile drawer inspected. Axe sweep of all 10 service pages: zero serious/critical violations. Live smoke: `/api/v1/health` 200, selected routes 200 with light theme and hero copy, browser `/api/v1/services` 200 with 10 services, zero console errors/warnings/page errors.
  - **Assets:** `npm run posters` generated all 13 assets with `errors=0` per scene; dimensions verified and images inspected. Forced-live WebGL hero verified; headless SwiftShader correctly falls back to composed posters with “Composed still”.

### External dependencies awaiting owner input

- **Canonical service list discrepancy:** brief mentions Content Creation + Video Editing; canonical catalogue has Data Analytics & BI + API & Cloud Integration. Preserve the canonical ten until the owner confirms whether to keep or change them.
- Company name/legal entity, contact details, real social links, legal review.
- Firebase project Web config + owner UID/email for provisioning.
- Cloudflare account, D1 database ID, R2 bucket, production domain and Worker origin.
- Resend API key, verified sender, admin notification address (optional).
- Turnstile keys (optional).
- Real projects, articles, team profiles, consented testimonials, payment identifiers (UPI/PhonePe/Paytm/PayPal).
- Explicit approval before any deploy, domain purchase or external infrastructure change.

## Stage tracker

| Stage | Scope | Status |
| --- | --- | --- |
| 0 | Environment inspection, isolation check, skill installation and review | Complete |
| 1 | Architecture, schema, API, security, testing, animation, design/copy and deployment docs; env template; Git init | Complete |
| 2 | Monorepo scaffold, shared package, tooling, baseline checks | Complete |
| 3 | Design system, theme, header/nav/footer, public static pages | Complete (visually superseded through Stages 13–14) |
| 4 | Ten original service animations with posters and fallbacks | Complete (rebuilt as procedural scenes in Stage 14) |
| 5 | Worker API, D1 migrations, R2 media, seed data, integration tests | Complete — 54 integration tests pass |
| 6 | Firebase auth client, sign-in, account, admin guard | Complete |
| 7 | Admin dashboard: overview, enquiries, projects, services, insights, media, team, testimonials, settings, audit | Complete |
| 8 | Enquiry form end-to-end, D1 rate limits, Resend email status handling | Complete |
| 9 | SEO, sitemap/robots/JSON-LD, policies, accessibility & responsive polish | Complete |
| 10 | Automated tests (unit, integration, E2E, security, visual, accessibility), browser review | Complete — 96 unit/integration + 63 Playwright tests pass |
| 11 | Deployment preparation docs, final secret scan, handover, quality audit | Complete — no deployment performed; owner credentials/content pending |
| 12 | Beyond the Interface cinematic redesign | Superseded (no live code remains) |
| 13 | QERIS Obsidian Prism redesign, brand system, ten Three.js service worlds, hero atelier, copy/mobile/docs polish, visual evidence | Superseded visually by Stage 14; historical records retained |
| 14 | QERIS Precision in Motion redesign: permanent-light folio, Instrument Serif, five-phase Precision Field hero, ten procedural service scenes, refreshed brand/assets/baselines/review captures, docs, full verification | Complete — verified 2026-12-25; 96 unit/integration + 63 Playwright tests pass |

## Stage 0 — completed log

- Verified empty project directory `/home/piyush-verma/Business-website`; Ubuntu 26.04.1, Node 22.22.1, npm 9.2.0, Git 2.53.0, Java 17, Chrome/Firefox present.
- Installed official `Leonxlnx/taste-skill` v2.6.0 (`design-taste-frontend`, `taste-copywriting`) at commit `bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb`; read its guidance. Installer security warnings reviewed. Skill assets stay out of Git.
- No Firebase, Cloudflare, Resend, domain, company or content credentials exist in the workspace. No external services were created or modified.

## Stage 1 — completed log

- Ran taste-skill direction tools for public site (`site`) and admin (`dashboard`); originally selected **Afterimage** (later superseded).
- Created `.gitignore`, `.env.example`, `README.md`, `ARCHITECTURE.md`, `DEVELOPMENT_PLAN.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `docs/`.

## Stage 12 — superseded log (Beyond the Interface)

- 2026-12-23 → 2026-12-24 — a cinematic "Beyond the Interface" design with `beyond.css`, different home scenes and light/dark public chambers was implemented and audited (including the mobile drawer portal fix), but the owner-selected direction moved first to Obsidian Prism and then Precision in Motion. Those components, styles and posters were replaced; no `beyond.css`, ArrivalScene, CoreScene or old scene posters remain in the build. Historical handoff text is kept only where explicitly identified as superseded.

## Stage 13 — historical log (QERIS Obsidian Prism, superseded by Stage 14)

- 2026-12-24 — rebuilt the public identity as **QERIS TECHNOLOGIES — OBSIDIAN PRISM**: permanent dark `qeris.css`, obsidian/charcoal/elevated/pearl/silver/champagne/cobalt/violet/cyan palette, Manrope + JetBrains Mono, brand SVGs/exports, inline `BrandMark`, `AtelierHero` with liquid-chrome Qeris Atelier composition, ten Three.js worlds, restyled public/auth/admin surfaces, regenerated posters/OG, tests and baselines. All API/DB/auth/admin contracts stayed intact.
- 2026-12-24 → 2026-12-25 — audit polish: revised public copy, mobile hero stacking + dedicated mobile poster/preloads, `brand/README.md`, completed font licences, refreshed visual baselines and `docs/visual-review/`, final QA (95 tests, Playwright 63 passed 2.3m, 40-check production browser audit).
- 2026-12-25 — permanent `QERIS_*` continuity files created; D1 long-search 500 fixed by replacing all 11 SQL `LIKE` clauses with `containsText()` (`instr(lower(column), lower(?)) > 0`) and adding `apps/worker/test/search.test.ts`; suites re-verified (96 tests, Playwright 63 passed 3.9m).
- The Obsidian Prism CSS remains in the tree as the retained previous layer under `precision.css`; its visual direction is historical only.

## Stage 14 — completed log (QERIS Precision in Motion, current)

- 2026-12-25 — inspected continuity docs, routes, tests, components, legacy CSS and assets; backed up 14 originals to `/tmp/opencode/precision-backup/`.
- Installed self-hosted Instrument Serif Regular + Italic and OFL licence; updated `layout.tsx` to permanent light theme, metadata and redesigned OG/Twitter card; created `precision.css` (visual authority with responsive, reduced-motion, print and legacy-token compatibility).
- Rebuilt `scene-kit.ts` for basalt/ivory/brass/vermilion/verdigris materials and procedural studio lighting; rewrote `HeroAtelierCanvas.tsx` as the five-phase Precision Field (20 s seamless loop) and `AtelierHero.tsx` with brief-approved copy, storyboard rail, responsive posters/preloads and fallback hints.
- Created ten procedural service scene modules plus shared `scene-helpers.ts` under `components/three/scenes/`; updated `service-scenes.ts` and shared `animations.ts` titles, objectives, fallback descriptions, poster alt and interaction hints.
- Updated `ServiceExplorer`, `BrandMark` metallic gradient, brand SVGs/monochrome lockup, PNG exports, web brand copies, `favicon.svg`, favicon/app icons and `apple-touch-icon.png`; updated home/services/service-detail copy and metadata; styled standalone `/services` explorer as a basalt instrument panel; fixed footer top gap and ghost hero button.
- Updated `scripts/capture-assets.mjs` and regenerated all 13 assets via `npm run posters` (errors=0 per scene); visually inspected renders. Refreshed 9 visual tests / 11 Playwright baseline PNGs and all 52 `docs/visual-review/` captures.
- Fixed axe service-page contrast with text-safe `--world-accent` tints; removed 7 unused-variable ESLint warnings; verified 6-width × 14-route responsive audit (zero console/page errors, zero overflow), all-10-service axe sweep (zero serious/critical), forced-live WebGL and fallback behaviour.
- Final verification: `npm run test:all` exit 0 (**96 tests**, 40 static pages, 0 lint warnings); Playwright **63 passed (2.6m)**, 0 skipped/flaky; restored local Worker + web dev servers and smoke-tested 7 routes + API with zero console errors/warnings/page errors.
- Rewrote continuity/design/testing/architecture/brand docs to describe Precision in Motion accurately while preserving historical records and all uncommitted work.

## Decisions recorded

1. Monorepo: npm workspaces with `apps/web`, `apps/worker`, `packages/shared`; one shared package holds types, Zod schemas, constants, animation specs and canonical service content.
2. Public pages are server-rendered with short revalidation; Worker API is the source of CMS data and canonical services are a fallback for service pages.
3. Raw SQL over D1 with a tiny explicit router in the Worker (no heavy framework, full control over CORS, errors, validation). `jose` verifies Firebase RS256 ID tokens; search uses `containsText()` (`instr(lower(column), lower(?)) > 0`), never SQL `LIKE`.
4. Single owner enforced by DB partial unique index; owner provisioned only via CLI script using Wrangler D1; no role mutation endpoint exists.
5. Email via Resend REST API only when credentials exist; delivery status recorded honestly in `enquiry_activity`; success message never overclaims.
6. Direct payments are configurable instructions only (UPI, PhonePe, Paytm, PayPal), no checkout/ledger; blank defaults hidden.
7. Local dev seed contains one explicitly labelled `internal_demo` project so work pages are exercisable without fake client claims. No other content is seeded.
8. TypeScript 5.9.x, Next 16.5.3, React 19.3.1, Tailwind 4.3.5, Three.js 0.188, Wrangler 4.177, Vitest 4.1.x, Playwright 1.66.x.
9. Company identity remains literal `[COMPANY_NAME]` in data; public UI resolves it to **QERIS Technologies** through `lib/brand.ts` and the QERIS lockup. Home H1 **“Engineering the next dimension of digital.”** is page UI copy, not a stored tagline.
10. Visual system is **QERIS Precision in Motion**: permanent light theme (`html[data-theme="light"]`, `color-scheme: light`, `themeColor: "#F2EEE4"`, no toggle/stored/system preference). `globals.css` provides base tokens/shared styles, `qeris.css` is retained previous layer, and `precision.css` imported after both is the visual authority and maps legacy tokens for auth/admin. Dark basalt surfaces are composition, not a theme.
11. Three.js/GLSL is procedural and dynamically imported (no Blender/Houdini/Resolve or heavy installs); poster-first rendering covers reduced motion, software rasterisers, no-WebGL, failed init and pre-ready states. Headless/software Chrome falls back to posters unless opt-in `window.__QERIS_FORCE_LIVE_3D__ = true`.
12. Enquiry form contract stays exactly eight fields (Full name, Email, Country, Required service, Project description, Estimated budget, Reference links, Privacy consent); labels/order/payload keys and honest status copy are asserted by tests.
13. Fonts: **Instrument Serif** (Regular + Italic) display, **Manrope** body/UI, **JetBrains Mono** labels; Figtree and Anybody remain bundled legacy fallbacks. All five are self-hosted under SIL OFL 1.1 with licence files in `apps/web/public/fonts/`.
14. Visual regression baselines live in `tests/visual.spec.ts-snapshots/` (9 tests, 11 images) and design review captures in `docs/visual-review/` (52 PNGs); both are regenerated and inspected after intentional visual changes, alongside `npm run posters` for scene/hero/OG assets.
15. Canonical service catalogue remains the existing ten pending owner confirmation: brief mentions Content Creation + Video Editing, canonical catalogue has Data Analytics & BI + API & Cloud Integration. Do not silently swap; document discrepancy.
16. Honesty: no invented clients, testimonials, metrics, team, history, projects, payment identifiers or outcomes; only the labelled `internal_demo` local seed exists. Working routes, API, auth/admin, SEO and accessibility contracts are preserved.
17. Isolation: work only inside this repository; never touch sibling projects; no destructive Git operations; preserve uncommitted work; no commit/deploy/domain purchase/secrets exposure.

## Work log

- 2026-12-22 → 2026-12-23 (earlier sessions) — monorepo, shared package, Worker API, D1/R2 migrations, service animations/posters, public site, auth, admin dashboard, SEO, tooling and test suites implemented; earlier functional defects (enquiry test expectations, open-redirect hardening, draft-preview routes, partial testimonial PATCH, malformed percent-encoding, admin dialog focus traps, header/mobile fixes) resolved.
- 2026-12-23 → 2026-12-24 — Stage 12 Beyond the Interface redesign implemented and audited; later superseded.
- 2026-12-24 — Stage 13 QERIS Obsidian Prism redesign implemented (brand, `qeris.css`, hero atelier, ten Three.js worlds, restyled pages, posters/OG, tests, baselines).
- 2026-12-24 → 2026-12-25 — Stage 13 audit polish pass (copy, mobile hero + poster/preloads, brand guidelines, font licences, comment hygiene, docs rewritten, baselines and visual review refreshed); final QA (95 tests, Playwright 63 passed).
- 2026-12-25 (later session) — created permanent QERIS continuity files; fixed D1 long-search 500 with `containsText()` + search regression test; re-ran test:all (96 tests, 40 pages) and Playwright (63 passed).
- 2026-12-25 — **Stage 14 Precision in Motion** implemented: `precision.css`, Instrument Serif, five-phase hero, ten procedural service scenes, copy/metadata/brand/asset refresh, 13 regenerated assets, 11 refreshed visual baselines, 52 refreshed review captures, a11y contrast and lint fixes, 6-width browser audit, final `test:all` exit 0 (96 tests, 40 pages, 0 lint warnings), Playwright 63 passed (2.6m), restored and smoke-tested dev servers, updated all continuity/architecture/design/testing/brand docs. Regenerated stale brand PNG exports, favicon/app icons and monochrome lockup from the updated Precision in Motion SVGs.

## Errors & resolutions

- **Stage 14 — service dossier eyebrow contrast failed axe** (`#8c6a3c` on bone measured 4.27:1). Replaced per-world accent tints with text-safe values (`#6E522C`, `#1E6E60`, `#4A6470`, `#B23A16`); all 10 service pages then passed with zero serious/critical violations.
- **Stage 14 — 7 ESLint unused-variable warnings** from new scene modules/hero. Removed unused variables/materials; final ESLint 0 errors / 0 warnings.
- **Stage 14 — headless Chrome renders WebGL via SwiftShader**, which the hardware-WebGL gate rejects, so captures show posters instead of live canvases. This is intended fallback behaviour; verified forced-live rendering with `window.__QERIS_FORCE_LIVE_3D__ = true` and kept poster fallbacks as default.
- **Stage 14 — review capture helper mutated `<html style>`**, triggering a dev-only Next.js hydration overlay in raw screenshots. Fixed helper scripts (instant behaviour, hide `nextjs-portal`); not an application error, final smoke shows zero console errors/warnings.
- **Stage 14 — stale old-palette raster/monochrome brand assets** remained after SVG refresh. Updated `qeris-logo-monochrome.svg`, regenerated `brand/exports/*.png`, `icons/favicon-16.png`, `favicon-32.png`, `icon-512.png` and `apple-touch-icon.png` from the updated SVGs, and documented defaults in `brand/README.md`.
- **Earlier — D1 threw `LIKE or GLOB pattern too complex`** for search patterns reaching 50 characters (long `/work?q=…` / API searches returned 500). Replaced all 11 SQL `LIKE` clauses with `instr(lower(column), lower(?)) > 0` via `containsText()`; removed `escapeLike`; added regression test covering long and literal `%_\` queries on public and admin search endpoints.
- **Earlier — Playwright that spawned its own `scripts/dev-e2e-worker.mjs` hung after all tests passed** because the detached `wrangler dev` child kept the runner's output pipe open. Pre-starting the isolated Worker (reused by Playwright) gives clean exits; isolated e2e Worker is stopped and normal dev servers restored afterwards.
- **Earlier — mobile hero actions cramped at 390 px, desktop poster used at all widths** — fixed with stacked full-width actions, outlined ghost button, dedicated mobile poster and media-scoped preloads.
- **Earlier — stale Afterimage/Beyond the Interface comments/docs**, incomplete font licences, internal/ops phrasing on public pages, stale visual baselines and test expectation issues — all resolved in Stages 12–13 and retained as appropriate.
- **Dev-only notes:** inline `JsonLd` can emit a dev-only Next.js script-tag notice (structured data present in SSR HTML; production console clean). Workers Vitest pool occasionally logs `workerd/api/streams/... reader canceled` without failing tests. Wrangler dev logs one standard “USE `cf`” advisory warning.

## Blockers / credentials required for external launch

Not blockers for local build/tests, but required before real production use:

- Owner confirmation on canonical service catalogue discrepancy (keep Data Analytics & BI + API & Cloud Integration or replace with Content Creation + Video Editing).
- Firebase project + Web app config and Firebase UID/email of the owner for provisioning.
- Cloudflare account, D1 database ID, R2 bucket name, Worker deployment choice and production domain.
- Resend API key, verified sender, admin notification email (if email delivery is wanted).
- Real company details, legal review, portfolio case studies, articles, team profiles, authorized testimonials, payment identifiers/QR/link, Turnstile keys (optional).
- Explicit owner approval before any deploy or external infrastructure change.

## Exact next task

No local implementation task remains; do not invent changes or repeat completed work. Wait for the owner's canonical-catalogue confirmation and for credentials/content plus explicit deployment approval, then follow `docs/DEPLOYMENT.md` (Cloudflare D1/R2 + secrets, Firebase Auth, owner provisioning, Vercel web, content launch checklist) and re-run the full suites against deployed origins. For further visual iteration, stay within Precision in Motion (`apps/web/src/app/precision.css`, `components/home`, `components/three/scenes`, `brand/README.md`): after scene changes run `npm run posters` with local site + Worker running, refresh Playwright visual baselines (`--update-snapshots`) and `docs/visual-review/`, verify at 1920/1440/1024/768/360/390 px, then re-run `npm run test:all` and Playwright. Keep the normal local dev Worker (`:8787`) and web server (`:3000`) running for local use.
