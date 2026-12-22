# Development Plan

**Current stage:** Stage 1 — architecture and planning (in progress; finishing documents, then Stage 2 scaffold)
**Last updated:** 2026-12-22

## Stage tracker

| Stage | Scope | Status |
| --- | --- | --- |
| 0 | Environment inspection, isolation check, skill installation and review | Complete |
| 1 | Architecture, schema, API, security, testing, animation, design/copy and deployment docs; env template; Git init | In progress |
| 2 | Monorepo scaffold, shared package, tooling, baseline checks | Pending |
| 3 | Design system, theme, header/nav/footer, public static pages | Pending |
| 4 | Ten original service animations with posters and fallbacks | Pending |
| 5 | Worker API, D1 migrations, R2 media, seed data, integration tests | Pending |
| 6 | Firebase auth client, sign-in, account, admin guard | Pending |
| 7 | Admin dashboard: overview, enquiries, projects, services, insights, media, team, testimonials, settings, audit | Pending |
| 8 | Enquiry form end-to-end, D1 rate limits, Resend email status handling | Pending |
| 9 | SEO, sitemap/robots/JSON-LD, policies, accessibility & responsive polish | Pending |
| 10 | Automated tests (unit, integration, E2E, security, visual, accessibility), performance measurement, browser review | Pending |
| 11 | Deployment preparation docs, final secret scan, handover | Pending |

## Stage 0 — completed log

- Verified empty project directory `/home/piyush-verma/Business-website`; Ubuntu 26.04.1, Node 22.22.1, npm 9.2.0, Git 2.53.0, Java 17, Chrome/Firefox present, ~15 GB free disk.
- Installed official `Leonxlnx/taste-skill` v2.6.0 (`design-taste-frontend`, `taste-copywriting`) at commit `bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb`; read its guidance. Installer security warnings reviewed: flagged `library/sites.json` and external URLs are inert data in a library directory; no executable use. Skill assets stay out of Git (`.gitignore`).
- No Firebase, Cloudflare, Resend, domain, company or content credentials exist in the workspace. No external services were created or modified.

## Stage 1 — work log

- Ran taste-skill direction tools for public site (`site`) and admin (`dashboard`); selected **Afterimage** art direction with a technical/dry copy register.
- Created `.gitignore`, `.env.example`, `README.md`, `ARCHITECTURE.md`.
- Remaining in this stage: this plan, schema, API, security, testing, design/copy, animation specs, deployment runbook; Git init and baseline commit.

## Decisions recorded

1. Monorepo: npm workspaces with `apps/web`, `apps/worker`, `packages/shared`; one shared package holds types, Zod schemas, constants and canonical service content.
2. Public pages are server-rendered with short revalidation; Worker API is the source of CMS data and canonical services are a fallback for service pages.
3. Raw SQL over D1 with a tiny explicit router in the Worker (no heavy framework, full control over CORS, errors, validation). `jose` verifies Firebase RS256 ID tokens.
4. Single owner enforced by DB partial unique index; owner provisioned only via CLI script using Wrangler D1; no role mutation endpoint exists.
5. Email via Resend REST API only when credentials exist; delivery status recorded honestly in `enquiry_activity`; success message never overclaims.
6. Direct payments are configurable instructions only (UPI, PhonePe, Paytm, PayPal), no checkout/ledger; blank defaults hidden.
7. Local dev seed contains one explicitly labelled `internal_demo` project (this website's animation study) so the work pages are exercisable without fake client claims. No other content is seeded.
8. TypeScript 5.9.x (not 7) because `eslint-config-next@16.5.x` peers require `<6.1.0`; Next 16.5.3, React 19.3.1, Tailwind 4.3.5, Wrangler 4.177, Vitest 4.1.x, Playwright 1.66.x.
9. Company identity remains literal `[COMPANY_NAME]` until configured. Hero editorial heading is copy, not a saved tagline.

## Errors & resolutions

- No implementation errors yet. (Resolved contradiction: user-mandated `[COMPANY_NAME]` overrides the skill's no-bracket-residue preference.)

## Changed files (Stage 0–1 so far)

- `.gitignore`, `.env.example`, `README.md`, `ARCHITECTURE.md`, `DEVELOPMENT_PLAN.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`
- `docs/DESIGN_AND_COPY.md`, `docs/ANIMATIONS.md`, `docs/DEPLOYMENT.md`
- Local untracked tooling: `.agents/` (gitignored), `skills-lock.json`, `.taste-skill/` (gitignored)

## Blockers / credentials required for external launch

Not blockers for local build/tests, but required before real production use:

- Firebase project + Web app config and Firebase UID/email of the owner for provisioning.
- Cloudflare account, D1 database ID, R2 bucket name, Worker deployment choice and production domain.
- Resend API key, verified sender, admin notification email (if email delivery is wanted).
- Real company details, legal review, portfolio case studies, articles, team profiles, authorized testimonials, payment identifiers/QR/link, Turnstile keys (optional).

## Exact next task

Finish Stage 1 docs, `git init` and commit; then Stage 2: create workspace manifests, `packages/shared`, Next app and Worker baselines, install dependencies, verify typecheck/lint/test/build.
