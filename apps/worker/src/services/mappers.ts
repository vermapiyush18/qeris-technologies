import type {
  AnimationKey,
  Article,
  ArticleSummary,
  Enquiry,
  EnquiryActivity,
  EnquiryNote,
  EnquirySummary,
  FaqItem,
  MediaAsset,
  Project,
  ProjectDetail,
  ProjectGalleryItem,
  ProjectSummary,
  Service,
  ServiceDetail,
  ServiceSummary,
  SocialLink,
  TeamMember,
  Testimonial,
  TextBlock,
} from "@company/shared";
import type { Env } from "../env.js";
import { mediaUrl, parseJson, toBool } from "./utils.js";

export interface ServiceRow {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  intro: string;
  problems: string;
  solutions: string;
  capabilities: string;
  technologies: string;
  approach: string;
  faqs: string;
  animation_key: string;
  hero_image_media_id: string | null;
  hero_object_key?: string | null;
  seo_title: string;
  seo_description: string;
  status: string;
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export function mapServiceSummary(row: ServiceRow, env: Env): ServiceSummary {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    summary: row.summary,
    animationKey: row.animation_key as AnimationKey,
    heroImageMediaId: row.hero_image_media_id,
    heroImageUrl: mediaUrl(row.hero_image_media_id, row.hero_object_key, env),
    status: row.status as ServiceSummary["status"],
    sortOrder: row.sort_order,
    publishedAt: row.published_at,
  };
}

export function mapService(row: ServiceRow, env: Env): Service {
  return {
    ...mapServiceSummary(row, env),
    intro: row.intro,
    problems: parseJson<TextBlock[]>(row.problems, []),
    solutions: parseJson<TextBlock[]>(row.solutions, []),
    capabilities: parseJson<TextBlock[]>(row.capabilities, []),
    technologies: parseJson<string[]>(row.technologies, []),
    approach: parseJson<TextBlock[]>(row.approach, []),
    faqs: parseJson<FaqItem[]>(row.faqs, []),
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface ProjectRow {
  id: string;
  title: string;
  slug: string;
  category_id: string | null;
  category_name?: string | null;
  project_type: string;
  short_description: string;
  overview: string;
  problem: string;
  solution: string;
  approach: string;
  challenges: string;
  features: string;
  technologies: string;
  outcomes: string;
  cover_media_id: string | null;
  cover_object_key?: string | null;
  cover_alt_text?: string | null;
  video_url: string | null;
  live_url: string | null;
  repo_url: string | null;
  seo_title: string;
  seo_description: string;
  status: string;
  featured: number;
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export function mapProjectSummary(row: ProjectRow, env: Env): ProjectSummary {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    categoryId: row.category_id,
    categoryName: row.category_name ?? null,
    projectType: row.project_type as ProjectSummary["projectType"],
    shortDescription: row.short_description,
    coverMediaId: row.cover_media_id,
    coverUrl: mediaUrl(row.cover_media_id, row.cover_object_key, env),
    coverAltText: row.cover_alt_text ?? null,
    featured: toBool(row.featured),
    publishedAt: row.published_at,
    status: row.status as ProjectSummary["status"],
    sortOrder: row.sort_order,
    technologies: parseJson<string[]>(row.technologies, []),
  };
}

export function mapProject(row: ProjectRow, env: Env): Project {
  return {
    ...mapProjectSummary(row, env),
    overview: row.overview,
    problem: row.problem,
    solution: row.solution,
    approach: row.approach,
    challenges: row.challenges,
    features: parseJson<string[]>(row.features, []),
    outcomes: parseJson<string[]>(row.outcomes, []),
    videoUrl: row.video_url,
    liveUrl: row.live_url,
    repoUrl: row.repo_url,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface ArticleRow {
  id: string;
  title: string;
  slug: string;
  author_name: string;
  author_user_id: string | null;
  category_id: string | null;
  category_name?: string | null;
  cover_media_id: string | null;
  cover_object_key?: string | null;
  cover_alt_text?: string | null;
  summary: string;
  body_markdown: string;
  seo_title: string;
  seo_description: string;
  status: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export function mapArticleSummary(row: ArticleRow, env: Env): ArticleSummary {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    authorName: row.author_name,
    categoryId: row.category_id,
    categoryName: row.category_name ?? null,
    coverMediaId: row.cover_media_id,
    coverUrl: mediaUrl(row.cover_media_id, row.cover_object_key, env),
    coverAltText: row.cover_alt_text ?? null,
    summary: row.summary,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    status: row.status as ArticleSummary["status"],
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapArticle(row: ArticleRow, env: Env, related: ArticleSummary[] = []): Article {
  return {
    ...mapArticleSummary(row, env),
    bodyMarkdown: row.body_markdown,
    relatedArticles: related,
  };
}

export interface TeamRow {
  id: string;
  name: string;
  role: string;
  bio: string;
  skills: string;
  image_media_id: string | null;
  image_object_key?: string | null;
  image_alt_text?: string | null;
  socials: string;
  status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function mapTeamMember(row: TeamRow, env: Env): TeamMember {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    bio: row.bio,
    skills: parseJson<string[]>(row.skills, []),
    imageMediaId: row.image_media_id,
    imageUrl: mediaUrl(row.image_media_id, row.image_object_key, env),
    imageAltText: row.image_alt_text ?? null,
    socials: parseJson<SocialLink[]>(row.socials, []),
    status: row.status as TeamMember["status"],
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface TestimonialRow {
  id: string;
  quote: string;
  author_name: string;
  author_role: string;
  company: string;
  avatar_media_id: string | null;
  avatar_object_key?: string | null;
  avatar_alt_text?: string | null;
  project_id: string | null;
  source_url: string | null;
  consent_confirmed: number;
  status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function mapTestimonial(row: TestimonialRow, env: Env): Testimonial {
  return {
    id: row.id,
    quote: row.quote,
    authorName: row.author_name,
    authorRole: row.author_role,
    company: row.company,
    avatarMediaId: row.avatar_media_id,
    avatarUrl: mediaUrl(row.avatar_media_id, row.avatar_object_key, env),
    avatarAltText: row.avatar_alt_text ?? null,
    projectId: row.project_id,
    sourceUrl: row.source_url,
    consentConfirmed: toBool(row.consent_confirmed),
    status: row.status as Testimonial["status"],
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface EnquiryRow {
  id: string;
  reference_code: string;
  full_name: string;
  email: string;
  country: string;
  service_id: string | null;
  service_name: string;
  project_description: string;
  budget_range: string;
  reference_links: string;
  privacy_consent_at: string;
  status: string;
  submission_key: string;
  ip_hash: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export function mapEnquirySummary(row: EnquiryRow): EnquirySummary {
  return {
    id: row.id,
    referenceCode: row.reference_code,
    fullName: row.full_name,
    email: row.email,
    country: row.country,
    serviceId: row.service_id,
    serviceName: row.service_name,
    budgetRange: row.budget_range,
    status: row.status as EnquirySummary["status"],
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapEnquiry(row: EnquiryRow): Enquiry {
  return {
    ...mapEnquirySummary(row),
    projectDescription: row.project_description,
    referenceLinks: parseJson<string[]>(row.reference_links, []),
    privacyConsentAt: row.privacy_consent_at,
  };
}

export interface EnquiryNoteRow {
  id: string;
  enquiry_id: string;
  author_user_id: string | null;
  body: string;
  created_at: string;
  updated_at: string;
}

export function mapEnquiryNote(row: EnquiryNoteRow): EnquiryNote {
  return {
    id: row.id,
    enquiryId: row.enquiry_id,
    authorUserId: row.author_user_id,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface EnquiryActivityRow {
  id: string;
  enquiry_id: string;
  type: string;
  summary: string;
  detail: string;
  actor_user_id: string | null;
  created_at: string;
}

export function mapEnquiryActivity(row: EnquiryActivityRow): EnquiryActivity {
  return {
    id: row.id,
    enquiryId: row.enquiry_id,
    type: row.type as EnquiryActivity["type"],
    summary: row.summary,
    detail: parseJson<Record<string, unknown>>(row.detail, {}),
    actorUserId: row.actor_user_id,
    createdAt: row.created_at,
  };
}

export function mapGalleryRows(
  rows: Array<{ media_asset_id: string; caption: string; sort_order: number; id: string; object_key: string; alt_text: string; width: number | null; height: number | null }>,
  env: Env,
): Array<ProjectGalleryItem & { mediaAssetId: string; sortOrder: number }> {
  return rows.map((row) => ({
    id: row.id,
    mediaAssetId: row.media_asset_id,
    url: mediaUrl(row.id, row.object_key, env) ?? `/api/v1/media/${encodeURIComponent(row.id)}/file`,
    caption: row.caption,
    altText: row.alt_text,
    width: row.width,
    height: row.height,
    sortOrder: row.sort_order,
  }));
}

export function toMediaAsset(row: MediaAsset): MediaAsset {
  return row;
}

export type ProjectDetailWithAdmin = ProjectDetail & {
  gallery: Array<ProjectGalleryItem & { mediaAssetId: string; sortOrder: number }>;
};
