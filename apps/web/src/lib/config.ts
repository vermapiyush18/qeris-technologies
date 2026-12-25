function trimTrailingSlash(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

function normalizeUrl(value: string | undefined, fallback: string): string {
  const trimmed = trimTrailingSlash(value ?? "");
  if (!trimmed) return fallback;
  return trimmed;
}

/** Browser-visible Worker origin. */
export const PUBLIC_API_URL = normalizeUrl(process.env.NEXT_PUBLIC_API_URL, "http://localhost:8787");

/** Server-side Worker origin (can differ from the browser-facing origin). */
export const SERVER_API_URL =
  typeof window === "undefined"
    ? normalizeUrl(process.env.API_URL || process.env.NEXT_PUBLIC_API_URL, "http://localhost:8787")
    : PUBLIC_API_URL;

/** Optional Cloudflare Turnstile site key. Empty disables the widget only. */
export const TURNSTILE_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim();

export const FIREBASE_CONFIG = {
  apiKey: (process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "").trim(),
  authDomain: (process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "").trim(),
  projectId: (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "").trim(),
  appId: (process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "").trim(),
};

export const FIREBASE_CONFIGURED = Boolean(
  FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.authDomain &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.appId,
);

export const FIREBASE_AUTH_EMULATOR_URL = (
  process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL ?? ""
).trim();

/** Returns a validated http(s) site origin, or null when not configured. */
export function getSiteOrigin(): string | null {
  const raw = trimTrailingSlash(process.env.NEXT_PUBLIC_SITE_URL ?? "");
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/** Origin used for metadataBase, sitemap and robots; falls back to localhost. */
export function getSiteOriginOrLocal(): string {
  return getSiteOrigin() ?? "http://localhost:3000";
}

export function absoluteUrl(path: string): string {
  const origin = getSiteOriginOrLocal();
  if (!path) return origin;
  if (/^https?:\/\//i.test(path)) return path;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}
