# QERIS TECHNOLOGIES — Permanent Master Prompt & Project Specification

**Status:** Active source of truth
**Established:** 2026-12-25 (IST)
**Companion files:** `QERIS_PROJECT_STATE.md` (current state), `QERIS_SESSION_HANDOFF.md` (session continuity). Detailed reference docs: `README.md`, `ARCHITECTURE.md`, `DEVELOPMENT_PLAN.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `docs/DESIGN_AND_COPY.md`, `docs/ANIMATIONS.md`, `docs/DEPLOYMENT.md`, `brand/README.md`.

> This file is the permanent source of truth for **brand identity, creative direction, visual quality, approved design decisions, animation specifications, technical architecture rules and non-negotiable requirements**. Only update it when a genuine, owner-approved permanent decision is made. Do not weaken or casually rewrite approved decisions. If a detail is undocumented and materially changes the creative result, record the gap and ask for direction — do not improvise.

---

## 0. Operating contract for every session

You are the **implementation engineer** for the QERIS Technologies website, not the creative director.

1. **Resume first.** Read `QERIS_MASTER_PROMPT.md`, `QERIS_PROJECT_STATE.md`, `QERIS_SESSION_HANDOFF.md`, then `SESSION_HANDOFF.md` (historical detail) and `DEVELOPMENT_PLAN.md` before doing anything else. Verify the recorded state against the actual repository and Git state; trust the code where records conflict and record the discrepancy.
2. **Continue the exact unfinished task.** Never restart completed work, repeat completed milestones or create duplicate implementations. If the previous session stopped mid-task, inspect affected files and continue safely from their actual state.
3. **Creative ownership.** Preserve approved concepts, materials, palette, camera language, layouts and brand identity. Do not independently invent or replace hero concepts, main visual metaphors, choreography, materials, lighting, palette, camera language, service visuals, major layouts or brand identity. Minor implementation decisions that do not change creative direction are allowed.
4. **Reference videos are quality-only benchmarks.** Learn fine detail, sophisticated materials, cinematic lighting, smooth movement, complex choreography, depth and professional motion-graphics quality. Never copy their solar-flare animation, chip animation, flowing structures, filament forms, exact colours, camera movements, composition or visual concepts. QERIS has its own original identity.
5. **Verify every task.** Work in small, verifiable milestones: inspect existing implementation, understand dependencies, edit, run relevant checks, inspect the actual rendered site for visual work, verify responsive behaviour, then update continuity files. A build passing does not prove a visual implementation works.
6. **Browser viewports for visual verification:** 1920px, 1440px, 1024px, 768px, 390px, 360px.
7. **Session end protocol.** Before ending any session (even mid-task): stop at a safe stable point, save meaningful changes, update `QERIS_SESSION_HANDOFF.md`, update `QERIS_PROJECT_STATE.md` if state changed, and record the exact unfinished task, exact next action, modified files, errors/blockers and real verification results. If context/time is running low, stop starting new work and write the handoff first.
8. **Safety.** Never reset Git, delete uncommitted work, overwrite environment files, expose secrets, replace real integrations with mock data, modify sibling projects, or claim untested work. Back up before risky changes. Do not deploy, purchase domains or change external infrastructure without explicit owner approval.

### Continuity file roles
- `QERIS_MASTER_PROMPT.md` — durable brand, design, animation and architecture rules (this file). Changes only when approved permanent requirements change.
- `QERIS_PROJECT_STATE.md` — accurate current overview: architecture, stack, routes, components, milestones, status, bugs, integrations, config notes (no secrets), tests, file map. Update when architecture/features/status materially change.
- `QERIS_SESSION_HANDOFF.md` — exact session state: what works, last completed task, current task, progress, files changed, decisions, blockers, next exact action, verification evidence, safety notes. Never claim something complete unless verified. Never leave it describing an outdated state.

---

## 1. Brand and business context

- **Brand:** QERIS Technologies. Public display name resolves via `apps/web/src/lib/brand.ts`; stored company data defaults to literal `[COMPANY_NAME]` until the owner configures the real legal name. Public UI must never show the bracket placeholder.
- **Naming:** Write **QERIS Technologies** in running copy (wordmark split as QERIS / TECHNOLOGIES). Do not use “Qeris”, “QERIS TECH” or “Qeris Technologies Inc.” unless a legal entity is explicitly provided. Full brand rules: `brand/README.md`.
- **Audience:** Indian and international clients.
- **Positioning:** Premium technology and digital experience company.
- **Language:** English.
- **Brand qualities to communicate:** intelligence, precision, creativity, reliability and technical capability.
- **Avoid:** generic templates, gaming aesthetics, excessive neon, meaningless 3D objects, repetitive layouts, stock photography, fabricated clients/logos/testimonials/metrics/team/history, and repeated glassmorphism card walls.

### Canonical service set currently implemented (ten)
Defined in `packages/shared/data/services.json` and seeded by `apps/worker/migrations/0002_seed_services.sql`:

| # | Slug | Service name | Animation key | Scene title |
| --- | --- | --- | --- | --- |
| 01 | `ai-machine-learning` | AI & Machine Learning | `neural-network` | The Inference Field |
| 02 | `web-development` | Website Development | `digital-structure` | The Responsive Frame |
| 03 | `mobile-app-development` | Mobile App Development | `mobile-interface` | Pocket Instruments |
| 04 | `custom-software-development` | Custom Software Development | `system-modules` | The Component Lattice |
| 05 | `workflow-automation` | Workflow Automation | `workflow-routing` | The Sequence Engine |
| 06 | `ecommerce-development` | E-commerce Development | `order-flow` | The Exchange |
| 07 | `data-analytics-bi` | Data Analytics & BI | `data-insight` | The Signal Terrain |
| 08 | `ui-ux-design` | UI/UX Design | `layout-composition` | The Interface Study |
| 09 | `branding-identity` | Branding & Identity | `identity-formation` | The Mark |
| 10 | `api-cloud-integration` | API & Cloud Integration | `api-roundtrip` | The Relay |

> **Documented gap needing owner confirmation (recorded 2026-12-25):** The original brief's list names “Software and Web Applications”, “Android and iOS Applications”, “Automation and Digital Tools”, “Branding and Logo Design”, **Content Creation** and **Video Editing**. The repository's canonical ten-service set instead includes **Data Analytics & BI** and **API & Cloud Integration** and uses the naming above. Do not silently swap services or copy; confirm with the owner if this materially affects scope or content.

---

## 2. Approved creative direction — QERIS TECHNOLOGIES: PRECISION IN MOTION

**Premise:** precision instruments staged like an editorial engineering folio. The site alternates warm bone-paper drafting pages with dark basalt instrument stages: ivory ground, fine hairline rules, registration marks and ticking numerals, tall Instrument Serif display typography, anodised graphite panels, brass fittings and vermilion/verdigris signal accents.

**Implementation:** `apps/web/src/app/precision.css` is imported after `qeris.css` and `globals.css` in the root layout and is the single live visual authority for all public pages plus auth and admin surfaces. `globals.css` remains the base token sheet and shared-component layer; `qeris.css` is the retained previous (Obsidian Prism) layer. `precision.css` defines the Precision in Motion tokens, component overrides and responsive rules, and maps legacy token names (`--obsidian`, `--charcoal`, `--surface`, `--accent`, etc.) onto the folio palette so every shared surface inherits it coherently.

**Earlier directions:** “Afterimage” (Stage 1), “Beyond the Interface” (Stage 12) and “Obsidian Prism” (Stage 13) are superseded and historical only.

### 2.1 One permanent theme
- The site is **intentionally light-only**. `layout.tsx` renders `<html lang="en" data-theme="light">`; viewport sets `colorScheme: "light"`, `themeColor: "#F2EEE4"`.
- **No theme toggle, no dark-mode variant, no stored theme preference, no system-preference branch.** Dynamic dark surfaces (below) are composition, not a theme.
- Tests assert permanent light rendering, the single theme, and absence of theme switching.

### 2.2 Palette (approx. 60% bone/ivory, 25% basalt/graphite, 10% ink/steel, 5% accents)
| Token | Hex | Role |
| --- | --- | --- |
| Bone | `#F2EEE4` | Primary editorial ground |
| Ivory | `#F8F5EE` | Raised paper surfaces |
| Bone deep | `#E9E3D6` | Sunken panels and rules |
| Basalt | `#0B0E0D` | Instrument stages: hero, explorer, process, company, finale/footer, service stages, mobile drawer |
| Basalt raised | `#111514` | Raised panels within dark stages |
| Ink | `#141714` | Primary text on bone |
| Ink 2 / muted | `#3F423C` / `#5E5C53` | Secondary and tertiary text on bone |
| Brass | `#B08A52` | Rules, indices, metallic brand gradient, stage accents |
| Brass bright | `#DCC191` | Highlights and accents on dark basalt |
| Signal vermilion | `#E4501F` | Primary action and calibrated signal accent; text-safe `#B23A16` on bone, `#F2885C` on dark stages |
| Verdigris | `#1E6E60` / `#82BFB0` | Calibration, data/API/automation accents, focus, success |
| Steel | `#7E939D` | Secondary technical accent |

Accents carry meaning (vermilion = primary action/signal; brass = structure/brand; verdigris = live/calibration/data). Per-service dossier accents use text-safe `--world-accent` tints (`#6E522C` brass, `#1E6E60` verdigris, `#4A6470` steel, `#B23A16` vermilion) so the dossier eyebrow passes WCAG AA on bone. All text/background pairs target WCAG AA (4.5:1 body, 3:1 large). No unlisted colours, neon glows, drop shadows or outer strokes on the mark.

### 2.3 Typography
- **Instrument Serif** — self-hosted display serif (Regular + Italic) for editorial headlines and italic emphasis; tall, refined contrast.
- **Manrope** — self-hosted variable (200–800) for body, UI and controls; calm reading weight around 430–500, clear hierarchy in buttons/metadata.
- **JetBrains Mono** — self-hosted variable (400–600) for uppercase instrument labels, indices, metadata, storyboard phases and registration text with generous tracking (`0.13em–0.2em`).
- **Figtree** and **Anybody** remain bundled only as legacy base fallbacks; do not use them for new brand/public composition.
- All five families are SIL OFL 1.1 with licence texts in `apps/web/public/fonts/licenses/` (including `instrument-serif-OFL.txt`) and a combined notice in `apps/web/public/fonts/OFL.txt`.

### 2.4 Surfaces and motifs
- Bone/ivory editorial folio pages with hairline rules, registration ticks, numbered indices, brass data linework and deliberate negative space.
- Dark basalt instrument panels for the hero stage, capability explorer (including standalone `/services`), capabilities/process bands, company panel, finale/footer, all ten service animation stages and the mobile drawer.
- Numbering expresses real structure (service world index 01–10, delivery stages, process steps).
- No repeated cube/sphere hero, no glassmorphism card wall, no template sections, no random decorative motion, no generic gradient backgrounds.
- Dashboard/admin: task-first tables and editors; filters beside the data they affect; counts reconcile with visible rows; labels, values and units together at reading size; no decorative cards or invented statistics.

### 2.5 Brand identity
- Architectural **Q monogram**: continuous metallic band/ring, angled aperture cut, tapered tail crossing the ring; two-line **QERIS / TECHNOLOGIES** wordmark.
- `BrandMark` paints the monogram with a mid-tone metallic gradient (`#DCC191 → #B08A52 → #8C6A3C → #4F8E82 → #7E939D → #DCC191`) so it stays legible on both bone and basalt; brand SVG assets (`brand/qeris-logo-primary.svg`, `brand/qeris-logo-monochrome.svg`, `brand/qeris-monogram.svg`, `brand/qeris-monogram-mono.svg`, matching `apps/web/public/brand/*`), regenerated PNG exports/app icons and `favicon.svg` use the Precision in Motion palette. The mono monogram cut defaults to `#0B0E0D`; the mono lockup defaults to ink via `currentColor` with `--qeris-cut` bone `#F2EEE4`.
- Variants: primary, monochrome, standalone monogram, monochrome monogram (`brand/`), with corresponding web assets in `apps/web/public/`. Full construction, clear space (25% of monogram height), minimum sizes (16 px favicon / 24 px interface / 32 px print monogram; 120 px lockup minimum), palette and do/don't rules are in `brand/README.md`.
- Do not rotate, reflect, outline, colour-shift, stretch, re-track or animate the logo beyond the subtle 4° hover on the navigation mark.

### 2.6 Homepage composition (in order)
1. **The Precision Field hero** (`AtelierHero`) — eyebrow **“QERIS TECHNOLOGIES”**; H1 **“Engineering the next dimension of digital.”** (with italic serif emphasis on “next dimension”); supporting copy **“We design and build intelligent digital experiences, products and technology that move businesses forward.”**; primary **“Start a Project”**, secondary **“Explore Our Work”** (ghost outline); disciplines list (Intelligent systems, Software engineering, Experience design, Digital products); framed dark-stage five-phase Three.js instrument scene with responsive desktop/mobile `<picture>` posters, media-scoped preload hints, storyboard rail (Calibrate · Align · Vector · Flow · Resolve), brand-reveal caption and `Composed still` / `Move to shift the field` hint.
2. **Manifesto** (`BrandManifesto`) — “Independent minds, engineered for what comes next.”; three pillars: Intelligence, Engineering, Form.
3. **Capabilities** (`CapabilitiesSection` + `ServiceExplorer`) — “Ten disciplines. One connected practice.”; ten disciplines with sticky live instrument stage and capability index; hover/focus/keyboard selection; each row opens its service dossier.
4. **Work** (`WorkShowcase`) — “Work, examined in the open.”; published projects; the local `internal_demo` project is clearly labelled; honest empty state when archive empty.
5. **Process** (`ProcessSequence`) — “The method behind the matter.”; four stages: Discover & define, Architect & shape, Engineer & verify, Launch & hand over.
6. **Expertise** (`ExpertiseSection`) — “Chosen for fitness, not fashion.”; working stack grouped as Experience, Intelligence, Platform, Delivery.
7. **Company** (`CompanyChamber`) — “Built on method, not mythology.”; studio statement, facts and links.
8. **Insights** — “Notes on intelligent systems.”; rendered only when published articles exist.
9. **Connection Finale** (`ConnectionFinale`) — “Let’s build what comes next.” primary enquiry action and capabilities link.

### 2.7 Copy register and content integrity
- Confident, plain, specific premium B2 English: name the subject, state one concrete fact, give the next action. Headline metaphors stay short. Avoid internal/defensive language on public pages (no “site database”, “admin dashboard” in marketing copy, “invented filler” disclaimers). Honest disclosures stay where they belong (internal demo labels, case-study disclosures, truthful email status, real data flows in policies).
- Section headline pattern: two lines with an italic serif `em` phrase, e.g. “Ten disciplines. / One connected practice.”, “Work, examined / in the open.”, “The method behind / the matter.”, “Chosen for fitness, / not fashion.”, “Built on method, / not mythology.”, “Let’s build what / comes next.”; the `/services` index uses “Ten ways of thinking. / One standard of craft.”
- Buttons name action + object in 2–4 words: “Start a Project”, “Explore Our Work”, “Enquire about this service”, “Send enquiry”, “Apply filters”, “Save changes”, “Publish project”.
- Honest states preserved: work (“No published projects yet” / “No projects match these filters”), internal demo labelled “Internal demo”, team (“No team profiles published yet”), insights (“No published articles yet”), unconfigured sign-in notice, truthful email confirmation status, “Enquiry details are visible only to the site owner.”
- Runtime metadata fallbacks: home title “QERIS Technologies — Precision in motion.” and description “QERIS Technologies is an independent digital technology company. We design and build intelligent digital experiences, products and technology that move businesses forward.”; OG/Twitter card uses `/og-image.png` (1200 × 630) with alt “QERIS Technologies — Engineering the next dimension of digital”.
- **Content integrity rules:** no fake clients, logos, testimonials, metrics, team, histories or addresses; no payment identifiers in code (UPI/PhonePe/Paytm/PayPal come only from admin settings and blank values stay hidden; no checkout implied); every service world has a distinct instrument composition, materials, lighting/camera, motion, alt text, plain summary and static poster; copy changes preserve truthfulness, the 8-field enquiry contract and test-asserted public strings.
- Canonical page copy and notes live in `docs/DESIGN_AND_COPY.md`; apply edits consistently there and across pages/tests.

---

## 3. Approved animation specification

Full details are in `docs/ANIMATIONS.md`; shared metadata in `packages/shared/src/animations.ts` (`ANIMATION_SPECS`). Service pages bind `animationKey` from `packages/shared/data/services.json`.

### 3.1 Homepage hero — The Precision Field
- **Renderer:** Three.js (`components/three/HeroAtelierCanvas.tsx`), dynamically mounted by `components/home/AtelierHero.tsx`.
- **Composition:** a five-phase precision instrument on a basalt stage — anodised outer bezel, bone-enamel dial, brass rotating rings and tick scales, crosshair arms, brass/vermilion compass needle, an illuminated core and a tilted verdigris free-orbit ring, over a GLSL polar calibration field (rings, radial spokes, sweeping scan, travelling pulse, dot grid) and an instanced needle field with vermilion beacon prisms.
- **Motion:** 20 s seamless loop across five 4-second phases: **Calibrate** (wide halo of resting rings), **Align** (sixteen radial spokes toward the aperture), **Vector** (directed needle stream pitched along the flow), **Flow** (weaving ribbon around the instrument), **Resolve** (dual gyroscope halos orbiting the dial). Pointer movement shifts the field and camera parallax; off-screen and background tabs pause the loop.
- **Posters:** `/hero/atelier-poster.webp` (1320 × 1180) desktop and `/hero/atelier-mobile-poster.webp` (900 × 760) for `max-width: 640px` via `<picture>` with media-scoped `<link rel="preload">` hints. The still is fallback for reduced motion, software WebGL, no-WebGL and pre-ready state; caption hint reads “Composed still” (still) or “Move to shift the field” (live).

### 3.2 Ten service worlds
| Key | Title | Objective / composition summary | Duration |
| --- | --- | --- | --- |
| `neural-network` | The Inference Field | Scattered bone-node evaluation rings and brass gateways gather signal threads into one vermilion-lit inference core. | 12 s |
| `digital-structure` | The Responsive Frame | Bone-enamel interface panels, graphite rails and glass viewports slide from an exploded stack into a measured responsive grid around a vermilion alignment cursor. | 14 s |
| `mobile-interface` | Pocket Instruments | Two slender device slabs hover in tandem while modular interface tiles and vermilion signal beacons migrate along brass arcs between them. | 12 s |
| `system-modules` | The Component Lattice | Machined graphite and bone-enamel software modules assemble into one architectural stack, snapping onto brass couplings over a verdigris-lit seam grid. | 14 s |
| `workflow-routing` | The Sequence Engine | Luminous carriers travel branching brass conduits and a stepped timeline, each junction routing the next move in a measured sequence. | 12 s |
| `order-flow` | The Exchange | Product plinths, price tags and order capsules circulate along a brass storefront rail while a checkout gate pulses as each capsule clears it. | 14 s |
| `data-insight` | The Signal Terrain | Shader-displaced ridges of brass, bone and verdigris rise and fall while a scanning sheet and vermilion edge trace measured values across the field. | 12 s |
| `layout-composition` | The Interface Study | A column grid, typographic blocks and Bézier pen guides align across a floating glass board while a brass examination lens tests proportion. | 12 s |
| `identity-formation` | The Mark | A glazed ceramic seal and brass stamp rings press around an illuminated monogram core while editorial campaign frames orbit like a stamp wheel. | 12 s |
| `api-roundtrip` | The Relay | Stacked graphite service monoliths and twin node pylons exchange luminous packets along a closed relay spine and over-and-under return arcs. | 14 s |

### 3.3 Shared rendering rules (non-negotiable)
- **Module structure:** each scene lives in `components/three/scenes/<key>.ts` and is composed via `scene-helpers.ts` (`setupStage()` establishes basalt ground/fog, studio lighting, optional floor disc and pointer framing) plus `scene-kit.ts`. `service-scenes.ts` maps the ten keys to their builders. `scene-kit.ts` also provides enamel/anodised/brass/glass/iridescent/glow material helpers, geometry builders, the procedural PMREM studio environment and the lifecycle renderer.
- **Poster first:** every service page and explorer renders `/animations/<key>.webp` (1200 × 750) with alt text from `ANIMATION_SPECS[key].posterAlt` and visible plain-language `fallbackDescription` in the caption.
- **All worlds use Three.js** through `ServiceSceneCanvas.tsx` → `scene-kit.ts` → `service-scenes.ts` → `scenes/*.ts`. Three.js is loaded only via `next/dynamic` (no SSR, no initial bundle cost) and only once the stage approaches the viewport (`IntersectionObserver`, 260–320 px root margin). Explorer keeps a single sticky stage and remounts when active capability changes.
- **Hardware WebGL gate:** `lib/webgl.ts` probes WebGL and rejects software rasterisers (SwiftShader, llvmpipe, softpipe, software renderers), no-WebGL browsers, reduced-motion preference/failed init, showing the composed poster instead. Headless captures/tests opt in with `window.__QERIS_FORCE_LIVE_3D__ = true`.
- **Quality scaling:** `scene-kit.ts` `detectQuality()` sets mobile/constrained devices to DPR ≤ 1.25, no MSAA, 55% geometry segments; capable desktops DPR ≤ 1.6, MSAA, full segments (CPU cores ≥ 8). ACES filmic tone mapping, procedural PMREM studio environment (warm bone softbox, vermilion side strip, verdigris/cool fill, steel back rim, brass floor bounce), shadows off for predictable frame times.
- **Lifecycle:** scenes render only while visible and playing; hero pauses off-screen/in background tabs; explorer pauses off-screen; observers/frames cleaned up on unmount; geometries/materials/textures disposed; pointer feeds controlled parallax/lighting where specified.
- **Controls and fallbacks:** service stages expose keyboard-accessible Pause/Play toggle and `aria-live="polite"` status note with exact messages: “Reduced motion is on — showing the still frame.”, “Interactive scene unavailable — showing the still frame.”, “Animation paused.” or the scene interaction hint while live. Canvases are `aria-hidden="true"`; poster alt + summary carry meaning. Loops are 12–14 s and seamless; hero loop is 20 s.
- **Poster generation:** `scripts/capture-assets.mjs` (`npm run posters`) requires local site + Worker running and regenerates ten service posters (1200 × 750), desktop/mobile hero stills and `og-image.png` (1200 × 630, redesigned bone-folio OG card with Instrument Serif headline and hero still). Hero captures hide page chrome/storyboard layers (`.precision-phases-wrap`) and capture the live canvas. After intentional scene changes, regenerate posters and refresh visual baselines plus `docs/visual-review/`.

---

## 4. Approved technical architecture and rules

### 4.1 Stack and repository
- npm workspaces: `apps/web` (Next.js 16.5.3 App Router, React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5), `apps/worker` (Cloudflare Worker REST API, Wrangler 4.177, D1, R2, `jose`), `packages/shared` (types, Zod validation, constants, animation specs, canonical services JSON).
- Tooling: Vitest 4.1.x, `@cloudflare/vitest-plugin` (Workers test pool), Playwright 1.66.x with system Chrome, `@axe-core/playwright`, ESLint 9, Three.js 0.188; self-hosted Instrument Serif, Manrope and JetBrains Mono typography.
- Core docs: `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `docs/DEPLOYMENT.md`.

### 4.2 Runtime architecture
- Public pages are React Server Components fetching the Worker's public API with short revalidation; graceful degradation: canonical services ship in `packages/shared`, user-managed lists show honest unavailable/empty states. Interactive pieces are client components.
- Worker API base `/api/v1`, JSON envelopes `{ data, meta? }` and `{ error: { code, message, details?, requestId } }`; explicit typed router; CORS allowlist via `WEB_ORIGINS`; security headers; request IDs; D1 parameterized queries; R2 media streaming.
- Raw SQL over D1 with migrations `0001_initial.sql`, `0002_seed_services.sql`; dev-only `seed/dev_seed.sql` adds only one explicitly labelled `internal_demo` project — never production seed content.
- **Auth:** optional Firebase Web SDK (only when `NEXT_PUBLIC_FIREBASE_*` configured) for visitor accounts; Worker verifies Firebase RS256 ID tokens via `jose` against Google JWKS (test-only local JWKS when `ENVIRONMENT === "test"`; production ignores `FIREBASE_JWKS_JSON`). Admin routes re-verify token + D1 owner role (`role === 'owner' && status === 'active'`) on every request. Single owner enforced by partial unique index; owner provisioned only via `npm run admin:provision` CLI. No role mutation endpoint, no production auth bypass, no seeded admin credentials.
- **Enquiry contract (non-negotiable, exactly eight fields):** Full name, Email, Country, Required service, Project description, Estimated budget, Reference links, Privacy consent — labels, order, payload keys and honest status copy asserted by tests. Pipeline: origin check → body cap → Zod validation → honeypot/timing → optional Turnstile → D1 HMAC-IP rate limits (5/15 min, 20/24 h) → idempotent `submission_key` (duplicate window 409) → store enquiry + activity → optional Resend notifications → truthful `email_admin`/`email_client` statuses → `201` reference `ENQ-YYYYMMDD-XXXX`. Success copy never overclaims email delivery.
- **Email:** Resend REST only when `RESEND_API_KEY` exists; statuses `sent` only on HTTP 2xx with id; otherwise honest `failed`/`not_configured` recorded in `enquiry_activity`. No mock replacement for real integration.
- **Direct payments:** configurable static instructions only (UPI, PhonePe, Paytm, PayPal); blank defaults hidden; no checkout, gateway, payment verification or claim that clicking pays.
- **Media:** multipart upload, 5 MiB file cap (6 MiB envelope), MIME + magic-byte allowlist (JPEG/PNG/WebP/GIF/PDF, no SVG/HTML), random R2 keys, `nosniff`, safe streaming; delete returns `409 MEDIA_IN_USE` if referenced by published content/live settings (published content hard-delete returns `409 PUBLISHED_CONTENT`).
- **Security:** React escaping; safe Markdown via `react-markdown` + `remark-gfm` with raw HTML disabled and safe URL allowlist; JSON-LD `<` escaping; no `dangerouslySetInnerHTML` except the documented `JsonLd` script; safe redirect paths; admin/account/sign-in noindex.

### 4.3 Routes
Public: `/`, `/services`, `/services/[slug]`, `/work`, `/work/[slug]`, `/about`, `/team`, `/insights`, `/insights/[slug]`, `/contact`, `/privacy`, `/terms`, `/sign-in` (noindex), `/account` (noindex), `not-found`, `/sitemap.xml`, `/robots.txt`.
Admin (owner-only): `/admin`, `/admin/enquiries` (+`/[id]`), `/admin/projects` (+`/new`, `/[id]`, `/[id]/preview`), `/admin/services` (+`/new`, `/[id]`), `/admin/insights` (+`/new`, `/[id]`, `/[id]/preview`), `/admin/media`, `/admin/team` (+`/new`, `/[id]`), `/admin/testimonials` (+`/new`, `/[id]`), `/admin/settings`, `/admin/audit`.

### 4.4 Accessibility and SEO
- Landmarks, skip link, one `h1` per page, visible `:focus-visible` rings, labelled fields with `aria-describedby` errors and focused error summary, portaled mobile drawer/admin dialogs with focus trap, Escape close, focus return and body scroll lock; `prefers-reduced-motion` honored globally and in every scene; axe WCAG A/AA scans pass.
- Unique per-page metadata, canonical links only for real http(s) origin, Open Graph/Twitter with `/og-image.png` (1200 × 630), JSON-LD (Organization only when configured, Service, FAQPage, Article, CreativeWork, BreadcrumbList), sitemap includes only published content, robots disallows `/admin`, `/account`, `/sign-in`.

### 4.5 Verification requirements
- Commands: `npm run test:all` (strict typecheck + lint + 21 shared + 21 web + 54 Worker = 96 unit/integration tests + production build, 40 generated static pages) and `npx playwright test --config playwright.config.ts` (63 tests: 15 axe scans, animation/fallback/reduced-motion/WebGL, auth/admin gates, enquiry E2E, public navigation/work filters/empty states, responsive/permanent-light/drawer/overflow, security/SEO/CORS/search escaping, 9 visual snapshot tests / 11 images). Pre-start the isolated e2e Worker (`node scripts/dev-e2e-worker.mjs`) and dev web server so Playwright reuses them and exits cleanly.
- **Search queries:** Worker search uses `instr(lower(column), lower(?)) > 0` via `containsText()` (`apps/worker/src/services/utils.ts`), never SQL `LIKE`. D1 rejects LIKE/GLOB patterns longer than 50 characters, so LIKE would turn long searches into 500 errors. Keep literal `%`/`_`/`\` handling and the long-query regression test (`apps/worker/test/search.test.ts`) when touching search.
- Browser audit against the production build at 1920/1440/1024/768/390/360 widths across 14 representative routes (zero console/page errors and zero horizontal overflow), plus forced-live WebGL verification and mobile hero `currentSrc` + media-scoped preload hint checks when hero assets change.
- Visual baselines live in `tests/visual.spec.ts-snapshots/` (9 tests / 11 images) and design review captures in `docs/visual-review/` (52 PNGs) — refresh and review both after intentional visual changes.

### 4.6 External integrations and configuration (no secrets in repo)
- Public web env: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL`, `API_URL`, optional `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, optional `NEXT_PUBLIC_FIREBASE_API_KEY/AUTH_DOMAIN/PROJECT_ID/APP_ID`, optional emulator URL. `.env.example` is a template only.
- Worker vars: `ENVIRONMENT`, `FIREBASE_PROJECT_ID`, `WEB_ORIGINS`, `R2_PUBLIC_BASE_URL`, `EMAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`; Worker secrets: `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `RATE_LIMIT_SALT`. `.env.local` and `apps/worker/.dev.vars` are gitignored.
- No deployment, domain purchase or external infrastructure change has been made or may be made without explicit owner approval. Launch is blocked only on owner credentials/content and approval; runbook is `docs/DEPLOYMENT.md`.

---

## 5. Non-negotiable requirements (quick checklist)

- [ ] Permanent light Precision in Motion folio system; single coherent brand across public, auth and admin; no theme toggle or stored theme preference.
- [ ] Original brand identity and original visual concepts; reference videos used for quality only.
- [ ] Hero is The Precision Field with approved eyebrow/H1/supporting copy/actions, five-phase procedural Three.js instrument, responsive `<picture>` posters and preload hints.
- [ ] All ten service worlds remain distinct Three.js precision-instrument compositions with posters, alt text, summaries, Pause/Play, reduced-motion/software-WebGL/no-WebGL fallbacks and disposal.
- [ ] No invented clients, testimonials, metrics, team, histories, articles or payment identifiers; internal demo clearly labelled only.
- [ ] Exactly eight-field enquiry form and honest email/payment/sign-in states.
- [ ] Single-owner enforcement server-side; no public role elevation; no auth bypass; no secrets in repo.
- [ ] Existing routes, APIs, auth, forms, integrations, SEO, accessibility and admin functions preserved.
- [ ] No uncommitted work deleted, no Git reset, no sibling projects touched, no deployment without explicit approval.
- [ ] Every completion claim is backed by real executed checks; every session leaves accurate continuity files.
