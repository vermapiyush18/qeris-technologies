# Testing Strategy and Recorded Results

## Test layers

| Layer | Tool | Location | What it verifies |
| --- | --- | --- | --- |
| Shared contract unit tests | Vitest | `packages/shared/src/*.test.ts` | Zod schemas (enquiry eight fields, budgets, safe URLs, content inputs, settings allowlist), slug/pagination coercion |
| Worker integration tests | Vitest + `@cloudflare/vitest-pool-workers` | `apps/worker/test/*.test.ts` | Real D1 SQL, migrations, seed, auth verification with test RS256 JWKS, owner guard, enquiry pipeline, rate limits, media validation, audit, settings, CRUD route matrix |
| Web component/unit tests | Vitest + React Testing Library or direct DOM checks | `apps/web/tests/*.test.ts(x)` | Enquiry form fields, field errors, status messages, safe URL parsing |
| End-to-end journeys | Playwright | `tests/*.spec.ts` | Public navigation, ten service pages, enquiry submission, auth/sign-in states, admin journeys with signed test tokens where supported |
| Accessibility | `@axe-core/playwright` | `tests/a11y.spec.ts` | Axe checks on public pages, enquiry form, sign-in, admin shell; keyboard focus and reduced-motion checks |
| Visual snapshots | Playwright | `tests/visual.spec.ts` | Desktop/tablet/mobile, light/dark screenshots for design review |
| Security | Vitest + Playwright | `apps/worker/test/security.test.ts`, `tests/security.spec.ts` | Forged tokens, role escalation, CORS, honeypot/timing, upload magic bytes, XSS-safe Markdown, path traversal |

## Commands

```bash
npm run typecheck          # strict TypeScript across shared/worker/web
npm run lint               # ESLint on web + tsc for worker/shared
npm run test:unit          # Vitest unit + Worker integration
npm run build              # typecheck + Next production build
npm run test:all           # typecheck + lint + test:unit + build
npm run test:e2e           # Playwright (requires local Worker + web running)
npm run test:visual        # @visual tagged journeys
npm run test:a11y          # @a11y tagged journeys
```

## Local test environment

- No real Firebase, Cloudflare, Resend or domain credentials are used by tests.
- Worker integration tests run inside the Cloudflare Workers Vitest pool with local D1 and R2 emulation; `ENVIRONMENT="test"` and a test-only RS256 keypair generate a local JWKS served to `jose`. The verifier ignores `FIREBASE_JWKS_JSON` whenever `ENVIRONMENT="production"`.
- `RATE_LIMIT_SALT` in tests is a fixed non-production value.
- Resend is never called by tests: either no key is set (`not_configured`) or a local stub fetch is injected for `sent`/`failed` assertions.
- Playwright E2E boots `wrangler dev` and `next start` against local D1/R2; public journeys do not require authentication. Admin API security tests call the Worker directly with signed RS256 test tokens; browser admin journeys require the Firebase Auth Emulator and are skipped with an explicit reason when unavailable.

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
| SEO | E2E | Unique metadata, JSON-LD, sitemap contains published items only, robots blocks `/admin`, `/account`, `/sign-in` |
| Accessibility | Axe + keyboard | No critical/serious axe violations, skip link, labelled fields, focus return, reduced motion |

## Recorded results

Results are appended here as stages are implemented and verified. No results are claimed before execution.

- Stage 0–1: no application code or tests yet.
