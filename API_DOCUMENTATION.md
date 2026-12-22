# API Documentation

Base URL: `/api/v1` (local: `http://localhost:8787/api/v1`). All requests/responses are JSON unless noted (media upload uses `multipart/form-data`; file download streams bytes).

## Conventions

- **Success:** `{ "data": ... }`; lists add `"meta": { "total", "limit", "offset" }`.
- **Error:** `{ "error": { "code": "SNAKE_CASE", "message": "Human readable", "details": { "field": "message" }?, "requestId": "..." } }`.
- **Auth header:** `Authorization: Bearer <Firebase ID token>`.
- **Roles:** Public (none), User (any active authenticated user), Owner (authenticated user whose D1 `role='owner'` and `status='active'`). Admin routes re-check D1 on every request.
- **CORS:** responses echo only origins listed in `WEB_ORIGINS`. Preflight `OPTIONS` allowed for `GET,POST,PATCH,DELETE,OPTIONS`, headers `Authorization, Content-Type, Idempotency-Key`.
- **Common statuses:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `413 PAYLOAD_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `429 RATE_LIMITED`, `500 INTERNAL_ERROR`.
- **Slugs:** `^[a-z0-9]+(?:-[a-z0-9]+)*$`, 2–80 chars. URLs must be `http:` or `https:` (no credentials in URL).
- **Pagination:** `limit` 1–100 (default 20), `offset` ≥ 0.
- **Timestamps:** ISO-8601 UTC.

## Public endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | `{ data: { status: "ok", environment } }` — no secrets |
| GET | `/settings/public` | Allowlisted public settings with resolved media URLs (`logoUrl`, `indiaQrUrl`); payment methods only when enabled and present |
| GET | `/services` | Published services ordered by `sort_order`; each includes animation key, summary, media URL |
| GET | `/services/:slug` | Published service with full problems, solutions, capabilities, technologies, approach, FAQs, related published projects (summary DTOs); 404 otherwise |
| GET | `/projects?category=<slug>&type=<client\|personal\|internal_demo>&q=<term>&featured=<0\|1>&limit&offset` | Published projects; `type` filtered when supplied; search in title/short description/technologies |
| GET | `/projects/:slug` | Published project with gallery `[{ id, url, caption, altText, width, height }]` and linked services; 404 otherwise |
| GET | `/project-categories` | Categories that have at least one published project, ordered by name |
| GET | `/articles?category=<slug>&q=<term>&limit&offset` | Published articles; returns summary DTO without body |
| GET | `/articles/:slug` | Published article with Markdown body, category, cover, author, related published articles |
| GET | `/article-categories` | Categories with at least one published article |
| GET | `/team` | Published team members ordered by `sort_order` |
| GET | `/testimonials` | Published testimonials with `consent_confirmed=1` only |
| GET | `/media/:id/file` | Streams R2 object with stored content type, `X-Content-Type-Options: nosniff`, inline disposition, immutable cache. 302 to `${R2_PUBLIC_BASE_URL}/<key>` if configured. PDFs served inline; no SVG/HTML allowed |
| POST | `/enquiries` | Create enquiry (details below) |

### `POST /enquiries`

Headers: `Content-Type: application/json`, optional `Idempotency-Key: <uuid>` (body `submissionKey` also accepted; one is required).

Request body (exactly the eight form fields plus anti-spam metadata):

```json
{
  "fullName": "Asha Rao",
  "email": "asha@example.com",
  "country": "India",
  "serviceId": "svc-web-development",
  "projectDescription": "We need a new marketing site with a project enquiry workflow. (20–5000 chars)",
  "budgetRange": "₹50,000 – ₹1,50,000 / $600 – $1,800",
  "referenceLinks": "https://example.com/brief",
  "privacyConsent": true,
  "submissionKey": "uuid-v4",
  "website": "",
  "formStartedAt": 1766400000000,
  "turnstileToken": "optional"
}
```

`website` is a honeypot; `formStartedAt` is the client render timestamp (submissions under 2.5 s are rejected as `SPAM_SUSPECTED`). `referenceLinks` is optional; one URL per line or comma-separated, max 5 links, only http/https. `serviceId` must reference a currently published service. Budget must equal one of the shared bands; label stored as snapshot.

Responses:
- `201`: `{ data: { referenceCode, createdAt, notifications: { admin: "sent"|"failed"|"not_configured", client: "sent"|"failed"|"not_configured" } } }`
- `200` if the same `submissionKey` was already stored (idempotent replay; returns original reference and notifications recomputed? original stored statuses are stored in memory only for the request; replay returns `{ referenceCode, duplicate: true, notifications: { admin:"previously_processed", ... } }` — specifically the Worker reads activity and maps stored email outcomes, never claims a new send).
- `400 VALIDATION_ERROR` with field details; `400 SPAM_SUSPECTED`; `400 TURNSTILE_FAILED`; `429 RATE_LIMITED` (includes `Retry-After`); `409 DUPLICATE_ENQUIRY` only if a different key matches same email+description within 10 minutes (returns friendly message); `503` never for email failure — storing succeeded.

Stored first, emailed second. Activity rows record `email_admin`/`email_client` with `sent` + provider id, `failed` + error class, or `not_configured`. API never reports `sent` without a 2xx provider response containing an email id.

## User endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/me` | User | Verifies token; upserts user (`role='user'` for new users) and empty profile; updates `last_sign_in_at`; returns `{ id, email, displayName, role, profile: { displayName, bio, country }, configured? }`. Disabled account → 403 `ACCOUNT_DISABLED`. |
| PATCH | `/me/profile` | User | Body `{ displayName?, bio?, country? }` (limits: 80 / 600 / 80 chars). Returns updated profile. Cannot change role/email. |

## Admin endpoints (Owner only)

### Overview & audit

| Method | Path | Description |
| --- | --- | --- |
| GET | `/admin/overview` | `{ projects: { total, published, draft, archived }, enquiries: { new, pending, archived, total }, articles: { published, draft }, services: { published, total }, media: { total }, recentActivity: [audit entries], recentEnquiries: [summary] }` where `pending` = `new + in_review + contacted + in_progress` and non-archived |
| GET | `/admin/audit?entityType=&limit=&offset=` | Audit entries, newest first |

### Projects

| Method | Path | Description |
| --- | --- | --- |
| GET | `/admin/projects?status=&q=&limit=&offset` | All statuses |
| POST | `/admin/projects` | Create draft/published project (ProjectInput). Publishing sets `published_at` if null. Creates project_services links and audit |
| GET | `/admin/projects/:id` | Full project incl. media relations, categories, service ids |
| PATCH | `/admin/projects/:id` | Partial/Full update; `status` transitions: draft→published, published→draft (unpublish), *→archived, archived→draft/published. Audits `project.updated` plus specific `project.published`/`unpublished`/`archived` |
| DELETE | `/admin/projects/:id` | Only non-published; else `409 PUBLISHED_CONTENT` |
| GET/POST | `/admin/project-categories` | List all / create `{ name, slug? }` |
| PATCH/DELETE | `/admin/project-categories/:id` | Rename/reorder; delete only if no projects reference or `?force=1` (nulls links) |

Project input fields: `title*`, `slug*`, `categoryId`, `projectType*`, `shortDescription*` (≤240), `overview`, `problem`, `solution`, `approach`, `challenges`, `features[]`, `technologies[]`, `outcomes[]`, `coverMediaId`, `gallery: [{ mediaAssetId, caption? }]`, `videoUrl`, `liveUrl`, `repoUrl`, `seoTitle`, `seoDescription`, `status`, `featured`, `sortOrder`, `serviceIds[]`.

### Services

| Method | Path | Description |
| --- | --- | --- |
| GET | `/admin/services` | All services ordered by sort_order |
| POST | `/admin/services` | Create service (all content fields; animation key validated against known keys; slug unique) |
| PATCH | `/admin/services/reorder` | `{ ids: string[] }` must contain every existing service id exactly once; writes sort_order 10,20,… and audit |
| GET/PATCH/DELETE | `/admin/services/:id` | Read/update/delete (delete only non-published → else `409 PUBLISHED_CONTENT`) |
| PATCH | `/admin/services/:id/status` | Convenience `{ status }` with same transition rules |

Service input mirrors DB fields: `name*`, `slug*`, `tagline`, `summary*`, `intro*`, `problems: {title,body}[]`, `solutions`, `capabilities`, `technologies: string[]`, `approach: {title,body}[]`, `faqs: {question,answer}[]`, `animationKey*`, `heroImageMediaId`, `seoTitle`, `seoDescription`, `status`, `sortOrder`.

### Enquiries

| Method | Path | Description |
| --- | --- | --- |
| GET | `/admin/enquiries?status=&q=&archived=0\|1\|all&limit=&offset` | Search full name/email/country/reference/service name/description; excludes archived by default |
| GET | `/admin/enquiries/:id` | Full enquiry, notes[], activity[] (timeline incl. email attempts) |
| PATCH | `/admin/enquiries/:id` | `{ status?, archived? }`; status change appends activity; un/archive stamps `archived_at` |
| POST | `/admin/enquiries/:id/notes` | `{ body }` creates private note + activity |
| PATCH/DELETE | `/admin/enquiries/:id/notes/:noteId` | Edit/delete own/admin note (audited) |
| POST | `/admin/enquiries/:id/notifications` | `{ recipient: "admin"\|"client" }` retry email; returns truthful delivery result; appends activity |

Enquiry statuses: `new`, `in_review`, `contacted`, `in_progress`, `completed`, `rejected` (display labels New, In Review, Contacted, In Progress, Completed, Rejected).

### Insights

| Method | Path | Description |
| --- | --- | --- |
| GET | `/admin/articles?status=&q=&limit=&offset` | All statuses |
| POST | `/admin/articles` | Create; fields `title*`, `slug*`, `authorName*`, `categoryId`, `coverMediaId`, `summary*`, `bodyMarkdown*`, `seoTitle`, `seoDescription`, `status`, `publishedAt` |
| GET/PATCH/DELETE | `/admin/articles/:id` | Read/update/delete (delete only non-published) |
| GET/POST | `/admin/article-categories` | List / create `{ name, slug? }` |
| PATCH/DELETE | `/admin/article-categories/:id` | Update / delete |

### Team

`GET/POST /admin/team`; `GET/PATCH/DELETE /admin/team/:id`. Fields: `name*`, `role*`, `bio`, `skills[]`, `imageMediaId`, `socials: [{label,url}]`, `status`, `sortOrder`. Delete only non-published.

### Testimonials

`GET/POST /admin/testimonials`; `GET/PATCH/DELETE /admin/testimonials/:id`. Fields: `quote*`, `authorName*`, `authorRole`, `company`, `avatarMediaId`, `projectId`, `sourceUrl`, `consentConfirmed` (boolean), `status`, `sortOrder`. Publishing requires `consentConfirmed=true` (`400 VALIDATION_ERROR`). Delete only non-published.

### Media

| Method | Path | Description |
| --- | --- | --- |
| GET | `/admin/media?q=&category=&limit=&offset` | List metadata + `url`, usage counts (`usage: { published, drafts }`) |
| POST | `/admin/media` | `multipart/form-data`: `file` (required), `title`, `altText`, `category`, `tags` (comma-separated or JSON array). Max 5 MiB; types JPEG/PNG/WebP/GIF/PDF verified by magic bytes. Returns asset + url |
| GET | `/admin/media/:id` | Metadata + usage details `[{ type, id, title, status }]` |
| PATCH | `/admin/media/:id` | Update title, altText, category, tags |
| DELETE | `/admin/media/:id` | Safe delete; `409 MEDIA_IN_USE` with `details.references` when referenced by published content/live settings; removes R2 object then row |

### Settings

| Method | Path | Description |
| --- | --- | --- |
| GET | `/admin/settings` | Flat settings object for all known keys incl. `private.enquiryNotificationEmail`; never API keys |
| PATCH | `/admin/settings` | Partial object of known keys only; validates types/URLs/emails; logs changed key names (never values) to audit. Unknown keys → `400 VALIDATION_ERROR` |

## Shared status transition rules

Content statuses (`projects`, `services`, `articles`, `team_members`, `testimonials`): `draft → published | archived`; `published → draft | archived`; `archived → draft | published`. Same-status updates allowed (idempotent). Setting public entities to `published` sets `published_at` once; unpublishing keeps `published_at` unless explicit republish? On next publish if `published_at` null set; UI displays latest publication time.

## Type sharing

All request/response types and Zod schemas are exported from `packages/shared` (see `src/validation.ts`, `src/types.ts`) and imported by both `apps/worker` and `apps/web`. Tests import the same schemas to assert contract parity.
