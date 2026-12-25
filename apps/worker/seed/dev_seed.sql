-- Local development seed only. Never run against production without review.
-- One clearly labelled internal demonstration project exercises the work pages.
-- It contains no client claims, testimonials or performance results.
PRAGMA foreign_keys = ON;

INSERT OR IGNORE INTO projects (
  id, title, slug, category_id, project_type, short_description,
  overview, problem, solution, approach, challenges, features, technologies, outcomes,
  cover_media_id, video_url, live_url, repo_url, seo_title, seo_description,
  status, featured, sort_order, published_at, created_at, updated_at, created_by, updated_by
) VALUES (
  'proj-internal-demo-001',
  'Internal demo: service animation study',
  'internal-demo-animation-study',
  NULL,
  'internal_demo',
  'An internal demonstration built for this website to show how the animated service scenes and case-study layout work. No client work or results are represented.',
  'This project is an internal demonstration built specifically for this website. It exists so the work index and case-study templates can be reviewed locally before real projects are published.',
  'An early build of the site needs a case-study layout that can show a project record without inventing client work, quotes or performance numbers.',
  'Ten original service animations were specified and implemented with static posters, reduced-motion fallbacks and a shared canvas lifecycle. One internal demo record links to them so the work pages are functional in local development.',
  'Each scene was written against a service-specific brief in docs/ANIMATIONS.md. Posters are generated from deterministic frames and the interactive scenes mount only when motion and viewport conditions allow.',
  'Keeping the demonstration honest requires clear internal labelling and leaving outcomes empty. The record is typed internal_demo, contains no outcomes and must be replaced or supplemented by real projects before launch.',
  '["One animation per service, each depicting its actual subject","Static posters with accessible text alternatives","Reduced-motion and mobile fallbacks","Internal demo disclosure shown on the work index and case study"]',
  '["TypeScript","Next.js","React","Canvas 2D","Three.js","Cloudflare Workers"]',
  '[]',
  NULL, NULL, NULL, NULL, '', '',
  'published', 1, 0, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', NULL, NULL
);

INSERT OR IGNORE INTO project_services (project_id, service_id)
SELECT 'proj-internal-demo-001', id FROM services;
