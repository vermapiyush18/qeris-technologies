# Deployment Runbook

No deployment is performed from the repository automatically. Every step below is operator-run and requires explicit approval before touching production.

## 1. Prerequisites

- Node.js 22+, npm 9+, Wrangler CLI (`npm run ...` uses the pinned local `wrangler`).
- Accounts: Cloudflare (Workers, D1, R2), Firebase (Authentication, Email/Password provider), Vercel (web hosting), Resend (optional email).
- A production domain and DNS control.

## 2. Cloudflare backend

```bash
npm install
cp .env.example apps/worker/.dev.vars   # local only; never commit

# Create D1 and R2 (operator-chosen names; record IDs for wrangler.jsonc)
npx wrangler d1 create company-db
npx wrangler r2 bucket create company-media

# Apply migrations
npm run db:migrate:local                 # local D1
npm run db:migrate:remote                # remote D1 (requires approval)

# Non-secret vars in apps/worker/wrangler.jsonc:
# ENVIRONMENT=production, FIREBASE_PROJECT_ID, WEB_ORIGINS, R2_PUBLIC_BASE_URL (optional)
# Secrets (never in files committed to Git):
# Non-secret sender/notification addresses are plain vars in apps/worker/wrangler.jsonc
# (EMAIL_FROM, ADMIN_NOTIFICATION_EMAIL); set them there for the real domain.
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put TURNSTILE_SECRET_KEY
npx wrangler secret put RATE_LIMIT_SALT   # 32+ random characters

npx wrangler deploy
```

Set `I_AM_AWARE_OF_DATA_LOSS` style confirmations only after exporting a backup:

```bash
npx wrangler d1 export company-db --remote --output backup.sql
```

## 3. Provision the single owner

1. Owner creates their own Firebase Email/Password account at `/sign-in` (Create account).
2. Obtain the Firebase UID from Firebase Console → Authentication → Users, or from `GET /api/v1/me` after signing in.
3. Run `npm run admin:provision -- --uid <UID> --email <EMAIL> --remote`.
4. The script refuses if another owner already exists and prints the resulting owner row. No seeded admin credentials exist.

To recover from a wrong owner, an operator with D1 access updates the `users.role` value directly and records the change in an offline audit note; there is no API for role changes.

## 4. Firebase and web app

1. Firebase Console → Project settings → General → Your apps → Web app: copy the public Web SDK config into Vercel environment variables `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`.
2. Enable Email/Password in Firebase Authentication → Sign-in method. Authorise the production domain under Authentication → Settings → Authorized domains.
3. Set `NEXT_PUBLIC_API_URL` to the deployed Worker origin, `NEXT_PUBLIC_SITE_URL` to the production site origin, and `API_URL` if SSR uses a different internal origin.
4. Set `WEB_ORIGINS` on the Worker to the exact production origin(s) (no wildcards).
5. Optional Turnstile: set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in Vercel and `TURNSTILE_SECRET_KEY` in Worker secrets.

## 5. Vercel frontend

- Import the repository with root directory `apps/web` (or monorepo build command `npm run build --workspace @company/web`, install command `npm install` from root).
- Deploy only after the Worker and D1 are migrated and reachable.
- Add security headers (already configured in `next.config.ts`); verify CSP against Firebase Auth and Turnstile origins on the real domain before tightening.
- Verify `/sitemap.xml`, `/robots.txt`, canonical URLs and Open Graph tags after the domain is live.

## 6. Data and content launch checklist

- Set the real company name in Admin → Settings (replaces `[COMPANY_NAME]`), plus contact details and legal policy review.
- Publish genuine services, projects, articles, team members and testimonials. Testimonials require recorded consent before publishing.
- Configure UPI/PhonePe/Paytm/PayPal instructions only with verified identifiers; enable each method deliberately.
- Verify an enquiry end-to-end: submission → D1 row → admin dashboard → status/notes → email status (`sent` only when Resend confirms).
- Confirm rate limits, Turnstile, media upload magic-byte checks and safe-delete behaviour.
- Run `npm run test:all` and the Playwright suites against the deployed origins before announcing launch.

## 7. Operations

- Back up D1 before schema changes; R2 objects are versioned only if the bucket is configured accordingly.
- Resend sender domain must be verified; monitor failed `email_admin` / `email_client` activity in the admin dashboard.
- No automated PII retention job exists yet; define a retention policy and archive/delete old enquiries as owner.
- Keep 2FA enabled on Firebase/Google, Cloudflare, Resend and Vercel accounts.
