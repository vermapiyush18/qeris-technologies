import type { Metadata } from "next";
import { getSiteOrigin, getSiteOriginOrLocal } from "./config";

interface PageMetadataOptions {
  title: string;
  /** Use an absolute title (for CMS SEO overrides that already include the brand). */
  absoluteTitle?: boolean;
  description?: string;
  path?: string;
  noIndex?: boolean;
  type?: "website" | "article";
  publishedTime?: string | null;
  modifiedTime?: string | null;
  images?: string[];
}

export function buildPageMetadata(options: PageMetadataOptions): Metadata {
  const origin = getSiteOrigin();
  const canonicalPath = options.path ?? "/";
  const canonical = origin ? `${origin}${canonicalPath === "/" ? "" : canonicalPath}` : undefined;
  const title: Metadata["title"] = options.absoluteTitle ? { absolute: options.title } : options.title;

  const openGraph: Metadata["openGraph"] = options.type === "article"
    ? {
        type: "article",
        title: options.title,
        description: options.description,
        url: canonical,
        siteName: undefined,
        publishedTime: options.publishedTime ?? undefined,
        modifiedTime: options.modifiedTime ?? undefined,
      }
    : {
        type: "website",
        title: options.title,
        description: options.description,
        url: canonical,
      };

  return {
    title,
    description: options.description,
    metadataBase: new URL(getSiteOriginOrLocal()),
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph,
    twitter: {
      card: "summary_large_image",
      title: options.title,
      description: options.description,
    },
    robots: options.noIndex ? { index: false, follow: false } : undefined,
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${getSiteOriginOrLocal()}${item.path}`,
    })),
  };
}

export function trimText(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}
