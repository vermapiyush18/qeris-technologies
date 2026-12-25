import type { MetadataRoute } from "next";
import {
  getArticles,
  getProjects,
  getServices,
} from "@/lib/server-api";
import { canonicalServiceSummaries } from "@/lib/canonical";
import { getSiteOriginOrLocal } from "@/lib/config";

const PAGE_SIZE = 100;
const MAX_PAGES = 20;

async function collectPages<T extends { slug: string; updatedAt?: string; publishedAt?: string | null }>(
  fetchPage: (limit: number, offset: number) => Promise<{
    ok: boolean;
    data?: T[];
    meta?: { total: number };
  }>,
): Promise<T[]> {
  const items: T[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result = await fetchPage(PAGE_SIZE, page * PAGE_SIZE);
    if (!result.ok || !result.data) break;
    items.push(...result.data);
    const total = result.meta?.total ?? result.data.length;
    if (result.data.length < PAGE_SIZE || items.length >= total) break;
  }
  return items;
}

function entry(
  origin: string,
  path: string,
  lastModified?: string | null,
  priority = 0.5,
): MetadataRoute.Sitemap[number] {
  const parsed = lastModified ? new Date(lastModified) : null;
  return {
    url: `${origin}${path}`,
    ...(parsed && !Number.isNaN(parsed.getTime()) ? { lastModified: parsed } : {}),
    priority,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOriginOrLocal();
  const entries: MetadataRoute.Sitemap = [
    entry(origin, "/", undefined, 1),
    entry(origin, "/services", undefined, 0.9),
    entry(origin, "/work", undefined, 0.8),
    entry(origin, "/about", undefined, 0.6),
    entry(origin, "/team", undefined, 0.5),
    entry(origin, "/insights", undefined, 0.7),
    entry(origin, "/contact", undefined, 0.8),
    entry(origin, "/privacy", undefined, 0.2),
    entry(origin, "/terms", undefined, 0.2),
  ];

  const [servicesResult, projects, articles] = await Promise.all([
    getServices(),
    collectPages((limit, offset) => getProjects({ limit, offset })),
    collectPages((limit, offset) => getArticles({ limit, offset })),
  ]);

  const services = servicesResult.ok ? servicesResult.data : canonicalServiceSummaries();
  for (const service of services) {
    entries.push(entry(origin, `/services/${service.slug}`, service.publishedAt, 0.8));
  }
  for (const project of projects) {
    entries.push(entry(origin, `/work/${project.slug}`, project.publishedAt, 0.6));
  }
  for (const article of articles) {
    entries.push(entry(origin, `/insights/${article.slug}`, article.publishedAt ?? article.updatedAt, 0.5));
  }
  return entries;
}
