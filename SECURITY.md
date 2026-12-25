# Security

## Scope and assets

Protect: owner account and admin APIs, enquiry personal data, CMS integrity, R2 media storage, D1 database, email sending reputation/credentials, and public site integrity (no injected scripts/content). Secrets (Resend key, Turnstile secret, rate-limit salt) live only in Worker secrets; Firebase Web config is public by design. No credentials are committed, hardcoded or shipped to the admin UI.

## Threat model and controls

| Threat | Control |
| --- | --- |
| Forged/expired Firebase ID token | `jose` verifies RS256 signature against Google's secure-token JWKS, plus `iss`, `aud`, `exp`, `iat`, `auth_time`, non-empty `sub`. Tokens with `alg:none`/HS256 or wrong key rejected. Test-only local JWKS only when `ENVIRONMENT === "test"`; production ignores `FIREBASE_JWKS_JSON`. |
| Normal user calling admin APIs / UI | Every admin route calls `requireOwner(request, env)` which verifies token then loads `users` row by `firebase_uid` and checks `role === 'owner' && status === 'active'`. Client-supplied IDs/roles/emails are never used for authorization. Nav/admin links hidden for non-owners is cosmetic only. |
| Public admin registration / self-elevation | No role field accepted by `/me/profile` or any public endpoint. New users insert with `role='user'`. Single owner enforced by DB partial unique index; owner created only by local CLI script requiring Wrangler access. |
| Modified user ID / IDOR | Admin endpoints address records by primary key after owner check; user endpoints act only on the `users.id` derived from the verified `firebase_uid`. No endpoint accepts "acting user" parameters. |
| Brute force / token replay | Firebase manages passwords, rate limiting and token expiry; short-lived ID tokens refreshed by SDK. Worker never stores or logs tokens. Disabled users rejected immediately from D1. |
| SQL injection | Only D1 prepared statements with `.bind()`; dynamic sort/filter columns are allowlisted, never interpolated from input. |
| XSS | React escapes all content. Article Markdown renders through `react-markdown` + `remark-gfm` with raw HTML disabled and safe URL transform. External URLs validated `http:`/`https:` server- and client-side. JSON-LD serialization escapes `<`. No `dangerouslySetInnerHTML` is used. |
| CSRF | Admin APIs authenticate with explicit `Authorization: Bearer` headers (not cookies), so browsers do not attach credentials automatically. Mutating requests also require an `Origin` in `WEB_ORIGINS` when an Origin header is present. Public enquiry accepts CORS from allowlisted origins. |
| CORS misconfiguration | Explicit allowlist from `WEB_ORIGINS`; no `*` with credentials. Methods/headers limited. |
| Spam/abuse and rate limits | Honeypot field, minimum fill time, optional Turnstile (server-side siteverify), idempotent submission key, max field lengths and link count, D1-backed limits per HMAC(IP) bucket (5/15 min, 20/24 h → 429 with `Retry-After`); duplicate same email+description window returns 409. Payload cap 64 KiB. |
| Oversized/unsupported uploads | `Content-Length` early reject > 6 MiB (multipart overhead) and file > 5 MiB; MIME allowlist (JPEG/PNG/WebP/GIF/PDF) + magic-byte sniffing so a renamed HTML/SVG/EXE is rejected; stored type is server-detected; random UUID key; `Content-Disposition: inline` + `nosniff`; no SVG/HTML upload. |
| Malicious URLs (phishing/javascript) | Shared `safeUrl` schema allows only `http`/`https`, length ≤ 2048, rejects embedded credentials and control chars. Used for reference links, live/repo/video/source/social URLs, PayPal link. |
| Media deletion breaking content | Safe delete collects references from published content and live settings; returns `409 MEDIA_IN_USE` if any exist. Published content itself cannot be hard-deleted. |
| Stored PII in logs/audit | Rate limiting stores only HMAC of IP; audit metadata excludes message bodies, enquiry descriptions, note bodies, tokens and setting values. Admin notes are private. Public endpoints expose only published fields; enquiry response exposes only reference and notification states. |
| Secret leakage | `.env*` ignored except `.env.example`; `wrangler secret put` for secrets; Worker error handler returns generic 500 with requestId; no stack traces to clients; test JWKS/private key is explicitly test-only, non-production material. |
| Clickjacking/headers | Worker and Next set `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` minimal; Next sends a Content-Security-Policy (report-only initially if needed for Firebase/Resend? see limitations). |
| Dependency risk | Minimal dependencies; lockfile committed; npm audit run; no unmaintained UI kits. Skill installer warnings reviewed below. |
| Open redirect after sign-in | `next` query param passed through `safeReturnPath` (`apps/web/src/lib/safe-path.ts`), rejecting absolute URLs, `//`, backslashes (including percent-encoded) and control characters before browser URL normalisation. |

## Owner provisioning procedure

1. Owner creates their own account via `/sign-in` (Create account tab) with Firebase email/password — or is created in Firebase Console.
2. Operator gets the Firebase UID (Firebase Console → Authentication → Users, or `/me` after signing in once).
3. Local: `npm run admin:provision -- --uid <UID> --email <EMAIL> --local`; remote: same with `--remote`.
4. Script builds an escaped SQL literal command for `wrangler d1 execute` (UID/email restricted to a strict character allowlist and single-quote escaped), refuses if another owner exists, prints the resulting owner row, and never handles passwords.

No seeded admin credentials, no magic links, no environment allowlist for admin emails (an email allowlist would let whoever controls that email in Firebase sign in, but D1 UID binding is stronger and explicit). Recovery from wrong owner requires operator D1 access and is documented operationally.

## Data protection

- Enquiry data: full name, email, country, required service, description, budget band, optional reference URLs, consent time, status, notes. Used only to respond to the enquiry. Retain until owner deletes/archives; no automatic deletion yet (documented limitation — owner should define retention).
- Visitor accounts: Firebase UID, email, display name/photo (if set), profile fields. No password hashes in D1.
- No analytics/tracking cookies and no stored theme preference (the site is permanently light, with fixed dark basalt instrument surfaces); Firebase SDK uses its own indexedDB/local storage for session.
- Sub-processors by feature: Cloudflare (Workers/D1/R2), Vercel (web hosting), Google Firebase (auth), Resend (email when configured). Privacy Policy describes them.

## Email truthfulness

Resend call succeeds only on HTTP 2xx with `id`. API returns `sent|failed|not_configured` per recipient and activity records match. The public success panel always states the enquiry was received and only mentions confirmation email when `notifications.client === "sent"`. Admin UI shows failed/not-configured communications.

## Direct payments

Static instructions only. No payment card data, no wallet integration, no payment status verification, no claim that clicking a link pays. Enabled methods with non-empty values appear on `/contact#payments`. The Worker stores/validates link syntax only (PayPal link https, likely `paypal.me` or `paypal.com`; UPI/PhonePe/Paytm IDs are plain text ≤ 120 chars). Owner must verify identifiers and instructions before enabling.

## Production configuration checklist

- `ENVIRONMENT=production`, real `FIREBASE_PROJECT_ID`, `WEB_ORIGINS` production origin(s) only.
- All secrets set with `wrangler secret put`: `RESEND_API_KEY` (if email), `RATE_LIMIT_SALT` (32+ random chars), `TURNSTILE_SECRET_KEY` (if used).
- No `FIREBASE_JWKS_JSON` in production; no `.dev.vars`.
- D1 remote migrations applied and owner provisioned; backup exported.
- HTTPS only; site URL configured for canonical/SEO.
- Turnstile strongly recommended when email is live.

## Documented limitations

- No multi-factor requirement beyond what Firebase/Google account offers; owner should enable 2FA on Firebase/Google, Cloudflare and Resend accounts.
- Rate limiting is best-effort per Worker isolate + D1; Cloudflare edge WAF/rate limiting is recommended as outer layer.
- No automated PII retention/anonymisation job yet.
- CSP for Firebase Auth popups/redirects and Turnstile must be tested against deployed domains; Next headers include secure defaults, and CSP can be tightened post-deploy after verifying required origins (documented in docs/DEPLOYMENT.md).
- PDFs uploaded to media library are served inline; only trusted owner can upload, and PDFs are not embedded in article HTML.
- No antivirus scanning of uploaded files; magic-byte allowlist, size limits and owner-only upload reduce risk. For untrusted editors in future, add scanning.
- Rate-limit headers rely on `CF-Connecting-IP`; local fallback uses last `X-Forwarded-For` value for developer convenience only.
- D1 and R2 rely on Cloudflare's encryption/access controls; account security (2FA, scoped API tokens) is operator responsibility.

## Tooling review

`npx skills add` printed automated security warnings (Gen Agent Trust Hub "Critical", Snyk "Medium") citing `library/sites.json` and external URLs (`thedeepend.space`, `extension.textmode.art`). Inspected copy: `library/sites.json` is static JSON reference data, no executable code observed, flagged URLs not referenced in runtime code copied into the project. The skill is used only as development guidance/tooling under `.agents/` (gitignored); it is not imported into the application or deployed. No evidence of compromise was found; residual risk is accepted as documentation/tooling-only.
