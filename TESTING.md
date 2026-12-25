# Testing Strategy and Recorded Results

## Test layers

| Layer | Tool | Location | What it verifies |
| --- | --- | --- | --- |
| Shared contract unit tests | Vitest | `packages/shared/src/*.test.ts` | Zod schemas (enquiry eight fields, budgets, safe URLs, content inputs, settings allowlist), slug/pagination coercion |
| Worker integration tests | Vitest + `@cloudflare/vitest-plugin` | `apps/worker/test/*.test.ts` | Real D1 SQL, migrations, seed, auth verification with test RS256 JWKS, owner guard, enquiry pipeline, rate limits, media validation, audit, settings, CRUD route matrix, long/wildcard search regression |
| Web component/unit tests | Vitest + React Testing Library or direct DOM checks | `apps/web/tests/*.test.ts(x)` | Enquiry form fields, field errors, status messages, safe URL parsing |
| End-to-end journeys | Playwright | `tests/*.spec.ts` | Public navigation, ten service pages, enquiry submission, auth/sign-in states, admin journeys with signed test tokens where supported |
| Accessibility | `@axe-core/playwright` | `tests/a11y.spec.ts` | Axe checks on public pages, enquiry form, sign-in, admin gate; keyboard focus, dialog focus trap and reduced-motion checks |
| Visual snapshots | Playwright | `tests/visual.spec.ts` | Permanent-light Precision in Motion folio screenshots (desktop/mobile home, home full page, services, service detail, work, about, contact, admin gate/sign-in, mobile drawer; 9 tests / 11 baseline images) for design review |
| Security | Vitest + Playwright | `apps/worker/test/http-security.test.ts`, `tests/security.spec.ts` | Forged tokens, role escalation, CORS, honeypot/timing, upload magic bytes, XSS-safe Markdown, path traversal |

## Commands

```bash
npm run typecheck          # strict TypeScript across shared/worker/web
npm run lint               # ESLint on web + tsc for worker/shared
npm run test:unit          # Vitest unit + Worker integration
npm run build              # typecheck + Next production build
npm run test:all           # typecheck + lint + test:unit + build
npm run test:e2e           # Playwright (requires local Worker + web running)
npm run test:visual        # @visual tagged journeys (permanent-light Precision in Motion folio)
npm run test:a11y          # @a11y tagged journeys
```

## Local test environment

- No real Firebase, Cloudflare, Resend or domain credentials are used by tests.
- Worker integration tests run inside the Cloudflare Workers Vitest pool with local D1 and R2 emulation; `ENVIRONMENT="test"` and a test-only RS256 keypair generate a local JWKS served to `jose`. The verifier ignores `FIREBASE_JWKS_JSON` whenever `ENVIRONMENT="production"`.
- `RATE_LIMIT_SALT` in tests is a fixed non-production value.
- Resend is never called by tests: either no key is set (`not_configured`) or a local stub fetch is injected for `sent`/`failed` assertions.
- Playwright E2E uses an isolated local Worker (`scripts/dev-e2e-worker.mjs`, D1/R2 on port 8787) and `npm run dev:web` (Next.js dev server on port 3000); pre-starting the isolated Worker avoids a shutdown hang from the detached `wrangler dev` child. Scripts launch system Chrome with `channel: "chrome"`. Public journeys do not require authentication. Admin API security tests call the Worker directly with signed RS256 test tokens; browser admin journeys that need the Firebase Auth Emulator require a live emulator/project, while unconfigured auth/admin gate states are exercised without credentials.
- Headless Chrome renders WebGL through SwiftShader, which the app's hardware-WebGL gate rejects, so automated captures and tests receive the composed posters by default. Visual-live checks opt in with `window.__QERIS_FORCE_LIVE_3D__ = true`; reduced-motion and software-renderer fallbacks are verified separately.

## Coverage matrix

| Requirement | Test type | Key assertions |
| --- | --- | --- |
| Exact eight enquiry fields | Schema + E2E | Full Name, Email, Country, Required Service, Project Description, Estimated Budget, Reference Links, Privacy Consent; server rejects missing/extra/invalid values |
| Spam/rate limiting | Integration | Honeypot, <2.5 s fill, Turnstile fail, 5/15 min and 20/24 h buckets, idempotent `submissionKey`, 409 duplicate window |
| Truthful email status | Integration | `not_configured` without key; `sent` only when provider returns 2xx with `id`; `failed` recorded as error class; activity rows match API |
| Single owner | Integration + security | Partial unique index, `admin:provision` refuses second owner, no public role mutation, non-owner gets 403 on every admin route |
| Firebase token validation | Security | Expired token, wrong `aud`/`iss`, `alg:none`, HS256, disabled user, missing token |
| Safe media | Integration | >5 MiB rejection, renamed HTML/SVG rejected by magic bytes, random R2 key, `nosniff`, `409 MEDIA_IN_USE` for published references |
| Published content safety | Integration | Hard delete of published project/service/article/team/testimonial returns `409 PUBLISHED_CONTENT`; drafts/archived deletable |
| Testimonial consent | Integration | Publishing without `consentConfirmed` fails validation |
| Direct payments | Integration + E2E | Blank defaults hidden; only enabled methods with values shown; no checkout endpoints |
| Search robustness | Integration | Queries up to 80 chars and literal `%`, `_`, `\` return 200 (no D1 LIKE pattern error) on public projects/articles and all seven admin search endpoints |
| SEO | E2E | Unique metadata, JSON-LD, sitemap contains published items only, robots blocks `/admin`, `/account`, `/sign-in` |
| Accessibility | Axe + keyboard | No critical/serious axe violations, skip link, labelled fields, focus return, reduced motion |

## Recorded results

Results are appended here as stages are implemented and verified. No results are claimed before execution.

- Stage 0–1 (2026-12-22): documentation, schema and env template only; no application tests yet.
- Stage 2–11 (2026-12-23, verified locally with no external credentials):
  - `npm run test:all`: exit 0 — strict TypeScript (shared/worker/web), ESLint (web), shared/web/Worker tests and Next.js production build all passed.
  - `npm run test:e2e`: exit 0 — Playwright journeys passed for public navigation, ten service pages and animations, enquiry E2E, auth/admin gates, responsive behaviour, accessibility via axe, security/SEO.
  - Visual baselines were generated in `tests/visual.spec.ts-snapshots/` and reviewed for the then-current design.
- Stage 12–13 (2026-12-24 → 2026-12-25, QERIS Obsidian Prism redesign and polish pass; superseded by Stage 14, verified locally with no external credentials):
  - `npm run test:all`: exit 0 — strict TypeScript across `packages/shared`, `apps/worker` and `apps/web`; ESLint; **21 shared + 21 web + 53 Worker = 95 unit/integration tests passed**; Next.js production build completed with **40 generated static pages** (including the ten SSG service pages).
  - `npx playwright test --config playwright.config.ts`: exit 0 — **63 passed (2.3m)**. Includes 15 axe WCAG A/AA scans, 4 animation/fallback/reduced-motion/WebGL tests, 4 auth/admin tests, 2 enquiry E2E journeys (exactly 8 fields, validation, persistence, privacy), 15 public page/navigation/work-filter/empty-state journeys, 5 responsive/theme/drawer/overflow tests, 8 security/SEO/header/CORS/search-escape tests and 9 visual snapshot tests (11 desktop/mobile images).
  - Visual baselines in `tests/visual.spec.ts-snapshots/` were refreshed and reviewed for that historical permanent-dark Obsidian Prism design; the mobile home screenshot was updated for the stacked full-width hero actions.
  - Browser audit of 24 routes (home, services overview, all 10 service pages, work archive + case study, about, team, insights, contact, privacy, terms, 404, sign-in, account, admin) on desktop and mobile: zero unexpected console errors or warnings, zero page errors, zero failed resources, zero horizontal overflow; only intentional 404 status for the not-found route. Forced-live WebGL canvases rendered on `/`, `/services` and all 10 service pages; software-renderer captures correctly show posters and fallback notes.
  - Mobile hero verification: both `<link rel="preload" as="image">` hints are present in SSR HTML with `media` scopes; at 390 px `currentSrc` resolves to `/hero/atelier-mobile-poster.webp` (900 × 760) and at desktop to `/hero/atelier-poster.webp` (1320 × 1180); zero console warnings.
  - Font licensing verified: OFL 1.1 texts for Manrope, JetBrains Mono, Anybody and Figtree are present in `apps/web/public/fonts/licenses/` with a combined notice in `apps/web/public/fonts/OFL.txt`.
  - `docs/visual-review/` screenshots regenerated from the current production build for desktop, mobile, tablet, services, all ten service stages, secondary pages and interaction states.
  - **2026-12-25 follow-up session (search robustness + QERIS continuity files):**
    - Confirmed edge bug: D1 throws `LIKE or GLOB pattern too complex` for search patterns reaching 50 characters (public `/api/v1/projects?q=` returned 500). Replaced all 11 `LIKE ... ESCAPE` search clauses across public and admin routes with `instr(lower(column), lower(?)) > 0` via `containsText()` in `apps/worker/src/services/utils.ts`; `escapeLike` removed. Added `apps/worker/test/search.test.ts` covering 80-character and literal `%_\` queries on two public and seven admin endpoints.
    - `npm run test:all`: **exit 0** — strict TypeScript, ESLint, **21 shared + 21 web + 54 Worker = 96 unit/integration tests passed**, production build with **40 generated static pages**.
    - `npx playwright test --config playwright.config.ts` (fresh isolated Worker + dev web): **exit 0, 63 passed (3.9m)**; no D1 errors or unhandled errors in the log. Direct probe: `/api/v1/projects?q=<80 chars>` returned 200.
    - Created `QERIS_MASTER_PROMPT.md`, `QERIS_PROJECT_STATE.md`, `QERIS_SESSION_HANDOFF.md`; added pointer note to `SESSION_HANDOFF.md`.
    - Playwright note: when the runner spawns `scripts/dev-e2e-worker.mjs` itself, the detached `wrangler dev` child can keep the runner waiting on shutdown after all tests pass; pre-starting the isolated Worker (so Playwright reuses it) avoids the hang.
- Stage 14 (2026-12-25, **QERIS Precision in Motion** permanent-light folio redesign, verified locally with no external credentials):
  - **Design/animation work:** permanent light theme (`html[data-theme="light"]`, `colorScheme: "light"`, `themeColor: "#F2EEE4"`, no toggle or stored preference); `precision.css` loaded after `qeris.css`/`globals.css` as visual authority with legacy token aliases; Instrument Serif + Manrope + JetBrains Mono typography; five-phase **Precision Field** hero; ten procedural Three.js/GLSL service scene modules; updated copy, metadata, brand SVGs, regenerated PNG exports/favicon/app icons and OG image.
  - **Final `npm run test:all` — exit 0** (after all source changes): strict TypeScript across shared/worker/web, ESLint **0 errors / 0 warnings**, **21 shared + 21 web + 54 Worker = 96 unit/integration tests passed**, Next.js production build with **40 generated static pages** (ten SSG service pages included).
  - **Final Playwright run (`npx playwright test --config playwright.config.ts`) — exit 0: 63 passed (2.6m), 0 failed / 0 skipped / 0 flaky.** Covers 15 axe scans, 4 animation/fallback/reduced-motion/WebGL tests, 4 auth/admin gate tests (unconfigured local Firebase), 2 enquiry E2E journeys, 15 public navigation/work-filter/empty-state journeys, 5 responsive/permanent-light/drawer/overflow tests, 8 security/SEO/CORS/search cases and 9 visual snapshot tests. Browser admin CRUD requiring a live Firebase project/emulator was not run locally; Worker integration tests cover owner guards and CRUD with signed RS256 test tokens.
  - **Visual evidence refreshed:** 9 visual tests / 11 baseline images in `tests/visual.spec.ts-snapshots/` regenerated with `--update-snapshots` and visually reviewed; 52 `docs/visual-review/` PNG captures regenerated from the new design; 10 service posters (1200 × 750), 2 hero posters (1320 × 1180 / 900 × 760) and the OG image (1200 × 630) regenerated with `npm run posters` (`errors=0` per scene) and inspected. `scripts/capture-assets.mjs` hides storyboard chrome during hero capture and uses a bone-folio Instrument Serif OG card.
  - **Responsive/browser audit:** 6 widths (1920, 1440, 1024, 768, 390, 360 px) across 14 routes (`/`, `/services`, two service dossiers, `/work`, `/about`, `/team`, `/insights`, `/contact`, `/privacy`, `/sign-in`, `/admin`, `/account`, `/does-not-exist`): zero console/page errors, zero horizontal overflow; mobile drawer and key screenshots inspected.
  - **Accessibility:** axe sweep of all 10 canonical service pages found one contrast failure (`#8c6a3c` at 4.27:1). Replaced with text-safe `--world-accent` tints (`#6E522C` brass, `#1E6E60` verdigris, `#4A6470` steel, `#B23A16` vermilion); all 10 service pages then reported zero serious/critical violations.
  - **Live smoke:** restored normal Worker (`:8787`) + web (`:3000`) servers; `/api/v1/health` 200; `/`, `/services`, `/services/ai-machine-learning`, `/work`, `/contact`, `/about`, `/admin` all 200 with `data-theme="light"`, hero copy and storyboard present, browser `/api/v1/services` 200 with 10 services, and zero console errors/warnings/page errors. Forced-live WebGL rendered the new hero; default headless SwiftShader showed posters with “Composed still”.
  - **Note:** review capture scripts must use instant scrolling and hide `nextjs-portal` so Next.js dev overlays do not appear as capture artifacts; this was a helper-script artifact, not an application error.
- Known non-failures: full live-Firebase browser CRUD needs a live Firebase project or Auth Emulator (API contracts are covered by signed RS256 test-token integration tests). The inline `JsonLd` dev script can emit a dev-only Next.js notice; structured data is present in SSR HTML and production console is clean. The Workers Vitest pool occasionally logs `workerd/api/streams/... reader canceled` during the media streaming test without failing any test.
