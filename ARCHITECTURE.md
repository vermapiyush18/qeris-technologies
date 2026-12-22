# Architecture

## 1. System overview

```
┌────────────────────────────────────────────────────────────────────┐
│  Browser                                                           │
│  Next.js App Router (Vercel)   Firebase Web SDK (optional)         │
│  public pages · 10 service animations · enquiry form · account     │
│  admin dashboard (owner-only UI; every call re-checked server-side)│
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

- **Frontend and backend are separate deployables.** The frontend is a Next.js app; the API is a Cloudflare Worker. Both consume shared TypeScript contracts from `packages/shared`. No business rules (publish logic, role checks, validation, email, rate limits) live only in the UI.
- **Rendering:** public pages are React Server Components that fetch public data from the Worker; interactive pieces (nav, theme, animations, enquiry form, auth, admin) are client components. Public fetches use short revalidation and degrade gracefully when the Worker is unreachable: canonical service content ships in `packages/shared`, while user-managed lists show an honest unavailable state instead of invented content.
- **Canonical content:** the ten services are seeded in D1 from `packages/shared/data/services.json` and managed through the admin dashboard afterwards. The shared copy is also the build-time fallback so `/services/[slug]` remains available and indexable if the API has a transient outage.
- **No invented content:** projects, articles, team members, testimonials, social links and payment instructions are empty by default. A local-only seed adds one project explicitly typed `internal_demo` and labelled as internal demonstration work.

## 2. Repository layout

```
.
├── apps/
│   ├── web/
│   │   ├── public/                     generated animation posters, icons
│   │   ├── src/
│   │   │   ├── app/                    App Router routes, metadata, sitemap, robots
│   │   │   ├── components/
│   │   │   │   ├── site/               header, footer, theme, nav, shared blocks
│   │   │   │   ├── animations/         registry, stage shell, 10 scenes, posters, hook
│   │   │   │   ├── work/               work card, case study, filters, gallery
│   │   │   │   ├── insights/           article list, markdown renderer
│   │   │   │   ├── forms/              enquiry form, fields, Turnstile
│   │   │   │   ├── auth/               auth provider, account menu, guards
│   │   │   │   └── admin/              admin shell, editors, media, settings, etc.
│   │   │   ├── lib/                    API clients, SEO helpers, formatting, auth
│   │   │   └── styles/                 globals.css theme tokens
│   │   ├── tests/                      Vitest component tests
│   │   └── next.config.ts, eslint.config.mjs, tsconfig.json
│   └── worker/
│       ├── migrations/                 0001_initial.sql, 0002_seed_services.sql
│       ├── seed/                       dev-only local seed
│       ├── src/
│       │   ├── index.ts                fetch handler, CORS, request id, error envelope
│       │   ├── router.ts               tiny typed method/path router
│       │   ├── env.ts                  binding types
│       │   ├── auth/                   Firebase JWT verifier, owner guard, user sync
│       │   ├── routes/                 public.ts, me.ts, admin/*.ts
│       │   ├── services/               repositories, slug/url helpers, email, rate limit,
│       │   │                           image sniffing, audit, settings
│       │   └── http/                   json responses, errors, query parsing
│       ├── test/                       Vitest + Workers pool integration tests
│       └── wrangler.jsonc, vitest.config.ts, tsconfig.json
├── packages/
│   └── shared/
│       ├── data/services.json          canonical service copy
│       ├── src/types.ts                domain + API DTOs
│       ├── src/validation.ts           Zod schemas used by web and worker
│       ├── src/constants.ts            statuses, budgets, limits, setting keys
│       └── src/index.ts
├── scripts/                            admin provisioning, seed SQL generation, posters
├── tests/                              Playwright E2E, a11y, visual, security journeys
├── docs/                               design/copy notes, animation specs, deployment
└── root docs + tooling configs
```

**Why one shared package instead of three (`types`, `validation`, `shared`)?** Types and Zod schemas are two sides of one contract; co-locating them in `packages/shared` with clear subpath exports avoids circular workspace dependencies and duplicated drift while keeping the frontend/worker boundary sharp. The package stays framework-agnostic.

## 3. Page map

### Public

| Route | Rendering | Purpose / key sections |
| --- | --- | --- |
| `/` | Server, revalidated | Hero (Afterimage split), company intro, services index preview, capabilities, selected work, process, why work with us, testimonials (only when published), insights preview (empty state when none), enquiry CTA, footer |
| `/services` | Server, revalidated | Intro, ten-service editorial index with posters, links |
| `/services/[slug]` | Server, revalidated | Service hero, animation stage (the page's held visual), intro, problems, solutions, capabilities, technologies, approach, genuine related projects, FAQs, CTA. `generateStaticParams` for the ten canonical slugs, unknown/inactive slugs 404 |
| `/work` | Server, revalidated | Filters by category and project type via GET query (search too), honest empty state, internal-demo disclosure |
| `/work/[slug]` | Server, revalidated | Case study: type label, overview, problem, solution, features, approach, challenges, gallery, technologies, verified outcomes (only if present), links, CTA |
| `/about` | Server, revalidated | Intro, mission, vision, values, capabilities, process, team overview (real profiles only) |
| `/team` | Server, revalidated | Published real people only; premium 2.5D portrait treatment; honest empty state |
| `/insights` | Server, revalidated | Search/category filters, curated empty state until real articles are published |
| `/insights/[slug]` | Server, revalidated | Article: cover, category, date, author, summary, safe Markdown body, SEO, related, CTA |
| `/contact` | Server shell + client form | Exact 8-field enquiry form, what happens next, direct payment instructions only for configured methods |
| `/privacy`, `/terms` | Static | Real policy text covering enquiries, accounts, storage, processors and direct payments |
| `/sign-in` | Client (noindex) | Firebase email/password sign-in, create account, password reset; graceful unconfigured state |
| `/account` | Client (noindex) | Signed-in profile (display name, bio, country), role-neutral account info, sign out; admin link only for owner |
| `/sitemap.xml`, `/robots.txt` | Route handlers | Sitemap includes published projects/articles only; admin/account/sign-in disallowed |
| `not-found` | Static | Branded 404 with useful links |

### Admin (owner-only; client-guarded UI + server-enforced API)

| Route | Purpose |
| --- | --- |
| `/admin` | Overview: total/published/draft projects, new/pending enquiries, published articles, recent activity, recent enquiries — all real data |
| `/admin/enquiries` | Search, filter by status, archived toggle |
| `/admin/enquiries/[id]` | Enquiry detail, status workflow (`new → in_review → contacted → in_progress → completed | rejected`), archive, private notes, activity/communication history |
| `/admin/projects`, `/admin/projects/new`, `/admin/projects/[id]` | CRUD, categories, services relation, cover/gallery media, demo/repo/live URLs, SEO, status workflow |
| `/admin/projects/[id]/preview` | Draft preview rendered with the public case-study component |
| `/admin/services`, `/admin/services/new`, `/admin/services/[id]` | Service CRUD, reorder up/down, media, publish/archive |
| `/admin/insights`, `/admin/insights/new`, `/admin/insights/[id]`, `/admin/insights/[id]/preview` | Article CRUD, categories, cover, safe Markdown preview, SEO, publish workflow |
| `/admin/media` | R2 upload, preview, search, category filter, metadata edit, usage info, safe delete |
| `/admin/team`, `/admin/team/new`, `/admin/team/[id]` | Team CRUD and portrait media |
| `/admin/testimonials`, `/admin/testimonials/new`, `/admin/testimonials/[id]` | Testimonial CRUD with required recorded consent before publishing |
| `/admin/settings` | Branding, contact, socials, default SEO, direct payment instructions, private notification email |
| `/admin/audit` | Audit log with filters and expandable metadata (no tokens, passwords or message bodies) |

Admin editors use explicit tabs/sections on one page, a persistent save action, visible status badge and a separate Preview / Publish / Unpublish / Archive action group. Forms report field-level errors returned by the shared Zod schemas.

## 4. Component map

### Site shell & theming (`components/site`)

- `SiteHeader` — exact desktop nav (Home, Services, Our Work, About, Insights, Contact), compact theme toggle, auth slot. Sticky, opaque, fixed height to avoid layout shift. Mobile equivalent in an accessible dialog/drawer.
- `AccountMenu` — avatar/initials trigger; menu with email, Account, Admin (only when `/me` says `role === "owner"`), Sign out. Escape/outside-click/focus return.
- `ThemeToggle` + inline pre-hydration script — default follows `prefers-color-scheme`, persisted `light`/`dark` override in `localStorage`, `data-theme` set before paint, `color-scheme` updated. Only one compact icon button.
- `SiteFooter` — configured contact/socials/legal links, current year, company name.
- `Section`, `SectionHead`, `ButtonLink`, `Breadcrumbs`, `EmptyState`, `UnavailableState`, `JsonLd`, `Prose`, `Reveal` (quiet IntersectionObserver opacity/translate, disabled for reduced motion; content visible without JS).

### Animations (`components/animations`)

- `ServiceAnimation` — selects a scene by `animationKey`, renders static poster first, lazily loads the interactive scene only when eligible (desktop/pointer, motion allowed) and in/near view, exposes Play/Pause and text alternative.
- `useCanvasScene` — DPR cap (2), ResizeObserver, IntersectionObserver pausing, `visibilitychange`, cleanup, reduced-motion listener, deterministic `render(ctx, time, size)` callbacks.
- `NeuralScene` — the only `three` consumer, loaded via `next/dynamic` so WebGL code is absent from all other routes.
- Nine Canvas 2D scenes + ten static posters (`public/animations/*.webp`) generated from deterministic static frames.
- `animationSpecs` in shared metadata: title, objective, duration, fallback description, interaction hints.

### Pages blocks

- Home: `HeroAfterimage`, `CompanyIntro`, `ServicesIndex`, `CapabilitiesGrid`, `SelectedWork`, `ProcessRail`, `WhyUs`, `Testimonials`, `InsightsPreview`, `EnquiryCTA`.
- Work: `WorkFilters`, `WorkList`, `WorkCard`, `CaseStudy`.
- Insights: `ArticleFilters`, `ArticleCard`, `ArticleBody`, `RelatedArticles`.
- Team: `TeamGrid`, `TeamPortrait` (layered image/panel with subtle pointer parallax; static for reduced motion/no pointer).
- Contact: `EnquiryForm`, `Field`, `TurnstileWidget` (optional), `PaymentInstructions`.
- Auth: `AuthProvider`, `SignInForm`, `AccountView`.

### Admin (`components/admin`)

`AdminShell` (sidebar/topbar/responsive), `AdminGuard`, `DataTable`, `StatusBadge`, `MediaPickerDialog`, `ConfirmDialog`, `FormField` primitives, `ListEditor` (chips/rows), `ProjectForm`, `ServiceForm`, `ArticleForm`, `TeamForm`, `TestimonialForm`, `EnquiryDetail`, `MediaLibrary`, `SettingsForm`, `AuditTable`, `MarkdownPreview`.

## 5. Shared package contracts

- `types.ts`: statuses, roles, entities, DTOs, `ApiErrorEnvelope`, paginated responses, `PublicSettings`, `AdminSettings`, `ProjectType`, `EnquiryStatus`, upload limits, animation keys.
- `validation.ts`: Zod schemas for enquiry create, profile update, every admin entity create/update, settings patch, note/status updates, query params (coerced ints bounded), slug, safe URL, list limits. Types inferred with `z.infer` to prevent drift.
- `constants.ts`: budget bands (INR + USD), allowed media types, max upload 5 MiB, rate limits, status labels, default settings, route lists.
- `data/services.json`: canonical source for the ten service definitions (also compiled into migration seed SQL by `scripts/generate-seed-sql.mjs`).

## 6. Worker architecture

- **Entry** (`src/index.ts`): handles CORS preflight, wraps every request with a request ID, catches errors into `{ error: { code, message, details?, requestId } }`, adds security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Cache-Control` per route).
- **Router** (`src/router.ts`): explicit method + `/api/v1/...` pattern matching with typed params; no filesystem or eval; unknown routes return JSON 404.
- **Auth**:
  1. Extract `Authorization: Bearer <Firebase ID token>`.
  2. Verify signature against Google's secure-token JWKS (or a test-only local JWKS when `ENVIRONMENT === "test"` and `FIREBASE_JWKS_JSON` is set), `alg: RS256`, `iss = https://securetoken.google.com/<project>`, `aud = <project>`, `exp`/`iat`, non-empty `sub`, `auth_time <= now`.
  3. Upsert/lookup the user by `firebase_uid`. Never accept a role, userId, email or admin flag from the client as authorization.
  4. User routes accept any active authenticated user. Admin routes require `role === "owner"` from the `users` table on every request.
  5. The database enforces at most one owner with a partial unique index (`role = 'owner'`). There is no public endpoint to change roles.
- **Provisioning:** `npm run admin:provision -- --uid <firebase-uid> --email <email> [--local|--remote]` writes through Wrangler D1. It fails if another owner already exists (unless the same UID). Documented in SECURITY.md and DEPLOYMENT.md.
- **Repositories/services:** parameterized D1 queries only; slug uniqueness returns a friendly field error; audit writes strip sensitive values; published content queries filter status; admin queries return all statuses.
- **Enquiry pipeline:** origin check → body size cap → Zod validation → honeypot/timing → optional Turnstile → D1-backed rate limit (keyed by HMAC of IP + bucket; no raw IP stored) → idempotency via unique `submission_key` → insert enquiry + creation activity → email notifications via Resend (if configured) → append truthful `email_admin` / `email_client` activity with provider ID or error class → return `201` with reference and per-recipient notification status.
- **Media pipeline:** multipart upload → size check before full parse when Content-Length available (and again on arrayBuffer) → MIME + magic-byte allowlist (JPEG, PNG, WebP, GIF, PDF) → dimension sniffing for raster images → random R2 key → put object with content type + metadata → insert row. Files stream through the Worker with immutable cache headers when no public R2 base is configured. Delete checks references from published projects, services, articles, team, testimonials and live settings; returns `409 MEDIA_IN_USE` with the references otherwise removes object and row.

## 7. Authentication flow (optional visitor accounts + owner)

1. Web loads Firebase Web SDK only when all `NEXT_PUBLIC_FIREBASE_*` values exist. Otherwise `AuthProvider` reports `unconfigured`.
2. Visitor signs in or creates an email/password account on `/sign-in`; Firebase issues a short-lived ID token and manages refresh.
3. `AuthProvider` calls `GET /api/v1/me` with `Authorization: Bearer <idToken>` whenever auth state changes; refreshes token before each protected call.
4. Worker verifies the token cryptographically, upserts `users` (`role = 'user'` for new users) and `user_profiles`, returns `{ id, email, displayName, role, profile }`.
5. Nav replaces **Sign In** with the account menu. The Admin link appears only when `role === "owner"`. Hiding UI is cosmetic; every `/admin/*` API route independently enforces owner role.
6. `/account` lets the user edit display name, bio and country. No endpoint accepts `role`.
7. Admin dashboard pages call admin APIs; `401` sends the visitor to sign-in, `403` shows an access-denied screen and never renders admin data.

## 8. Theme & accessibility architecture

- CSS custom properties in `globals.css` for warm-paper light theme and graphite dark theme; all text/background pairs target WCAG AA (4.5:1 body, 3:1 large text) and are checked by axe/Playwright.
- Pre-hydration inline script reads `localStorage.theme` and system preference, sets `data-theme` and `color-scheme`; CSS defaults to light tokens and switches under `[data-theme="dark"]`. No flash, no layout shift.
- Semantic landmarks (`header`, `nav`, `main`, `footer`), skip link, single `h1` per page, visible `:focus-visible` rings, native controls, labelled form fields with `aria-describedby` errors, error summary focus, dialogs with focus trap/Escape/restore, `aria-current="page"` in nav, live regions for save/status feedback, `prefers-reduced-motion` honored globally and in every animation.
- Content never depends on WebGL/canvas/JS: posters and text summaries render server-side.

## 9. SEO architecture

- Metadata helpers build unique title/description per page, service, project and article; canonical links only when `NEXT_PUBLIC_SITE_URL` is a real http(s) origin.
- Open Graph/Twitter tags, per-item SEO overrides from CMS, JSON-LD (`Organization` only with configured name/contact, `Service` + `FAQPage`, `Article`, `CreativeWork`, `BreadcrumbList`), sitemap from published content, robots disallowing account/admin/sign-in.
- Avoid claiming rankings; Search Console verification is an owner-run step in docs/DEPLOYMENT.md.

## 10. Animation architecture

See [docs/ANIMATIONS.md](./docs/ANIMATIONS.md) for all ten specs. Shared rules:

- Each animation explains its service through its real subject, not decorative geometry: a neural network performing a forward pass, page blocks assembling and reflowing, a phone's screens and touch, modules exchanging data, a task being routed through decisions, a product moving from discovery to order, raw rows becoming plotted insight, layout variants iterating, an identity system taking form, and an application state round-trip.
- Default render is a lightweight static poster `<img>` (with alt text) generated from each scene's deterministic key frame. Interactive canvas mounts only on desktop-width, motion-allowed devices when the stage scrolls near the viewport.
- Three.js is isolated to the AI/ML scene via dynamic import; Canvas 2D scenes share one lifecycle hook. No animation runs off-screen or in background tabs; observers and animation frames are cleaned up on unmount; DPR capped at 2.
- Each stage includes a small "Pause animation"/"Play animation" control, keyboard accessible. Reduced motion and mobile receive the still poster with the same summary text. If WebGL fails, the poster remains and an accessible note replaces the canvas.
- Loops are 10–16 s and seamless (continuous periodic functions or a complete state cycle returning to the start), one creative idea per service, restrained palette from the design system with controlled lighting/depth.

## 11. Decisions and contradiction resolutions

| # | Tension | Decision |
| --- | --- | --- |
| 1 | User requires literal `[COMPANY_NAME]` identity; taste-skill forbids placeholder brackets on visible pages | **User requirement wins.** Default company name renders as `[COMPANY_NAME]` until the owner sets the real name in Admin → Settings. No domain, tagline, logo, address, phone, email, client, history or statistic is invented. Editorial copy on pages is original and not stored as a brand tagline. |
| 2 | Taste-skill `style.mjs` suggested title "Make the system useful" | Used as the home page's editorial H1, **not** as a brand tagline setting (which stays empty). |
| 3 | Skill guidance assumes rich photos/proof; brief forbids invented content | Real content is absent by default: honest empty states for work/articles/team/testimonials; imagery is limited to original data-driven service animations, typographic compositions and CSS surfaces. No stock photos of fake teams/clients. |
| 4 | Planned separate `types`/`validation`/`shared` packages | Consolidated into `packages/shared` with explicit modules to reduce workspace overhead. |
| 5 | Offline/local testing needs owner journeys but hardcoded credentials/backdoors are forbidden | Production auth accepts only RS256 Firebase tokens verified against Google JWKS. Tests sign real RS256 tokens with a test-only keypair exposed only when `ENVIRONMENT=test`. No bypass exists in production. Browser admin E2E uses the Firebase Auth Emulator only when available and documented; API security tests do not depend on it. |
| 6 | "Public registration" for normal visitors vs no public admin registration | Anyone may create a normal Firebase visitor account if enabled; every new account is `role='user'`. Only the owner-provisioning script can create the single owner row. |
| 7 | Email confirmation vs unavailable provider | Enquiry success means "stored in D1" only. Confirmation text mentions email only when the provider confirmed acceptance; API returns per-recipient status; admin communication history records failures. |
| 8 | Direct payments without checkout | No cart/gateway. Admin-configurable instructions (UPI, PhonePe, Paytm, PayPal) appear only for enabled methods with real values; blank defaults stay hidden. Clicking a payment link is never recorded or treated as payment proof. |
| 9 | Budget field in one currency | One required select with paired INR/USD indicative bands, clearly labelled indicative; no currency switcher or exchange-rate logic. |
| 10 | Project detail pages vs no real projects | Local dev seed includes one project typed `internal_demo`, clearly disclosed as built for this website, with no results. Production seeding of it is optional; sharing the same seed keeps demonstration honest and functional. |
| 11 | iOS Safari/older browser support for latest CSS | Use progressive enhancement; core layout and form remain usable without bleeding-edge features. |
| 12 | Git repo absent | Initialise a fresh repository inside this directory only. Never touch sibling projects. |

## 12. Risk register

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Misconfigured public env exposes wrong API or site origin | Medium | Medium | Explicit `WEB_ORIGINS` CORS allowlist, documented env matrix, production startup guards |
| Firebase project not configured, admin unusable at launch | Medium | High | Clear docs, `/me` diagnostic errors, `admin:provision` script, external-config checklist; no fake fallback |
| Owner lockout / wrong owner provisioned | Low | High | Provision script prints UID/email and requires confirmation; documented recovery via D1 update audited offline |
| Spam floods D1 or Resend quota | Medium | Medium | Timing + honeypot + D1 HMAC rate limits + optional Turnstile + idempotent submission keys + payload limits |
| Malicious upload | Low | High | MIME + magic-byte checks, 5 MiB cap, randomized keys, stored content type not user-controlled, served with `nosniff`; no SVG/HTML uploads |
| XSS via article Markdown or URLs | Low | High | react-markdown without raw HTML, URL scheme allowlist client+server, React escaping |
| Rate-limit bypass via spoofed headers | Medium | Low | Use `CF-Connecting-IP` first, fall back to last `X-Forwarded-For` entry only in local dev; hashed IP; bucket limits |
| Google JWKS fetch outage | Low | Medium | `jose` RemoteJWKSet caches keys, respects cache headers; clear 401/503 errors; no insecure fallback |
| Tenant/secret leakage into Git | Medium | High | `.gitignore`, `.env.example` only, pre-commit secret grep, no real keys in repo/tests |
| D1/R2 misbinding in production | Low | High | Migration/seed runbook, health endpoint, smoke tests after deploy |
| Animation bundle/performance regressions | Medium | Medium | Poster-first, lazy mount, Three.js isolated to one route, size budgets, measured bundle/build output |
| Accessibility regressions in complex admin/forms | Medium | Medium | Shared primitives, axe checks, keyboard tests, manual focus review |
| Legal copy not reviewed | Medium | Medium | Clear policy text covering actual data flows; docs instruct owner/legal review before launch |

## 13. Future extension points (not built now)

Additional roles/editors with scoped permissions, client portal, collaboration/comments, booking, WhatsApp messaging, internationalisation, extra services/categories/content formats, analytics, and richer payment reconciliation are intentionally out of scope. Schema and auth checks leave room for them (e.g., role lookup table logic centralised, service animation key mapping) without over-building.

## 14. Folder-level conventions

- TypeScript `strict` everywhere; no `any` in application code; exported functions have explicit return types where inference is not obvious.
- All API responses use `{ data: ... }` or `{ error: { code, message, details?, requestId } }`.
- Dates stored as ISO 8601 UTC strings; UI formats with `Intl`.
- Slugs are lowercase kebab-case, unique per table, validated by shared schema.
- Media references are explicit foreign keys (`cover_media_id`, `image_media_id`, join table `project_media`), never opaque URLs pasted into fields, so safe delete can verify usage.
- Sensitive strings live only in Worker secrets; D1 stores business settings and hashed rate-limit keys.
