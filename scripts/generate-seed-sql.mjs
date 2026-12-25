import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const services = JSON.parse(
  readFileSync(resolve(root, "packages/shared/data/services.json"), "utf8"),
);

const defaultSettings = {
  "branding.companyName": "[COMPANY_NAME]",
  "branding.tagline": "",
  "branding.logoMediaId": "",
  "seo.defaultTitle": "",
  "seo.defaultDescription": "",
  "contact.email": "",
  "contact.phone": "",
  "contact.socials": [],
  "payments.india.enabled": false,
  "payments.india.upiId": "",
  "payments.india.phonepeId": "",
  "payments.india.phonepeInstructions": "",
  "payments.india.paytmId": "",
  "payments.india.paytmInstructions": "",
  "payments.india.qrMediaId": "",
  "payments.international.enabled": false,
  "payments.international.paypalLink": "",
  "payments.international.paypalInstructions": "",
  "private.enquiryNotificationEmail": "",
};

const sqlString = (value) => `'${String(value).replaceAll("'", "''")}'`;
const json = (value) => sqlString(JSON.stringify(value));

const lines = [
  "-- Generated from packages/shared/data/services.json and default settings.",
  "-- Do not edit by hand; run `npm run seed:sql` after changing the source data.",
  "PRAGMA foreign_keys = ON;",
  "",
];

for (const service of services) {
  lines.push(
    `INSERT INTO services (id, slug, name, tagline, summary, intro, problems, solutions, capabilities, technologies, approach, faqs, animation_key, hero_image_media_id, seo_title, seo_description, status, sort_order, published_at, created_at, updated_at, created_by, updated_by)`,
    `VALUES (` +
      [
        sqlString(service.id),
        sqlString(service.slug),
        sqlString(service.name),
        sqlString(service.tagline),
        sqlString(service.summary),
        sqlString(service.intro),
        json(service.problems),
        json(service.solutions),
        json(service.capabilities),
        json(service.technologies),
        json(service.approach),
        json(service.faqs),
        sqlString(service.animationKey),
        "NULL",
        "''",
        "''",
        sqlString(service.status),
        String(service.sortOrder),
        "'2026-01-01T00:00:00.000Z'",
        "'2026-01-01T00:00:00.000Z'",
        "'2026-01-01T00:00:00.000Z'",
        "NULL",
        "NULL",
      ].join(", ") +
      `)`,
    "ON CONFLICT(id) DO UPDATE SET",
    "  slug = excluded.slug, name = excluded.name, tagline = excluded.tagline, summary = excluded.summary,",
    "  intro = excluded.intro, problems = excluded.problems, solutions = excluded.solutions,",
    "  capabilities = excluded.capabilities, technologies = excluded.technologies, approach = excluded.approach,",
    "  faqs = excluded.faqs, animation_key = excluded.animation_key, sort_order = excluded.sort_order,",
    "  status = excluded.status, updated_at = excluded.updated_at;",
    "",
  );
}

for (const [key, value] of Object.entries(defaultSettings)) {
  lines.push(
    `INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES (${sqlString(key)}, ${json(value)}, '2026-01-01T00:00:00.000Z', NULL) ON CONFLICT(key) DO NOTHING;`,
  );
}

const target = resolve(root, "apps/worker/migrations/0002_seed_services.sql");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, lines.join("\n") + "\n");
console.log(`Wrote ${services.length} services to ${target}`);
