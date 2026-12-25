import type {
  Article,
  ArticleSummary,
  ProjectDetail,
  ProjectSummary,
  PublicSettings,
  ServiceDetail,
  ServiceSummary,
} from "@company/shared";
import { canonicalServiceDetail, canonicalServiceSummaries } from "./canonical";
import {
  getArticle,
  getArticles,
  getProject,
  getProjects,
  getPublicSettings,
  getService,
  getServices,
} from "./server-api";
import type { ServerResult } from "./server-api";

/** Canonical ten-service list is used only when the Worker is unreachable. */
export async function loadServices(): Promise<ServiceSummary[]> {
  const result = await getServices();
  return result.ok ? result.data : canonicalServiceSummaries();
}

export type ServiceLookup =
  | { state: "ok"; service: ServiceDetail; source: "api" | "canonical" }
  | { state: "not_found" }
  | { state: "unavailable" };

export async function loadService(slug: string): Promise<ServiceLookup> {
  const result = await getService(slug);
  if (result.ok) return { state: "ok", service: result.data, source: "api" };
  const fallback = canonicalServiceDetail(slug);
  if (fallback) return { state: "ok", service: fallback, source: "canonical" };
  // If the canonical slug is unknown, distinguish a real 404 from an outage.
  if (result.error.includes("404")) return { state: "not_found" };
  return { state: "unavailable" };
}

export async function loadSettings(): Promise<PublicSettings> {
  return getPublicSettings();
}

export interface ProjectListResult {
  state: "ok" | "unavailable";
  projects: ProjectSummary[];
  total: number;
  error?: string;
}

export async function loadProjects(params: {
  category?: string;
  type?: string;
  q?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<ProjectListResult> {
  const result = await getProjects(params);
  if (!result.ok) return { state: "unavailable", projects: [], total: 0, error: result.error };
  return {
    state: "ok",
    projects: result.data,
    total: result.meta?.total ?? result.data.length,
  };
}

export type ProjectLookup =
  | { state: "ok"; project: ProjectDetail }
  | { state: "not_found" }
  | { state: "unavailable"; error: string };

export async function loadProject(slug: string): Promise<ProjectLookup> {
  const result = await getProject(slug);
  if (result.ok) return { state: "ok", project: result.data };
  if (result.error.includes("404")) return { state: "not_found" };
  return { state: "unavailable", error: result.error };
}

export interface ArticleListResult {
  state: "ok" | "unavailable";
  articles: ArticleSummary[];
  total: number;
  error?: string;
}

export async function loadArticles(params: {
  category?: string;
  q?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<ArticleListResult> {
  const result = await getArticles(params);
  if (!result.ok) return { state: "unavailable", articles: [], total: 0, error: result.error };
  return {
    state: "ok",
    articles: result.data,
    total: result.meta?.total ?? result.data.length,
  };
}

export type ArticleLookup =
  | { state: "ok"; article: Article }
  | { state: "not_found" }
  | { state: "unavailable"; error: string };

export async function loadArticle(slug: string): Promise<ArticleLookup> {
  const result = await getArticle(slug);
  if (result.ok) return { state: "ok", article: result.data };
  if (result.error.includes("404")) return { state: "not_found" };
  return { state: "unavailable", error: result.error };
}

export type { ServerResult };
