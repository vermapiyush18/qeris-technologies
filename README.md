# [COMPANY_NAME] — technology services platform

A complete company platform for a technology services business: a public marketing site with ten original service animations, a CMS-backed portfolio and insights section, optional Firebase visitor accounts, a secure single-owner admin dashboard, and a Cloudflare Worker API backed by D1 and R2.

Company identity is intentionally unset. The default brand name is the literal placeholder `[COMPANY_NAME]`; tagline, logo, contact details, social links, team, work, articles, testimonials and payment instructions are empty until real information is supplied through the admin dashboard or a deployment secret. Nothing in the repository invents clients, outcomes, people, history or payment details. One clearly labelled **internal demo** project record is seeded locally to exercise the case-study UI; it is disclosed as internal demonstration work and contains no client claims or results.

## What is in the repository

| Path | Purpose |
| --- | --- |
| `apps/web` | Next.js 16 App Router frontend (React 19, TypeScript, Tailwind CSS 4): public site, auth screens, account, admin dashboard, 10 service animations |
| `apps/worker` | Cloudflare Worker REST API (TypeScript, D1, R2, Resend, Firebase ID-token verification) |
| `packages/shared` | Shared types, Zod validation schemas, constants, canonical service content, seed data |
| `scripts` | Admin provisioning, seed-SQL generation, poster generation helpers |
| `tests` | Cross-app Playwright E2E, accessibility, visual and security journeys |
| `docs` | Design direction, copy notes, animation specifications, deployment runbook |
| Root `*.md` | Architecture, development plan, schema, API, security and testing documents |

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — system design, page/component maps, auth flow, animation architecture, decisions, risks
- [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) — staged roadmap and live status log
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — D1 schema, relationships, constraints, seed strategy
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) — versioned REST API contract
- [SECURITY.md](./SECURITY.md) — threat model, controls, admin provisioning, limitations
- [TESTING.md](./TESTING.md) — test strategy, coverage matrix, commands, recorded results
- [docs/DESIGN_AND_COPY.md](./docs/DESIGN_AND_COPY.md) — art direction, voice, page copy notes
- [docs/ANIMATIONS.md](./docs/ANIMATIONS.md) — specification for each original service animation
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Cloudflare, Firebase, Resend and Vercel runbook

## Design and copy skill

The mandatory `taste-skill` (`design-taste-frontend` and `taste-copywriting`, v2.6.0, commit `bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb`) was installed project-locally from `Leonxlnx/taste-skill` before frontend work and followed for the public site and admin dashboard. `.agents/` is intentionally gitignored (122 MB of skill assets are not application code); `skills-lock.json` records the exact locked revision. The installer reported automated security warnings and they were reviewed before use; see [SECURITY.md](./SECURITY.md#tooling-review).

## Quick start (local, no external credentials needed)

Requirements: Node.js 22+, npm 9+, Git. Java 17 is only needed if you run the optional Firebase Auth Emulator for browser auth tests.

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

- every public page, service animation, service detail page and the enquiry form works;
- enquiries are validated, rate-limited and stored in local D1, and appear in the admin API;
- sign-in shows a clear "not configured" state instead of failing silently;
- email delivery is reported as `not_configured`; the UI only confirms that the enquiry was received;
- the admin dashboard requires a verified Firebase owner token, so it cannot be opened with some magic local password. Tests exercise it with real signed test JWTs (see TESTING.md).

To work on the admin dashboard in a real browser you need a Firebase project (free Spark plan works for email/password auth) and the owner provisioning step in [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md#3-provision-the-single-owner).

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
| `npm run test:unit` | Shared validation tests + Worker integration tests + web component tests |
| `npm run test:e2e` | Playwright journeys against local Worker + built web app |
| `npm run test:visual` | Playwright visual snapshots (desktop/tablet/mobile, light/dark) |
| `npm run admin:provision` | Promote exactly one Firebase user to owner (local or remote D1) |

## Status

See [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) for the current stage, completed work, verification evidence and remaining tasks. Nothing is deployed from this repository, and no public hosting, domain, GitHub repository or external production setting is created by the build.
