import type {
  Article,
  ArticleCategory,
  ArticleSummary,
  ProjectCategory,
  ProjectDetail,
  ProjectSummary,
  PublicSettings,
  ServiceDetail,
  ServiceSummary,
  TeamMember,
  Testimonial,
} from "@company/shared";
import { SERVER_API_URL } from "./config";
import { FALLBACK_PUBLIC_SETTINGS } from "./defaults";
import type { PaginationMeta } from "./api";

export type ServerResult<T> =
  | { ok: true; data: T; meta?: PaginationMeta; unavailable?: false }
  | { ok: false; error: string; unavailable: true };

const DEFAULT_REVALIDATE_SECONDS = 60;

async function publicFetch<T>(
  path: string,
  options: { revalidate?: number } = {},
): Promise<ServerResult<T>> {
  try {
    const response = await fetch(`${SERVER_API_URL}/api/v1${path}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: options.revalidate ?? DEFAULT_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) {
      return { ok: false, error: `The server answered with ${response.status}.`, unavailable: true };
    }
    const payload = (await response.json()) as { data?: T; meta?: PaginationMeta } | null;
    if (!payload || typeof payload !== "object" || !("data" in payload)) {
      return { ok: false, error: "The server returned an unexpected response.", unavailable: true };
    }
    const result: ServerResult<T> = { ok: true, data: payload.data as T };
    if (payload.meta) result.meta = payload.meta;
    return result;
  } catch {
    return { ok: false, error: "The server is temporarily unavailable.", unavailable: true };
  }
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : "";
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const result = await publicFetch<PublicSettings>("/settings/public", { revalidate: 60 });
  return result.ok ? result.data : FALLBACK_PUBLIC_SETTINGS;
}

export function getServices(): Promise<ServerResult<ServiceSummary[]>> {
  return publicFetch<ServiceSummary[]>("/services");
}

export function getService(slug: string): Promise<ServerResult<ServiceDetail>> {
  return publicFetch<ServiceDetail>(`/services/${encodeURIComponent(slug)}`);
}

export interface ProjectQuery {
  category?: string;
  type?: string;
  q?: string;
  featured?: "0" | "1";
  limit?: number;
  offset?: number;
}

export function getProjects(params: ProjectQuery = {}): Promise<ServerResult<ProjectSummary[]>> {
  return publicFetch<ProjectSummary[]>(`/projects${query({ ...params })}`);
}

export function getProject(slug: string): Promise<ServerResult<ProjectDetail>> {
  return publicFetch<ProjectDetail>(`/projects/${encodeURIComponent(slug)}`);
}

export function getProjectCategories(): Promise<ServerResult<ProjectCategory[]>> {
  return publicFetch<ProjectCategory[]>("/project-categories");
}

export interface ArticleQuery {
  category?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

export function getArticles(params: ArticleQuery = {}): Promise<ServerResult<ArticleSummary[]>> {
  return publicFetch<ArticleSummary[]>(`/articles${query({ ...params })}`);
}

export function getArticle(slug: string): Promise<ServerResult<Article>> {
  return publicFetch<Article>(`/articles/${encodeURIComponent(slug)}`);
}

export function getArticleCategories(): Promise<ServerResult<ArticleCategory[]>> {
  return publicFetch<ArticleCategory[]>("/article-categories");
}

export function getTeam(): Promise<ServerResult<TeamMember[]>> {
  return publicFetch<TeamMember[]>("/team");
}

export function getTestimonials(): Promise<ServerResult<Testimonial[]>> {
  return publicFetch<Testimonial[]>("/testimonials");
}
