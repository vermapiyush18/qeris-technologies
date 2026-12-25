# QERIS Technologies — technology services platform

A complete company platform for a premium technology services business: a
public marketing site in the **QERIS Precision in Motion** visual system, a
five-phase Three.js hero, ten procedural service scenes, a CMS-backed portfolio
and insights section, optional Firebase visitor accounts, a secure single-owner
admin dashboard, and a Cloudflare Worker API backed by D1 and R2.

The public brand resolves to **QERIS Technologies** even while stored company
settings default to the literal placeholder `[COMPANY_NAME]`. Tagline, contact
details, social links, team, client work, articles, testimonials and payment
instructions remain empty until real information is supplied through the admin
dashboard or deployment secrets. Nothing in the repository invents clients,
outcomes, people, history or payment details. One clearly labelled **internal
demo** project record is seeded locally to exercise the case-study UI; it is
disclosed as internal demonstration work and contains no client claims or
results.

## What is in the repository

| Path | Purpose |
| --- | --- |
| `apps/web` | Next.js 16 App Router frontend (React 19, TypeScript, Tailwind CSS 4): public site, auth screens, account, admin dashboard, precision hero and ten procedural Three.js service scenes |
| `apps/worker` | Cloudflare Worker REST API (TypeScript, D1, R2, Resend, Firebase ID-token verification) |
| `packages/shared` | Shared types, Zod validation schemas, constants, animation specs, canonical service content, seed data |
| `brand` | QERIS logo SVGs, PNG exports and brand usage guidelines (`brand/README.md`) |
| `scripts` | Poster/OG capture, admin provisioning, seed-SQL generation, dev E2E worker, lint helper |
| `tests` | Cross-app Playwright E2E, accessibility, visual and security journeys |
| `docs` | Design and copy direction, animation specifications, deployment runbook, visual review captures |
| Root `*.md` | Architecture, development plan, schema, API, security and testing documents |

## Design — Precision in Motion

- **One permanent light theme:** bone `#F2EEE4` / ivory `#F8F5EE` editorial
  folio pages, ink typography and basalt `#0B0E0D` instrument stages (hero,
  explorer, service scenes, process/company bands, footer, mobile drawer).
  Brass `#B08A52`, signal vermilion `#E4501F`, verdigris `#1E6E60` and steel
  `#7E939D` carry accents and meaning. `precision.css` is the visual authority
  loaded after `globals.css` and the retained previous layer `qeris.css`.
- **Type:** self-hosted **Instrument Serif** (Regular + Italic) display,
  **Manrope** body/UI and **JetBrains Mono** instrument labels. Figtree and
  Anybody remain legacy base fallbacks. All five SIL OFL 1.1 licence files and
  a combined notice ship in `apps/web/public/fonts/`.
- **Motion:** a five-phase Three.js **Precision Field** hero (Calibrate · Align
  · Vector · Flow · Resolve, 20 s loop) and ten distinct procedural Three.js
  service scenes, dynamically imported near the viewport on
  hardware-accelerated WebGL. Software renderers, reduced-motion users, no-WebGL
  browsers and captures receive composed WebP posters with responsive hero
  preloads; headless captures/tests opt in with
  `window.__QERIS_FORCE_LIVE_3D__ = true`.
- **Identity:** architectural Q monogram and two-line wordmark with brass /
  verdigris / steel metallic gradient; full clearspace, minimum-size, colour
  and usage rules are in [`brand/README.md`](./brand/README.md).

## Documentation

- [QERIS_MASTER_PROMPT.md](./QERIS_MASTER_PROMPT.md) — permanent brand, creative, animation and architecture rules
- [QERIS_PROJECT_STATE.md](./QERIS_PROJECT_STATE.md) — verified current state, routes, components, tests and pending owner inputs
- [QERIS_SESSION_HANDOFF.md](./QERIS_SESSION_HANDOFF.md) — latest session handoff, verification evidence and exact next action
- [ARCHITECTURE.md](./ARCHITECTURE.md) — system design, routes, component map, auth flow, animation and theme architecture, decisions, risks
- [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) — staged roadmap, completed work and live status log
- [SESSION_HANDOFF.md](./SESSION_HANDOFF.md) — latest session audit, changes, verification and next actions
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — D1 schema, relationships, constraints, seed strategy
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) — versioned REST API contract
- [SECURITY.md](./SECURITY.md) — threat model, controls, admin provisioning, limitations
- [TESTING.md](./TESTING.md) — test strategy, coverage matrix, commands, recorded results
- [docs/DESIGN_AND_COPY.md](./docs/DESIGN_AND_COPY.md) — Precision in Motion art direction, homepage composition, voice and copy notes
- [docs/ANIMATIONS.md](./docs/ANIMATIONS.md) — specification for the five-phase Precision Field hero and each of the ten service scenes
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Cloudflare, Firebase, Resend and Vercel runbook
- [brand/README.md](./brand/README.md) — logo variants, proportions, clearspace, palette and typography rules

## Design and copy skill

The project-local `taste-skill` (`design-taste-frontend` and
`taste-copywriting`, v2.6.0, commit `bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb`)
was installed before frontend work and followed for the public site and admin
dashboard. `.agents/` is intentionally gitignored; `skills-lock.json` records
the locked revision. Installer security warnings were reviewed; see
[SECURITY.md](./SECURITY.md#tooling-review).

## Quick start (local, no external credentials needed)

Requirements: Node.js 22+, npm 9+, Git. Java 17 is only needed if you run the
optional Firebase Auth Emulator for browser auth tests.

```bash
npm install
cp .env.example .env.local
cp .env.example apps/worker/.dev.vars

# Terminal 1 — apply D1 migrations and seed the ten services locally
npm run db:migrate:local
npm run db:seed:local
npm run dev:worker        # http://localhost:8787

# Terminal 2 — web app
npm run dev:web           # http://localhost:3000
```

Without Firebase or Resend credentials:

- every public page, 3D world and poster fallback, service dossier, work page
  and the eight-field enquiry form works;
- enquiries are validated, rate-limited and stored in local D1, and appear in
  the admin API;
- sign-in shows a clear "not configured" state instead of failing silently;
- email delivery is reported as `not_configured`; the UI only confirms what
  actually happened;
- the admin dashboard requires a verified Firebase owner token, so it cannot be
  opened with a local password. Tests exercise it with real signed test JWTs
  (see [TESTING.md](./TESTING.md)).

For real-browser admin work, create a Firebase project (Spark plan supports
email/password auth) and follow the owner provisioning step in
[docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md#3-provision-the-single-owner).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev:web` | Next.js dev server |
| `npm run dev:worker` | Wrangler local Worker with D1/R2 emulation |
| `npm run db:migrate:local` | Apply `apps/worker/migrations` to local D1 |
| `npm run db:seed:local` | Insert local development-only records (internal demo project) |
| `npm run build` | Typecheck shared/worker and build the web app |
| `npm run lint` | ESLint for web + TypeScript checks for worker/shared |
| `npm run typecheck` | Strict TypeScript check across workspaces |
| `npm run test:unit` | Shared validation tests + web component tests + Worker integration tests |
| `npm run test:e2e` | Playwright journeys against local Worker + web server |
| `npm run test:visual` | Playwright visual snapshots (permanent-light Precision in Motion folio, desktop/mobile) |
| `npm run test:a11y` | Playwright accessibility journeys (axe) |
| `npm run test:all` | Typecheck + lint + unit/integration + production build |
| `npm run posters` | Regenerate ten service posters, desktop/mobile precision hero stills and the OG image from live 3D scenes |
| `npm run seed:sql` | Regenerate the local development seed SQL |
| `npm run admin:provision` | Promote exactly one Firebase user to owner (local or remote D1) |

## Status

See [QERIS_PROJECT_STATE.md](./QERIS_PROJECT_STATE.md),
[QERIS_SESSION_HANDOFF.md](./QERIS_SESSION_HANDOFF.md) and
[DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) for current status, verification
evidence and launch dependencies. Nothing is deployed from this repository, and
no public hosting, domain, GitHub repository or external production setting is
created by the build.
