# Database Schema (Cloudflare D1 / SQLite)

All timestamps are ISO-8601 UTC strings written by the Worker. Primary keys are UUID v4 strings generated server-side. Booleans are `INTEGER` constrained to `(0,1)`. JSON arrays/objects are stored as TEXT with `json_valid(...)` checks where practical. Foreign keys are enabled and enforced by D1.

Migration files: `apps/worker/migrations/0001_initial.sql` (schema), `0002_seed_services.sql` (ten services + default settings, generated from `packages/shared/data/services.json`). Local-only demo content lives separately in `apps/worker/seed/dev_seed.sql` and is never applied by `db:migrate:local`.

## Relationship overview

```
users (1) ── (0..1) user_profiles
  │ 1
  ├──< audit_logs (actor, nullable)
  ├──< enquiry_notes / enquiry_activity (actor, nullable)
  └──< created/updated_by references on content (plain TEXT ids, no cascade)

project_categories 1 ──< projects >──< project_services >──< services
projects >──< project_media >──< media_assets
articles >── article_categories (nullable)
articles >── media_assets (cover, nullable)
team_members >── media_assets (image, nullable)
testimonials >── media_assets (avatar, nullable)
testimonials >── projects (optional relation)
services >── media_assets (hero_image, nullable)

enquiries >── enquiry_notes
enquiries >── enquiry_activity
enquiries >── services (nullable relation, snapshot name kept)

site_settings (key/value rows)
media_assets (referenced by cover/image/QR columns, join table, settings)
rate_limits (ephemeral hashed counters)
```

`services` has no separate `service_media` gallery: a single `hero_image_media_id` covers the service page and the animation occupies the hero visual. Adding a gallery later is a non-breaking migration; avoiding an empty join table now keeps the schema lean.

## Tables

### `users`
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | TEXT | PK |
| `firebase_uid` | TEXT | NOT NULL UNIQUE |
| `email` | TEXT | NOT NULL |
| `role` | TEXT | NOT NULL DEFAULT `'user'` CHECK IN (`'user'`,`'owner'`) |
| `status` | TEXT | NOT NULL DEFAULT `'active'` CHECK IN (`'active'`,`'disabled'`) |
| `created_at` / `updated_at` | TEXT | NOT NULL |
| `last_sign_in_at` | TEXT | NULL |

Indexes: `UNIQUE(firebase_uid)`, `UNIQUE INDEX idx_users_single_owner ON users(role) WHERE role = 'owner'` (enforces exactly one owner at most), `idx_users_email`.
Roles are never accepted from clients. New Firebase users are inserted with role `'user'`. Owner row is created only by `scripts/admin-provision.mjs` via Wrangler D1. Disabled users are rejected by `/me` and all protected routes even with a valid token.

### `user_profiles`
| Column | Type | Constraints |
| --- | --- | --- |
| `user_id` | TEXT | PK, FK → users(id) ON DELETE CASCADE |
| `display_name` | TEXT | NOT NULL DEFAULT `''` |
| `bio` | TEXT | NOT NULL DEFAULT `''` |
| `country` | TEXT | NOT NULL DEFAULT `''` |
| `created_at` / `updated_at` | TEXT | NOT NULL |

### `media_assets`
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | TEXT | PK |
| `object_key` | TEXT | NOT NULL UNIQUE |
| `filename` | TEXT | NOT NULL |
| `content_type` | TEXT | NOT NULL CHECK IN allowed MIME list |
| `size_bytes` | INTEGER | NOT NULL CHECK > 0 |
| `width` / `height` | INTEGER | NULL |
| `title` | TEXT | NOT NULL DEFAULT `''` |
| `alt_text` | TEXT | NOT NULL DEFAULT `''` |
| `category` | TEXT | NOT NULL DEFAULT `'general'` |
| `tags` | TEXT | NOT NULL DEFAULT `'[]'` CHECK json_valid |
| `created_by` | TEXT | NULL |
| `created_at` / `updated_at` | TEXT | NOT NULL |

Allowed content types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `application/pdf`. Indexes on `category`, `created_at`. File bytes live in R2 under `media/<yyyy>/<mm>/<uuid>.<ext>`; DB stores metadata only.

### `project_categories`
`id` PK, `name` UNIQUE NOT NULL, `slug` UNIQUE NOT NULL, `sort_order` INTEGER NOT NULL DEFAULT 0, `created_at`, `updated_at`.

### `projects`
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | TEXT | PK |
| `title` | TEXT | NOT NULL |
| `slug` | TEXT | NOT NULL UNIQUE |
| `category_id` | TEXT | NULL FK → project_categories(id) ON DELETE SET NULL |
| `project_type` | TEXT | NOT NULL CHECK IN (`'client'`,`'personal'`,`'internal_demo'`) |
| `short_description` | TEXT | NOT NULL |
| `overview` / `problem` / `solution` / `approach` / `challenges` | TEXT | NOT NULL DEFAULT `''` |
| `features` | TEXT | NOT NULL DEFAULT `'[]'` JSON array of strings |
| `technologies` | TEXT | NOT NULL DEFAULT `'[]'` JSON array of strings |
| `outcomes` | TEXT | NOT NULL DEFAULT `'[]'` JSON array of verified outcomes; empty until owner adds real ones |
| `cover_media_id` | TEXT | NULL FK → media_assets(id) ON DELETE SET NULL |
| `video_url` / `live_url` / `repo_url` | TEXT | NULL (validated http/https only) |
| `seo_title` / `seo_description` | TEXT | NOT NULL DEFAULT `''` |
| `status` | TEXT | NOT NULL DEFAULT `'draft'` CHECK IN (`'draft'`,`'published'`,`'archived'`) |
| `featured` | INTEGER | NOT NULL DEFAULT 0 CHECK IN (0,1) |
| `sort_order` | INTEGER | NOT NULL DEFAULT 0 |
| `published_at` | TEXT | NULL |
| `created_at` / `updated_at` | TEXT | NOT NULL |
| `created_by` / `updated_by` | TEXT | NULL |

Indexes: `slug`, `(status, published_at)`, `project_type`, `category_id`, `featured`. Public queries only `status='published'` and order by `featured DESC, sort_order ASC, published_at DESC`.

### `project_media`
Composite PK `(project_id, media_asset_id)`; both FKs ON DELETE CASCADE; `caption` TEXT DEFAULT `''`; `sort_order` INTEGER DEFAULT 0. Supports case-study gallery.

### `project_services` (join for related projects)
Composite PK `(project_id, service_id)`; both FKs ON DELETE CASCADE. Powers "related projects" on service detail pages using only published projects.

### `services`
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | TEXT | PK |
| `slug` | TEXT | NOT NULL UNIQUE |
| `name` | TEXT | NOT NULL |
| `tagline` | TEXT | NOT NULL DEFAULT `''` |
| `summary` | TEXT | NOT NULL |
| `intro` | TEXT | NOT NULL |
| `problems` | TEXT | NOT NULL DEFAULT `'[]'` JSON array `{title, body}` |
| `solutions` | TEXT | NOT NULL DEFAULT `'[]'` JSON array `{title, body}` |
| `capabilities` | TEXT | NOT NULL DEFAULT `'[]'` JSON array `{title, body}` |
| `technologies` | TEXT | NOT NULL DEFAULT `'[]'` JSON array strings |
| `approach` | TEXT | NOT NULL DEFAULT `'[]'` JSON array `{title, body}` |
| `faqs` | TEXT | NOT NULL DEFAULT `'[]'` JSON array `{question, answer}` |
| `animation_key` | TEXT | NOT NULL |
| `hero_image_media_id` | TEXT | NULL FK → media_assets(id) ON DELETE SET NULL |
| `seo_title` / `seo_description` | TEXT | NOT NULL DEFAULT `''` |
| `status` | TEXT | NOT NULL DEFAULT `'draft'` CHECK IN (`'draft'`,`'published'`,`'archived'`) |
| `sort_order` | INTEGER | NOT NULL DEFAULT 0 |
| `published_at` | TEXT | NULL |
| `created_at` / `updated_at` | TEXT | NOT NULL |
| `created_by` / `updated_by` | TEXT | NULL |

Indexes: `slug`, `(status, sort_order)`. The ten original services are seeded published in order with `animation_key` values matching `packages/shared/src/animations.ts`.

### `enquiries`
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | TEXT | PK |
| `reference_code` | TEXT | NOT NULL UNIQUE (e.g. `ENQ-20261222-7F3A`) |
| `full_name` | TEXT | NOT NULL |
| `email` | TEXT | NOT NULL |
| `country` | TEXT | NOT NULL |
| `service_id` | TEXT | NULL FK → services(id) ON DELETE SET NULL |
| `service_name` | TEXT | NOT NULL (snapshot) |
| `project_description` | TEXT | NOT NULL |
| `budget_range` | TEXT | NOT NULL (label snapshot, e.g. `₹50,000 – ₹1,50,000 / $600 – $1,800`) |
| `reference_links` | TEXT | NOT NULL DEFAULT `'[]'` (validated URL array) |
| `privacy_consent_at` | TEXT | NOT NULL |
| `status` | TEXT | NOT NULL DEFAULT `'new'` CHECK IN (`'new'`,`'in_review'`,`'contacted'`,`'in_progress'`,`'completed'`,`'rejected'`) |
| `submission_key` | TEXT | NOT NULL UNIQUE (idempotency key from client) |
| `ip_hash` | TEXT | NULL (HMAC-SHA-256, never raw IP) |
| `archived_at` | TEXT | NULL |
| `created_at` / `updated_at` | TEXT | NOT NULL |

Indexes: `(status, created_at)`, `(archived_at, created_at)`, `email`, `created_at`.

### `enquiry_notes`
`id` PK, `enquiry_id` FK → enquiries ON DELETE CASCADE, `author_user_id` TEXT NULL, `body` TEXT NOT NULL, `created_at`, `updated_at`. Private to admin; never exposed publicly. Index `(enquiry_id, created_at)`.

### `enquiry_activity`
`id` PK, `enquiry_id` FK → enquiries ON DELETE CASCADE, `type` CHECK IN (`'created'`,`'status_changed'`,`'note_added'`,`'email_admin'`,`'email_client'`,`'archived'`,`'unarchived'`), `summary` TEXT NOT NULL (no message body/tokens), `detail` TEXT NOT NULL DEFAULT `'{}'` (JSON: from/to status, provider id, error class), `actor_user_id` TEXT NULL, `created_at` NOT NULL. Index `(enquiry_id, created_at)`. Communication history is derived from `email_admin` / `email_client` entries.

### `article_categories`
`id` PK, `name` UNIQUE NOT NULL, `slug` UNIQUE NOT NULL, `sort_order` INTEGER DEFAULT 0, `created_at`, `updated_at`.

### `articles`
`id` PK, `title` NOT NULL, `slug` UNIQUE NOT NULL, `author_name` NOT NULL, `author_user_id` NULL, `category_id` NULL FK → article_categories ON DELETE SET NULL, `cover_media_id` NULL FK → media_assets ON DELETE SET NULL, `summary` NOT NULL, `body_markdown` NOT NULL, `seo_title`/`seo_description` DEFAULT `''`, `status` CHECK IN (`draft`,`published`,`archived`) DEFAULT `draft`, `published_at` NULL, `created_at`, `updated_at`, `created_by`, `updated_by`. Indexes: `slug`, `(status, published_at)`, `category_id`.

### `team_members`
`id` PK, `name` NOT NULL, `role` NOT NULL, `bio` NOT NULL DEFAULT `''`, `skills` JSON array DEFAULT `'[]'`, `image_media_id` NULL FK → media_assets ON DELETE SET NULL, `socials` JSON array `{label,url}` DEFAULT `'[]'` (validated http/https URLs only), `status` CHECK IN (`draft`,`published`,`archived`) DEFAULT `draft`, `sort_order` INTEGER DEFAULT 0, `created_at`, `updated_at`. Index `(status, sort_order)`.

### `testimonials`
`id` PK, `quote` NOT NULL, `author_name` NOT NULL, `author_role` DEFAULT `''`, `company` DEFAULT `''`, `avatar_media_id` NULL FK → media_assets ON DELETE SET NULL, `project_id` NULL FK → projects ON DELETE SET NULL, `source_url` NULL, `consent_confirmed` INTEGER NOT NULL DEFAULT 0 CHECK IN (0,1), `status` CHECK IN (`draft`,`published`,`archived`) DEFAULT `draft`, `sort_order` INTEGER DEFAULT 0, `created_at`, `updated_at`. Validation rejects `status='published'` unless `consent_confirmed=1`. Index `(status, sort_order)`.

### `site_settings`
`key` TEXT PK, `value` TEXT NOT NULL (JSON scalar/array/object), `updated_at` NOT NULL, `updated_by` NULL. Public API exposes only an allowlist of public keys; admin API returns all business keys plus private notification email (never secrets like API keys, which live only in Worker secrets).

Known keys and defaults:
- `branding.companyName`: `"[COMPANY_NAME]"` (public)
- `branding.tagline`: `""` (public; hidden when empty)
- `branding.logoMediaId`: `""` (public, media URL resolved)
- `seo.defaultTitle`: `""` (public)
- `seo.defaultDescription`: `""` (public)
- `contact.email`: `""` (public; hidden when empty)
- `contact.phone`: `""` (public; hidden when empty)
- `contact.socials`: `[]` `{label,url}` (public; validated URLs)
- `payments.india.enabled`: `false`, `payments.india.upiId`, `payments.india.phonepeId`, `payments.india.phonepeInstructions`, `payments.india.paytmId`, `payments.india.paytmInstructions`, `payments.india.qrMediaId` (public; empty instructions hidden)
- `payments.international.enabled`: `false`, `payments.international.paypalLink`, `payments.international.paypalInstructions` (public; hidden unless enabled + value)
- `private.enquiryNotificationEmail`: `""` (admin-only; never in public settings; audit logs record only that the key changed)

### `audit_logs`
`id` PK, `actor_user_id` NULL, `actor_email` NOT NULL DEFAULT `''`, `action` NOT NULL (e.g. `project.published`), `entity_type` NOT NULL, `entity_id` NULL, `summary` NOT NULL, `metadata` JSON DEFAULT `'{}'`, `created_at`. Indexes `(created_at)`, `(entity_type, entity_id)`. Metadata never contains tokens, passwords, secrets, full enquiry descriptions or note bodies; setting updates log key names only.

### `rate_limits`
Composite PK `(key_hash, bucket)`; `window_started_at` INTEGER (epoch seconds), `count` INTEGER, `expires_at` INTEGER. Used for enquiries (`enquiry:15m`: 5, `enquiry:24h`: 20). `key_hash` = HMAC-SHA-256(RATE_LIMIT_SALT, client IP). Rows older than `expires_at` are deleted opportunistically. No raw IP stored.

## Referential actions & safe media delete

- Content FKs from media columns use `ON DELETE SET NULL`; `project_media` cascades.
- Before deleting a media asset the Worker collects references from: published projects (cover + gallery), published services (hero image), published articles (cover), published team members (image), published testimonials (avatar), and live site settings (logo, payment QR). Any reference → `409 MEDIA_IN_USE` with typed references. Unpublished references are nulled via FK action (owner is warned in UI copy that draft covers may be cleared).
- Content rows: hard delete is blocked with `409 PUBLISHED_CONTENT` while status is `published`; owner must archive/unpublish first. Archived/draft rows may be deleted (audited).
- Deleting a service leaves `enquiries.service_id = NULL` while preserving `service_name` snapshot. Deleting a category nulls content category links.

## Migration discipline

- Never edit an applied migration in a deployed environment; add a new numbered SQL file.
- `0001_initial.sql` and `0002_seed_services.sql` are deterministic. Regenerate `0002` with `node scripts/generate-seed-sql.mjs` after editing `packages/shared/data/services.json`.
- Local: `npm run db:migrate:local`. Remote (owner-approved): `npm run db:migrate:remote`.
- Backup before remote changes: `wrangler d1 export DB --remote --output backup.sql`.
