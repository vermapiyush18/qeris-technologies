import type { Service, ServiceDetail, ServiceSummary } from "@company/shared";
import rawServices from "@company/shared/data/services.json";
import { isAnimationKey } from "@company/shared";

interface CanonicalServiceSource {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  intro: string;
  problems: Array<{ title: string; body: string }>;
  solutions: Array<{ title: string; body: string }>;
  capabilities: Array<{ title: string; body: string }>;
  technologies: string[];
  approach: Array<{ title: string; body: string }>;
  faqs: Array<{ question: string; answer: string }>;
  animationKey: string;
  sortOrder: number;
  status: string;
}

const source = rawServices as CanonicalServiceSource[];

/**
 * Build-time fallback mirror of the canonical ten services. Used only when the
 * Worker API is unreachable so service pages stay available and indexable.
 */
export const CANONICAL_SERVICES: Service[] = source
  .flatMap((item): Service[] => {
    const animationKey = item.animationKey;
    if (item.status !== "published" || !isAnimationKey(animationKey)) return [];
    return [
      {
        id: item.id,
        slug: item.slug,
        name: item.name,
        tagline: item.tagline,
        summary: item.summary,
        intro: item.intro,
        problems: item.problems,
        solutions: item.solutions,
        capabilities: item.capabilities,
        technologies: item.technologies,
        approach: item.approach,
        faqs: item.faqs,
        animationKey,
        heroImageMediaId: null,
        heroImageUrl: null,
        seoTitle: "",
        seoDescription: "",
        status: "published",
        sortOrder: item.sortOrder,
        publishedAt: null,
        createdAt: "",
        updatedAt: "",
      },
    ];
  })
  .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

export function canonicalServiceSummaries(): ServiceSummary[] {
  return CANONICAL_SERVICES.map(
    ({
      intro: _intro,
      problems: _problems,
      solutions: _solutions,
      capabilities: _capabilities,
      technologies: _technologies,
      approach: _approach,
      faqs: _faqs,
      seoTitle: _seoTitle,
      seoDescription: _seoDescription,
      createdAt: _createdAt,
      updatedAt: _updatedAt,
      ...summary
    }) => summary,
  );
}

export function canonicalServiceDetail(slug: string): ServiceDetail | null {
  const service = CANONICAL_SERVICES.find((item) => item.slug === slug);
  if (!service) return null;
  return { ...service, relatedProjects: [] };
}
