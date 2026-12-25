import type { MetadataRoute } from "next";
import { getSiteOriginOrLocal } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOriginOrLocal();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/account", "/sign-in", "/api/"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: new URL(origin).host,
  };
}
