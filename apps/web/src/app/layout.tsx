import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { DEFAULT_COMPANY_NAME } from "@company/shared";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { BrandDefs } from "@/components/site/BrandMark";
import { getPublicSettings } from "@/lib/server-api";
import { getSiteOriginOrLocal } from "@/lib/config";
import { displayBrandName } from "@/lib/brand";
import "./globals.css";
import "./qeris.css";
import "./precision.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
  themeColor: "#F2EEE4",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const brand = displayBrandName(settings.branding.companyName || DEFAULT_COMPANY_NAME);
  const title =
    settings.seo.defaultTitle && !settings.seo.defaultTitle.includes("[COMPANY_NAME]")
      ? settings.seo.defaultTitle
      : `${brand} — Precision in motion`;
  const description =
    settings.seo.defaultDescription ||
    "QERIS Technologies is an independent digital technology company. We design and build intelligent digital experiences, products and technology that move businesses forward.";
  return {
    metadataBase: new URL(getSiteOriginOrLocal()),
    title: {
      default: title,
      template: `%s · ${brand}`,
    },
    description,
    applicationName: brand,
    icons: {
      icon: [
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
        { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    },
    openGraph: {
      type: "website",
      title,
      description,
      siteName: brand,
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: `${brand} — Engineering the next dimension of digital` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.png"],
    },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light">
      <body>
        <BrandDefs />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
