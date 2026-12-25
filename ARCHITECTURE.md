# Architecture

## 1. System overview

```
┌────────────────────────────────────────────────────────────────────┐
│  Browser                                                           │
│  Next.js App Router (Vercel)   Firebase Web SDK (optional)         │
│  public site · precision hero · 10 procedural Three.js scenes · forms │
│  account · admin dashboard (owner-only UI, server re-checked)      │
└───────────────┬───────────────────────────────┬────────────────────┘
                │ HTTPS JSON / multipart        │ Firebase ID token
                ▼                               ▼
┌────────────────────────────────────────────────────────────────────┐
│  Cloudflare Worker  /api/v1/*                                      │
│  router · CORS/origin checks · auth verifier · Zod validation      │
│  rate limits · spam checks · audit logging · safe file handling    │
└───────┬──────────────────┬───────────────────┬─────────────────────┘
        │                  │                   │
        ▼                  ▼                   ▼
   Cloudflare D1      Cloudflare R2        Resend HTTP API
   (SQLite)           (media objects)      (admin + client email)
```

- **Frontend and backend are separate deployables.** The frontend is a Next.js
  app; the API is a Cloudflare Worker. Both consume shared TypeScript contracts
  from `packages/shared`. No business rules (publish logic, role checks,
  validation, email, rate limits) live only in the UI.
- **Rendering:** public pages are React Server Components that fetch public
  data from the Worker; interactive pieces (navigation drawer, 3D worlds,
  capability explorer, enquiry form, auth, admin) are client components. Public
  fetches use short revalidation and degrade gracefully when the Worker is
  unreachable: canonical service content ships in `packages/shared`, while
  user-managed lists show an honest unavailable state instead of invented
  content.
- **Canonical content:** the ten services are seeded in D1 from
  `packages/shared/data/services.json` and managed through the admin dashboard
  afterwards. The shared copy is also the build-time fallback so
  `/services/[slug]` remains available and indexable during an API outage.
- **No invented content:** projects, articles, team members, testimonials,
  social links and payment instructions are empty by default. A local-only seed
  adds one project explicitly typed `internal_demo` and labelled as internal
  demonstration work.
- **Brand fallback:** stored company data still defaults to `[COMPANY_NAME]`
  until the owner configures the real name. Public display uses
  `apps/web/src/lib/brand.ts` (`displayBrandName`) to fall back to “QERIS
  Technologies” and never renders bracket placeholders.

## 2. Repository layout

```
.
├── apps/
│   ├── web/
│   │   ├── public/                     posters, hero stills, icons, fonts, OG image
│   │   ├── src/
│   │   │   ├── app/                    App Router routes, metadata, sitemap, robots
│   │   │   │   ├── globals.css         base tokens + shared/auth/admin styles
│   │   │   │   ├── qeris.css           retained previous Obsidian Prism layer
│   │   │   │   ├── precision.css       Precision in Motion visual authority
│   │   │   │   └── (site)/             public pages, auth pages, site layout
│   │   │   ├── components/
│   │   │   │   ├── home/               AtelierHero, BrandManifesto, sections
│   │   │   │   ├── site/               header, footer, BrandMark, ServiceExplorer,
│   │   │   │   │                       WorkCard, Breadcrumbs, JsonLd, Reveal
│   │   │   │   ├── three/              scene-kit, ServiceSceneCanvas, service-scenes,
│   │   │   │   │                       scenes/*.ts (10 scenes + scene-helpers), HeroAtelierCanvas
│   │   │   │   ├── animations/         ServiceAnimation stage (poster + live mount)
│   │   │   │   ├── forms/              EnquiryForm (exactly 8 fields)
│   │   │   │   ├── auth/               AuthProvider
│   │   │   │   └── admin/              admin shell, editors, media, settings
│   │   │   ├── lib/                    API clients, SEO, brand, webgl, auth helpers
│   │   │   └── ...
│   │   ├── tests/                      Vitest component tests
│   │   └── next.config.ts, eslint.config.mjs, tsconfig.json
│   └── worker/
│       ├── migrations/                 0001_initial.sql, 0002_seed_services.sql
│       ├── seed/                       dev-only local seed
│       ├── src/
│       │   ├── index.ts                fetch handler, CORS, request id, error envelope
│       │   ├── router.ts               typed method/path router
│       │   ├── env.ts                  binding types
│       │   ├── auth/                   Firebase JWT verifier, owner guard, user sync
│       │   ├── routes/                 public.ts, me.ts, admin/*.ts
│       │   ├── services/               repositories, slug/url helpers, email,
│       │   │                           rate limit, image sniffing, audit, settings
│       │   └── http/                   json responses, errors, query parsing
│       ├── test/                       Vitest + Workers pool integration tests
│       └── wrangler.jsonc, vitest.config.ts, tsconfig.json
├── packages/
│   └── shared/
│       ├── data/services.json          canonical service copy
│       ├── src/types.ts                domain + API DTOs
│       ├── src/validation.ts           Zod schemas used by web and worker
│       ├── src/animations.ts           ANIMATION_KEYS + sculptural scene metadata
│       ├── src/constants.ts            statuses, budgets, limits, setting keys
│       └── src/index.ts
├── brand/                              logo SVGs, PNG exports, README guidelines
├── scripts/                            capture-assets (posters/OG), admin provisioning,
│                                       seed SQL generation, dev worker, lint helper
├── tests/                              Playwright E2E, a11y, visual, security journeys
├── docs/                               design/copy, animations, deployment, visual review
└── root docs + tooling configs
```

**Why one shared package instead of three (`types`, `validation`, `shared`)?**
Types and Zod schemas are two sides of one contract; co-locating them in
`packages/shared` with clear subpath exports avoids circular workspace
dependencies and drift while keeping the frontend/worker boundary sharp. The
package stays framework-agnostic.

## 3. Page map

### Public

| Route | Rendering | Purpose / key sections |
| --- | --- | --- |
| `/` | Server, revalidated | **QERIS Precision in Motion** homepage: `AtelierHero` (five-phase Precision Field Three.js hero + responsive desktop/mobile posters + brand reveal), `BrandManifesto`, `CapabilitiesSection` (`ServiceExplorer` with single live stage and ten service rows), `WorkShowcase` (published projects; labelled internal demo; honest empty state), `ProcessSequence` (4 stages), `ExpertiseSection`, `CompanyChamber`, conditional insights preview, `ConnectionFinale` |
| `/services` | Server, revalidated | Page header, `ServiceExplorer` capability atlas (10 worlds), three practice principles, enquiry CTA |
| `/services/[slug]` | Server, revalidated | Candidate world index (01–10), bespoke `ServiceAnimation` stage in the dossier hero, section nav, problems, what changes, approach, delivery stages, tools & FAQs, related projects, CTA prefilled with the service ID. `generateStaticParams` for the ten canonical slugs; unknown/inactive slugs 404 |
| `/work` | Server, revalidated | Filters by category, project type and search via GET query; archive counts; honest empty state; internal demo labelled |
| `/work/[slug]` | Server, revalidated | Case study: type label, demo disclosure when internal, overview, problem, solution, features, approach, challenges, gallery, technologies, outcomes only when present, links, CTA |
| `/about` | Server | Focus, working method, “This website, in practice”, next-step CTA |
| `/team` | Server, revalidated | Published profiles only; honest empty state |
| `/insights` | Server, revalidated | Search/category filters, honest empty state until real articles exist |
| `/insights/[slug]` | Server, revalidated | Cover, category, date, author, summary, safe Markdown body, SEO, related, CTA |
| `/contact` | Server shell + client form | Exactly 8-field enquiry form, what happens next, privacy note, direct contact/payment instructions only when configured |
| `/privacy`, `/terms` | Static | Policy text covering enquiries, accounts, storage, processors and direct payment instructions |
| `/sign-in` | Client (noindex) | Firebase email/password sign-in, create account, password reset; graceful unconfigured state |
| `/account` | Client (noindex) | Signed-in profile (display name, bio, country), role-neutral account info, sign out; admin link only for owner |
| `/sitemap.xml`, `/robots.txt` | Route handlers | Sitemap includes published projects/articles only; admin/account/sign-in disallowed |
| `not-found` | Static | Branded 404 with useful links |

### Admin (owner-only; client guard + server enforcement)

| Route | Purpose |
| --- | --- |
| `/admin` | Overview: total/published/draft projects, new/pending enquiries, published articles, recent activity, recent enquiries — all real data |
| `/admin/enquiries`, `/admin/enquiries/[id]` | Search/filter/archive; detail, owner-controlled status (`new`, `in_review`, `contacted`, `in_progress`, `completed`, `rejected`), private notes, activity history |
| `/admin/projects`, `/admin/projects/new`, `/admin/projects/[id]`, `/admin/projects/[id]/preview` | CRUD, categories, services relation, cover/gallery media, links, SEO, status workflow, draft preview |
| `/admin/services`, `/admin/services/new`, `/admin/services/[id]` | Service CRUD, reorder, media, publish/archive |
| `/admin/insights`, `/admin/insights/new`, `/admin/insights/[id]`, `/admin/insights/[id]/preview` | Article CRUD, categories, cover, safe Markdown preview, SEO, publish workflow |
| `/admin/media` | R2 upload, preview, search, category filter, metadata edit, usage info, safe delete |
| `/admin/team`, `/admin/team/new`, `/admin/team/[id]` | Team CRUD and portrait media |
| `/admin/testimonials`, `/admin/testimonials/new`, `/admin/testimonials/[id]` | Testimonial CRUD with required recorded consent before publishing |
| `/admin/settings` | Branding, contact, socials, default SEO, direct payment instructions, notification email |
| `/admin/audit` | Audit log with filters and expandable metadata (no tokens, passwords or message bodies) |

## 4. Component map

### Site shell & brand (`components/site`)

- `BrandMark`, `BrandDefs`, `BrandLockup` — original QERIS monogram
  (architectural Q ring, tapered crossing tail, brass inlay) with a mid-tone
  metallic gradient (`#DCC191 → #B08A52 → #8C6A3C → #4F8E82 → #7E939D →
  #DCC191`) and two-line ink wordmark; gradients defined once in the root
  layout. Brand guidance lives in `brand/README.md`.
- `SiteHeader` — brand lockup, desktop nav (Capabilities, Work, About, Insights,
  Contact), Sign in/account slot, sticky scroll state. Mobile menu opens an
  accessible portaled dialog/drawer (`createPortal(..., document.body)`) with
  focus trap, Escape close, focus return, body scroll lock and full nav
  including Team and Start a Project. **No theme toggle.**
- `AccountMenu` — avatar/initials trigger; menu with email, Account, Admin
  (only when `/me` says `role === "owner"`), Sign out. Escape/outside-click/focus
  return.
- `SiteFooter` — configured contact/socials/legal links, brand, current year.
- `ServiceExplorer` — sticky sculptural stage (`ServiceSceneCanvas` + poster)
  and capability index; hover/focus/keyboard selection, scene tint variables,
  lazy load near viewport, fallback notes, live play state.
- `WorkCard`, `Breadcrumbs`, `NotFoundContent`, `JsonLd`, `Reveal`.
- `lib/brand.ts` — public brand-name resolution; `lib/webgl.ts` — hardware WebGL
  probe and software-renderer rejection.

### Homepage (`components/home`, `components/three`)

- `AtelierHero` — Precision in Motion hero copy (eyebrow `QERIS TECHNOLOGIES`,
  H1 “Engineering the next dimension of digital.”, supporting line, Start a
  Project / Explore Our Work actions), responsive `<picture>` poster
  (`atelier-poster.webp` desktop / `atelier-mobile-poster.webp` ≤ 640 px) with
  media-scoped preload hints, dynamic `HeroAtelierCanvas`, five-phase
  storyboard rail (`precision-phases-wrap`), live/paused states, fallback
  labels (`Composed still` / `Move to shift the field`).
- `sections.tsx` — `BrandManifesto`, `CapabilitiesSection`, `WorkShowcase`,
  `ProcessSequence`, `ExpertiseSection`, `CompanyChamber`, `ConnectionFinale`.
- `three/scene-kit.ts` — shared renderer bootstrap: DPR/segment quality
  detection, procedural PMREM studio environment (warm bone softbox, vermilion
  side strip, verdigris/cool fill, steel rim, low brass bounce), studio lights,
  material helpers (bone enamel, basalt/graphite, brass, vermilion, verdigris,
  steel, glass), WebGL loop controller with pointer tracking,
  visibility/intersection pause, resize and disposal.
- `three/HeroAtelierCanvas.tsx` — **The Precision Field**: basalt stage with
  anodised bezel, bone dial, rotating brass rings/ticks, crosshair arms,
  compass needle, illuminated core, verdigris orbit ring, GLSL polar
  calibration field, instanced needle field and vermilion beacon prisms; 20 s
  seamless five-phase loop (Calibrate · Align · Vector · Flow · Resolve).
- `three/service-scenes.ts` + `three/scenes/*.ts` + `scene-helpers.ts` — ten
  procedural Three.js/GLSL precision-instrument scenes keyed by `AnimationKey`
  (see `docs/ANIMATIONS.md`).
- `three/ServiceSceneCanvas.tsx` — dynamic client canvas wrapper, context-loss
  handling, ready state.

### Animations (`components/animations`)

- `ServiceAnimation` — poster-first stage for service pages: lazy WebGL mount
  near viewport, hardware-WebGL/reduced-motion checks, Pause/Play control,
  status note (`aria-live`), alt text + plain summary from `ANIMATION_SPECS`.

### Forms, auth, admin

- `EnquiryForm` — exactly eight fields (full name, email, country, required
  service, project description, estimated budget, reference links, privacy
  consent), client validation mirroring shared Zod schemas, honeypot/timing,
  optional Turnstile, error summary/field association, honest success/email
  status and reference.
- `AuthProvider`, sign-in/account views, admin guard.
- `components/admin/*` — `AdminFrame`, editors (`ProjectEditor`,
  `ServiceEditor`, `ArticleEditor`, `TeamEditor`, `TestimonialEditor`),
  `MediaLibrary`/`MediaPicker`, `SettingsForm`, shared fields/UI, focus-trap
  helpers.

## 5. Shared package contracts

- `types.ts`: statuses, roles, entities, DTOs, `ApiErrorEnvelope`, paginated
  responses, `PublicSettings`, `AdminSettings`, `ProjectType`, `EnquiryStatus`,
  upload limits, animation keys.
- `validation.ts`: Zod schemas for enquiry create, profile update, every admin
  entity create/update, settings patch, note/status updates, query params,
  slug, safe URL, list limits. Types inferred with `z.infer`.
- `constants.ts`: budget bands (INR + USD), allowed media types, max upload
  5 MiB, rate limits, status labels, default settings, route lists.
- `animations.ts`: `ANIMATION_KEYS`, `ANIMATION_SPECS` (title, objective,
  duration, renderer, fallback description, poster alt, interaction hint).
- `data/services.json`: canonical ten service definitions, compiled into seed
  SQL by `scripts/generate-seed-sql.mjs`.

## 6. Worker architecture

- **Entry** (`src/index.ts`): CORS preflight, request ID wrapper, error envelope
  `{ error: { code, message, details?, requestId } }`, security headers
  (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`,
  `Cache-Control` per route).
- **Router** (`src/router.ts`): explicit method + `/api/v1/...` pattern matching
  with typed params; no filesystem or eval; unknown routes return JSON 404.
- **Auth:** Bearer Firebase ID token verified with `jose` RS256 against Google
  JWKS (or test-only local JWKS when `ENVIRONMENT === "test"`), checking `iss`,
  `aud`, `exp`, `iat`, `auth_time`, `sub`; user upsert/lookup by `firebase_uid`;
  admin routes require `role === 'owner'` from D1 on every request. The database
  enforces at most one owner with a partial unique index. Owner provisioning is
  CLI-only via `npm run admin:provision` (escaped allowlisted SQL through
  Wrangler D1, refuses a second owner).
- **Repositories/services:** parameterized D1 queries only; slug uniqueness
  returns field errors; audit writes strip sensitive values; published queries
  filter status; admin queries return all statuses.
- **Enquiry pipeline:** origin check → body cap → Zod validation →
  honeypot/timing → optional Turnstile → D1 HMAC-IP rate limits (5/15 min,
  20/24 h) → idempotent `submission_key` (duplicate window 409) → insert enquiry
  + activity → optional Resend notifications → truthful
  `email_admin`/`email_client` statuses → `201` with reference
  `ENQ-YYYYMMDD-XXXX` and per-recipient notification state.
- **Media pipeline:** multipart upload → size checks (6 MiB envelope / 5 MiB
  file) → MIME + magic-byte allowlist (JPEG/PNG/WebP/GIF/PDF) → dimension
  sniffing → random R2 key → put + row. Files stream through the Worker with
  immutable cache headers when no public R2 base is configured. Delete checks
  references from published content and live settings; returns
  `409 MEDIA_IN_USE` when referenced.

## 7. Authentication flow (optional visitor accounts + owner)

1. Web loads Firebase Web SDK only when all `NEXT_PUBLIC_FIREBASE_*` values
   exist. Otherwise `AuthProvider` reports `unconfigured`.
2. Visitor signs in or creates an email/password account on `/sign-in`; Firebase
   issues a short-lived ID token and manages refresh.
3. `AuthProvider` calls `GET /api/v1/me` with the Bearer token and refreshes
   before protected calls.
4. Worker verifies the token, upserts `users` (`role='user'` for new users) and
   `user_profiles`, returns `{ id, email, displayName, role, profile }`.
5. Nav replaces Sign in with the account menu; Admin link appears only when
   `role === 'owner'`. Every `/admin/*` API route independently enforces owner.
6. `/account` lets users edit display name, bio and country. No endpoint accepts
   `role`.
7. Admin pages call admin APIs; `401` shows the admin gate, `403` shows
   access-denied and never renders private data.

## 8. Theme and accessibility architecture

- **Single permanent light theme.** `layout.tsx` renders `<html lang="en"
  data-theme="light">`; viewport sets `colorScheme: "light"` and `themeColor:
  "#F2EEE4"`. There is no theme toggle, no dark-mode variant, no system
  preference branch and no stored theme key. Dark basalt surfaces (hero,
  explorer, process/company bands, service scenes, footer, mobile drawer) are
  fixed composition, not a theme.
- **CSS layers.** `globals.css` provides base tokens plus shared, auth and admin
  component styles. `qeris.css` is the retained previous Obsidian Prism layer.
  `precision.css` is imported after both and establishes Precision in Motion:
  its token block covers `:root`, `html[data-theme="light"]` and legacy theme
  selectors so every surface (public, auth, admin) resolves to the bone/ivory
  folio palette, with legacy token names (`--surface`, `--ink`, `--accent`,
  etc.) aliased onto the new system. Dark instrument surfaces locally remap
  text/accent tokens for legibility. Text-safe per-world accent tints
  (`#6E522C`, `#1E6E60`, `#4A6470`, `#B23A16`) pass axe on all ten service
  dossiers.
- **Accessibility:** semantic landmarks (`header`, `nav`, `main`, `footer`), skip
  link, one `h1` per page, visible `:focus-visible` rings, native controls,
  labelled form fields with `aria-describedby` errors, focused error summary,
  dialogs with focus trap/Escape/restore (mobile drawer portaled to
  `document.body` so the header's `backdrop-filter` cannot clip it), live
  status regions, `prefers-reduced-motion` honored globally and in every scene.
  Text/background pairs target WCAG AA and are scanned by axe.
- Content never depends on WebGL or JavaScript: posters, alt text and summaries
  render server-side.

## 9. SEO architecture

- Metadata helpers build unique title/description per page, service, project
  and article; canonical links only when `NEXT_PUBLIC_SITE_URL` is a real
  http(s) origin.
- Open Graph/Twitter tags with generated `/og-image.png` (1200 × 630); per-item
  SEO overrides from CMS; JSON-LD (`Organization` only with configured
  name/contact, `Service`, `FAQPage`, `Article`, `CreativeWork`,
  `BreadcrumbList`); sitemap from published content; robots disallowing
  account/admin/sign-in.
- Search Console verification and domain setup are owner-run steps in
  `docs/DEPLOYMENT.md`.

## 10. Animation architecture

See [docs/ANIMATIONS.md](./docs/ANIMATIONS.md) for the five-phase hero and all
ten service scenes. Shared rules:

- Each capability has its own procedural Three.js/GLSL precision study with a
  distinct silhouette, materials, lighting, camera and motion logic: The
  Inference Field, The Responsive Frame, Pocket Instruments, The Component
  Lattice, The Sequence Engine, The Exchange, The Signal Terrain, The Interface
  Study, The Mark and The Relay. Scene modules live in
  `components/three/scenes/*.ts` and share `scene-helpers.ts` (basalt stage,
  lights, floor) and `scene-kit.ts`.
- The hero is **The Precision Field**: a 20-second seamless five-phase loop
  (Calibrate · Align · Vector · Flow · Resolve) combining a machined instrument
  (anodised bezel, bone dial, brass rings/ticks, compass needle, illuminated
  core, verdigris orbit ring), a GLSL polar calibration field, an instanced
  needle field and vermilion beacon prisms.
- Poster-first: the server renders `/animations/<key>.webp` (1200 × 750) with
  alt text from `ANIMATION_SPECS`. Three.js is dynamically imported only near
  the viewport on hardware-accelerated WebGL, and never included in the initial
  bundle.
- `lib/webgl.ts` probes WebGL and rejects software rasterisers so CPU-bound
  devices receive the composed still. Reduced motion, no-WebGL, failed init and
  off-screen/background states are all handled; Pause/Play is keyboard
  accessible; canvases are `aria-hidden` with text alternatives in captions.
- `scene-kit.ts` caps DPR/segments by device, uses a procedural PMREM studio
  environment (warm bone softbox, vermilion side strip, verdigris/cool fill,
  steel rim, low brass bounce; no external HDR downloads), pauses on hidden
  tabs and off-screen stages, observes resizes and disposes all resources on
  unmount.
- `scripts/capture-assets.mjs` regenerates the ten service posters, responsive
  desktop/mobile hero posters and the bone-folio OG image from the live scenes
  with the documented forced-live-3D opt-in, hiding storyboard chrome for
  clean hero stills.

## 11. Decisions and contradiction resolutions

| # | Tension | Decision |
| --- | --- | --- |
| 1 | Stored identity defaults to literal `[COMPANY_NAME]`, but public pages must never show placeholder brackets | Data/API keep `[COMPANY_NAME]` until the owner sets the real name. `displayBrandName()` renders “QERIS Technologies” and `BrandLockup` falls back to “QERIS / TECHNOLOGIES”. No client, history, statistic or credential is invented. |
| 2 | Earlier directions (“Afterimage”, “Beyond the Interface”, “Obsidian Prism”) were superseded | The live direction is **QERIS Precision in Motion**: `precision.css` is the visual authority imported after `globals.css` and the retained previous layer `qeris.css`; stale `beyond.css`, old scene components and the old Obsidian visuals are not part of the live design. The hero is The Precision Field and services use ten procedural precision studies. |
| 3 | Premium 3D ambition vs 16 GB RAM / Iris Xe / software renderers | Poster-first stages, dynamic Three.js imports, hardware WebGL gate rejecting software rasterisers, DPR/segment scaling, visibility/off-screen pausing, full disposal, responsive hero posters with media-scoped preloads. |
| 4 | One permanent theme requirement vs legacy theme-aware shared styles | `layout.tsx` fixes `data-theme="light"` with `colorScheme: "light"` and `themeColor: "#F2EEE4"`; `precision.css` maps all legacy tokens for public, auth and admin; there is no toggle or stored preference. Dark basalt surfaces are fixed composition. Tests assert no theme switch and permanent-light rendering under a dark system preference. |
| 5 | Skill guidance assumes rich photos/proof; brief forbids invented content | Real content is absent by default: honest empty states for work/articles/team/testimonials; imagery is original sculptural 3D, posters and brand artwork. No stock people or fake logos. |
| 6 | Planned separate `types`/`validation`/`shared` packages | Consolidated into `packages/shared` to avoid workspace overhead and contract drift. |
| 7 | Offline/local owner journeys vs no backdoors | Production accepts only RS256 Firebase tokens verified against Google JWKS. Tests sign real RS256 tokens with a test-only keypair exposed only when `ENVIRONMENT=test`. No production bypass exists. |
| 8 | Public registration vs no admin self-elevation | Anyone may create a normal visitor account when Firebase auth is enabled; new accounts are always `role='user'`. Only the provisioning CLI can set the single owner. |
| 9 | Email confirmation vs unavailable provider | Enquiry success means “stored in D1”. Confirmation is mentioned only when `notifications.client === "sent"`; API returns per-recipient status; admin history records failures. Tests assert the unconfigured success copy. |
| 10 | Direct payments without checkout | No cart/gateway. Admin-configurable instructions (UPI, PhonePe, Paytm, PayPal) appear only when enabled with real values. Clicking a payment link is never treated as payment proof. |
| 11 | Budget field currency | One required select with paired INR/USD indicative bands, clearly labelled indicative; no currency switcher or FX logic. |
| 12 | Project detail pages vs no real projects | Dev seed includes one project typed `internal_demo`, clearly disclosed with `.demo-disclosure` (“Internal demo.”, “no client work”), with no results. |
| 13 | iOS Safari/older browser support for modern CSS | Progressive enhancement; core layout, forms and navigation remain usable without bleeding-edge features. |
| 14 | Git repository | Initialised inside this directory only. Never touch sibling projects; uncommitted work is preserved. No commit/deploy without explicit approval. |
| 15 | Brief service-list discrepancy: Content Creation + Video Editing vs canonical Data Analytics & BI + API & Cloud Integration | Preserve the canonical ten-service catalogue and all existing slugs/data until owner confirmation. Document the discrepancy in continuity docs; do not silently swap services or invent content. |
| 16 | Brand raster exports and monochrome assets could drift from refreshed SVG gradients | Regenerated PNG exports, favicon/app icons and `apple-touch-icon.png` from the updated Precision in Motion SVGs; `qeris-logo-monochrome.svg` defaults to ink via `currentColor` with `--qeris-cut`. Rules documented in `brand/README.md`. |

## 12. Risk register

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Misconfigured public env exposes wrong API or site origin | Medium | Medium | Explicit `WEB_ORIGINS` CORS allowlist, documented env matrix, production startup guards |
| Firebase project not configured, admin unusable at launch | Medium | High | Clear docs, `/me` diagnostics, `admin:provision` script, external-config checklist; no fake fallback |
| Owner lockout / wrong owner provisioned | Low | High | Confirmation in provision script; documented recovery via audited D1 update |
| Spam floods D1 or Resend quota | Medium | Medium | Honeypot + timing + D1 HMAC rate limits + optional Turnstile + idempotency keys + payload caps |
| Malicious upload | Low | High | MIME + magic-byte checks, 5 MiB cap, randomized keys, stored content type, `nosniff`; no SVG/HTML uploads |
| XSS via article Markdown or URLs | Low | High | react-markdown without raw HTML, URL allowlist client+server, React escaping, JSON-LD `<` escaping |
| Rate-limit bypass via spoofed headers | Medium | Low | Prefer `CF-Connecting-IP`; local fallback uses last `X-Forwarded-For` only in dev; hashed IP buckets |
| Google JWKS fetch outage | Low | Medium | `jose` RemoteJWKSet caching, clear 401/503 errors, no insecure fallback |
| Secret leakage into Git | Medium | High | `.gitignore`, `.env.example` only, no real keys in repo/tests, secret scan before handover |
| D1/R2 misbinding in production | Low | High | Migration/seed runbook, health endpoint, post-deploy smoke tests |
| 3D scene performance regression on integrated GPUs | Medium | Medium | Hardware WebGL gate, device quality scaling, compressed poster fallbacks (~47 KB mobile / ~106 KB desktop hero, ~15–49 KB service posters), lazy mounts, bundle separation |
| Accessibility regression in complex admin/forms | Medium | Medium | Shared primitives, axe scans, keyboard/focus tests, manual focus review |
