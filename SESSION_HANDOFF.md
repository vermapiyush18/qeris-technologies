# Session Handoff — Business Website (QERIS Technologies)

> **Superseded (2026-12-25) — Stage 14 Precision in Motion:** This file is retained as the historical handoff from the Stage 13 **Obsidian Prism** session. Stage 14 replaced that visual direction with **QERIS TECHNOLOGIES — PRECISION IN MOTION** (permanent-light bone/ivory editorial folio with basalt instrument stages, Instrument Serif + Manrope + JetBrains Mono, five-phase Precision Field hero and ten procedural service scenes); all Stage 13 palette, typography, hero and scene descriptions below are historical only.
>
> **Active continuity system:** read **`QERIS_MASTER_PROMPT.md`** (permanent rules), **`QERIS_PROJECT_STATE.md`** (current verified state) and **`QERIS_SESSION_HANDOFF.md`** (Stage 14 summary, verification evidence and next actions) first. Stage 14 also preserved all working routes/APIs, refreshed 13 posters/OG assets, 11 visual baselines and 52 review captures, fixed service-page axe contrast, and confirmed 96 tests + 63 Playwright tests passing.

**Date:** 2026-12-25
**Working directory:** `/home/piyush-verma/Business-website` (verified)
**Isolation:** Only files inside this repository were read or modified. No `~/veyra-studio` or external project was touched; no deployment, domain purchase or production infrastructure change was made.

## 1. Current project status

The full platform (Stages 0–11) is implemented and locally verified: public site, ten bespoke Three.js service worlds, home hero atelier, exactly-eight-field enquiry form, optional Firebase auth screens/account, single-owner admin dashboard with draft previews, Cloudflare Worker API with D1/R2/Resend/Turnstile, migrations, seed data, SEO, accessibility, documentation and tests.

The live visual and verbal direction is **QERIS TECHNOLOGIES — OBSIDIAN PRISM**, a single permanent dark identity implemented in `apps/web/src/app/qeris.css` and imported after `globals.css`. It superseded both the early Afterimage editorial design and the intermediate Beyond the Interface direction; no `beyond.css` or old scene components remain in the build.

Company identity still defaults to the literal `[COMPANY_NAME]` in data/settings. Public rendering uses `apps/web/src/lib/brand.ts` to show **QERIS Technologies** (with the monogram and two-line QERIS / TECHNOLOGIES lockup), so bracket placeholders never appear. No clients, testimonials, metrics, team members, articles, histories or payment identifiers are invented. One local `internal_demo` project is seeded and clearly labelled as internal demonstration work.

## 2. Current development stage

**Stage 13 — QERIS Obsidian Prism redesign + audit polish pass: complete and locally verified.** All functional stages remain complete. No local implementation task is waiting; launch is blocked only on owner credentials/content and explicit deployment approval.

## 3. Last completed task

Audit-driven polish pass on the QERIS Obsidian Prism site (2026-12-24 → 2026-12-25):

- Refined public copy across the contact, about, work, team, insights, privacy and terms pages plus the homepage sections, removing internal/ops phrasing while preserving every test-asserted string and all honest disclosures.
- Fixed the mobile hero: stacked full-width actions and a visible ghost-button outline at ≤ 640 px; the hero poster is now a `<picture>` with a dedicated mobile poster (`atelier-mobile-poster.webp`, 900 × 760) and two media-scoped `<link rel="preload">` hints.
- Added `brand/README.md` with logo variants, construction/proportions, clear space, minimum sizes, palette, typography and naming rules.
- Completed font licensing: full SIL OFL 1.1 texts for Manrope, JetBrains Mono, Anybody and Figtree in `apps/web/public/fonts/licenses/` plus a combined notice in `apps/web/public/fonts/OFL.txt`.
- Removed stale design comments from `globals.css`, corrected the footer brand label to use the configured/fallback brand, and rewrote all project docs to match Obsidian Prism.
- Refreshed Playwright visual baselines (11 images across 9 visual tests) and all `docs/visual-review/` captures from the current production build; re-ran the complete local verification.

## 4. State found at session start

- The QERIS redesign was present in the working tree and had passed an initial baseline run, but its docs, handoff and plan still described the superseded Beyond the Interface / Afterimage directions.
- `brand/` had SVGs and PNG exports but no usage guidelines; font licence coverage was incomplete.
- `globals.css` still contained stale "Afterimage" / "Beyond the Interface" comments.
- On mobile the hero actions were cramped and the desktop poster was used at all widths.
- Several secondary pages and homepage sections still contained internal-operational phrasing (dashboard, database, filler disclaimers) in public copy, and the footer hard-coded the brand label instead of using the resolved brand.
- Some public-page copy and the mobile hero CSS were edited during the polish pass; the final `npm run test:all` and Playwright run were executed after those edits.

## 5. Implementation map (current, live)

**Design system / shell**
- `apps/web/src/app/qeris.css` — QERIS Obsidian Prism: palette tokens (`#090A10` obsidian, `#11131C` charcoal, `#191B27` elevated, `#F3F0E9` pearl, `#BFC5D2` silver, `#D6B77C` champagne, `#496BFF` cobalt, `#9B65F5` violet, `#66D8E8` cyan), typography, components and responsive rules. It also maps legacy token names so auth and admin surfaces share the same permanent dark palette.
- `apps/web/src/app/globals.css` — base token sheet and shared/auth/admin styles; comments now describe its legacy base/fallback role.
- `apps/web/src/app/layout.tsx` — imports `globals.css` then `qeris.css`; fixed `<html lang="en" data-theme="dark">`, no theme toggle and no stored theme preference.
- `apps/web/src/components/site/{BrandMark,SiteHeader,SiteFooter,NotFoundContent,ServiceExplorer,WorkCard,...}.tsx` — monogram/lockup, portaled mobile drawer with focus trap, capability explorer, footer with resolved brand.
- `apps/web/src/lib/{brand,webgl}.ts` — brand fallback resolution and hardware-WebGL capability probe.

**Brand assets**
- `brand/qeris-logo-primary.svg`, `brand/qeris-logo-monochrome.svg`, `brand/qeris-monogram.svg`, `brand/qeris-monogram-mono.svg`, `brand/exports/*.png`, `brand/README.md`.
- Web copies in `apps/web/public/` (`favicon.svg`, `icons/favicon-16.png`, `icons/favicon-32.png`, `apple-touch-icon.png`, `icons/icon-512.png`, `og-image.png`).

**Homepage (`/`)**
- `components/home/AtelierHero.tsx` — H1 "We engineer what comes next.", sculpted hero stage, responsive `<picture>` poster + media-scoped preload links, video-style fallback controls, brand reveal.
- `components/home/sections.tsx` — `BrandManifesto`, `CapabilitiesSection` + `ServiceExplorer`, `WorkShowcase`, `ProcessSequence`, `ExpertiseSection`, `CompanyChamber`, conditional insights and `ConnectionFinale`.
- `components/three/HeroAtelierCanvas.tsx` — liquid-chrome ribbon loop, iridescent monolith and glass chamber; dynamic import, pointer parallax, visibility pause, cleanup.

**Ten service worlds**
- `components/three/{service-scenes,scene-kit,ServiceSceneCanvas}.tsx` + `components/animations/ServiceAnimation.tsx`; shared metadata in `packages/shared/src/animations.ts`; posters in `apps/web/public/animations/*.webp`. Each service has its own composition, materials, lighting, camera, motion and interaction; details are in `docs/ANIMATIONS.md`.
- `scripts/capture-assets.mjs` (`npm run posters`) regenerates the ten service posters, desktop and mobile hero posters and the OG image from live scenes.

**Public and admin surfaces**
- `app/(site)/{page,services,work,about,team,insights,contact,privacy,terms,sign-in,account,not-found}.tsx` and `work/[slug]`, `services/[slug]`, `insights/[slug]` routes; all use the Obsidian Prism shell.
- Enquiry form keeps exactly eight fields: Full name, Email, Country, Required service, Project description, Estimated budget, Reference links, Privacy consent.
- Admin pages under `/admin/*` retain the shared dark tokens, functional editors, D1/R2 API contracts, owner guard and audit log.

## 6. Changes completed in the polish pass (2026-12-24 → 2026-12-25)

- **Public copy:** `contact/page.tsx` (metadata, lede, "What happens next", payment-instruction copy/QR alt, footnote, client-facing privacy note), `about/page.tsx` (metadata, lede, facts, principles, "This website, in practice", CTA), `work/page.tsx` (metadata, lede, facts, empty state), `team/page.tsx` (metadata, lede, facts, empty state), `insights/page.tsx` (metadata, lede, facts, empty state), `privacy/page.tsx` and `terms/page.tsx` (removed internal/ops phrasing and the pre-launch legal-review note; substance preserved), `sections.tsx` (`CapabilitiesSection`, `WorkShowcase`, `CompanyChamber`), `SiteFooter.tsx` (resolved brand in the eyebrow).
- **Mobile hero:** `qeris.css` `@media (max-width: 640px)` rules stack `.atelier-actions` vertically with full-width buttons and an outlined `.btn-ghost`; `AtelierHero.tsx` wraps the poster in `<picture>` with `atelier-mobile-poster.webp` at `max-width: 640px` and adds two media-scoped preload links. Posters were generated by `scripts/capture-assets.mjs` (desktop 1320 × 1180, mobile 900 × 760, 20 KB vs 43 KB).
- **Brand guidelines:** `brand/README.md` documenting variants, 64 × 64 monogram construction, 498 × 120 lockup ratio, clear space (25% of monogram height), minimum sizes (16 px favicon / 24 px interface / 32 px print monogram; 120 px lockup), palette and monogram paint, Manrope + JetBrains Mono usage, naming and do/don't rules.
- **Font licensing:** `apps/web/public/fonts/licenses/{manrope,jetbrains-mono,anybody,figtree}-OFL.txt` and a combined `apps/web/public/fonts/OFL.txt`.
- **Code/comment hygiene:** replaced stale "Beyond the Interface"/"Afterimage" comments in `globals.css` with accurate legacy-base descriptions; confirmed no live source references to `beyond.css`, `ArrivalScene`, `CoreScene` or old posters remain.
- **Documentation:** rewrote `README.md`, `ARCHITECTURE.md`, `docs/DESIGN_AND_COPY.md`, `docs/ANIMATIONS.md`, `DEVELOPMENT_PLAN.md` and this handoff; updated `TESTING.md` (permanent dark visual snapshots, current results) and `SECURITY.md` (no stored theme preference; no `dangerouslySetInnerHTML`); verified `docs/DEPLOYMENT.md` had no stale theme/design claims.
- **Visual evidence:** regenerated the 9 visual snapshot tests (11 images) in `tests/visual.spec.ts-snapshots/` and refreshed `docs/visual-review/` captures (desktop, mobile, tablet, services, all ten service stages, secondary pages, interaction states).

All uncommitted work from earlier sessions was preserved; nothing was committed, reset or deleted.

## 7. Tests performed and actual results (2026-12-25)

- `npm run test:all` — **exit 0**: strict TypeScript (shared/worker/web), ESLint, **21 shared + 21 web + 53 Worker = 95 unit/integration tests passed**, Next.js production build compiled successfully with **40 generated static pages** (including ten SSG service pages).
- `npx playwright test --config playwright.config.ts` — **exit 0: 63 passed (2.3m)**: 15 axe scans, 4 animation/fallback/reduced-motion/WebGL tests, 4 auth/admin tests, 2 enquiry E2E journeys, 15 public page/navigation/work-filter/empty-state tests, 5 responsive-permanent-dark-theme/drawer/overflow tests, 8 security/SEO/header/CORS/search-escape tests, 9 visual snapshot tests (11 images).
- Browser audit against the production build (`next start`): 24 routes on desktop plus reduced-motion (3), mobile (10) and tablet (3) checks — **40 checks total**; the only reported errors were the intentional 404 status/console entry on `/does-not-exist` (desktop and mobile). Zero unexpected console errors/warnings, zero page errors, zero failed resources, zero horizontal overflow.
- Forced-live WebGL check: live canvases rendered on `/`, `/services` and every service page; software WebGL and reduced-motion contexts showed composed posters and the required fallback notes. Mobile `currentSrc` and both media-scoped preload hints verified in SSR HTML and browser; zero console warnings.
- Visual review: inspected refreshed screenshots for home (desktop full + mobile full/hero/drawer), all ten service stages, services overview, work archive/case study, about, team, insights, contact, privacy/terms, sign-in/account/admin gate and 404. All current captures are in `docs/visual-review/`.

## 8. Known errors or unresolved issues

- No failing tests, typecheck/ESLint errors, broken internal links, unexpected console errors or axe violations.
- Dev-only React notice about the inline JSON-LD `<script>` in `JsonLd` remains benign (Next.js 16 documented pattern); structured data is present in SSR HTML and checked by tests. It does not appear in production console output.
- Unconfigured external integrations behave honestly: sign-in shows the "not configured" notice; email delivery reports `not_configured`; public lists show empty/unavailable states rather than invented data.
- Real Firebase browser auth, Resend delivery, Turnstile and production R2 cannot be exercised locally without credentials; local equivalents are covered by signed RS256 test tokens and stubs.
- No automated PII retention job exists yet (documented in `docs/DEPLOYMENT.md` §7).
- Browser admin journeys that need Firebase Auth Emulator are skipped with an explicit reason; admin API/guard is covered by Worker integration tests.
- Root helper scripts `.audit-tmp.mjs` and `.capture-tmp.mjs` from the earlier undocumented session remain untracked and preserved.
- The repository has only the initial commit `b01e598`; all application work is uncommitted. Commit intentionally before handover if desired.
- QA servers may still be running: Cloudflare workerd on `:8787` (PID 87613) and production `next start` on `:3000` (PID 215211, `/tmp/opencode/web.pid`). Stop with the PIDs if needed. Playwright reuses an existing server when `CI` is unset.

## 9. Pending credentials or owner decisions

See `DEVELOPMENT_PLAN.md` and `docs/DEPLOYMENT.md`:

- Owner-confirmed company name/legal entity, contact details, real social links, legal policy review.
- Firebase Web app config and owner UID/email for `npm run admin:provision`.
- Cloudflare account, D1 database ID, R2 bucket name, production domain and Worker origin.
- Resend API key, verified sender, admin notification email (optional); Turnstile keys (optional).
- Real projects, articles, team profiles, consented testimonials, verified UPI/PhonePe/Paytm/PayPal instructions.
- Explicit approval before any deploy, domain purchase or external infrastructure change.

## 10. Exact next action for the next session

No local coding task remains. When the owner supplies credentials/content and explicit approval, execute `docs/DEPLOYMENT.md` in order: create/configure Cloudflare D1 + R2 and secrets, apply migrations, provision the single owner, configure Firebase Auth + web env vars, deploy Worker and Vercel frontend, enter real content in the admin dashboard, then re-run `npm run test:all` and the Playwright suite against the deployed origins. Do not deploy or touch external infrastructure without explicit owner approval. For future design iteration, continue in the Obsidian Prism system (`qeris.css` + `components/home` + `components/three`), regenerate posters with `npm run posters` if scenes change, and update visual baselines + `docs/visual-review/` after intentional changes.
