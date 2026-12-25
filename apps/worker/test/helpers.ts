import { env, SELF } from "cloudflare:test";
import { SignJWT, importJWK, type JWK } from "jose";
import { DEFAULT_SETTINGS } from "@company/shared";
import { TEST_PRIVATE_JWK } from "./fixtures/test-jwks.js";
import type { Env } from "../src/env.js";

export const API_ORIGIN = "https://api.example.test";
export const WEB_ORIGIN = "http://localhost:3000";
export const TEST_PROJECT_ID = "demo-test-project";

export const testEnv = env as unknown as Env;

let signingKey: Promise<CryptoKey> | null = null;
function getSigningKey(): Promise<CryptoKey> {
  signingKey ??= importJWK(TEST_PRIVATE_JWK as JWK, "RS256") as Promise<CryptoKey>;
  return signingKey;
}

export interface TokenOptions {
  uid?: string;
  email?: string;
  expiresIn?: number;
  issuedAt?: number;
  authTime?: number;
  issuer?: string;
  audience?: string;
}

export async function signTestToken(options: TokenOptions = {}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const issuedAt = options.issuedAt ?? now;
  const authTime = options.authTime ?? now;
  const key = await getSigningKey();
  return new SignJWT({
    email: options.email ?? "visitor@example.test",
    auth_time: authTime,
  })
    .setProtectedHeader({ alg: "RS256", kid: "test-key-1", typ: "JWT" })
    .setSubject(options.uid ?? "visitor-uid")
    .setIssuer(options.issuer ?? `https://securetoken.google.com/${TEST_PROJECT_ID}`)
    .setAudience(options.audience ?? TEST_PROJECT_ID)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + (options.expiresIn ?? 3600))
    .sign(key);
}

export interface ApiFetchOptions {
  method?: string;
  body?: unknown;
  token?: string;
  headers?: Record<string, string>;
  origin?: string;
}

export async function apiFetch(path: string, options: ApiFetchOptions = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (typeof options.body === "string") {
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);
  if (options.origin) headers.set("Origin", options.origin);
  return SELF.fetch(
    new Request(`${API_ORIGIN}${path}`, {
      method: options.method ?? "GET",
      headers,
      ...(body !== undefined ? { body } : {}),
    }),
  );
}

export async function readJson<T = unknown>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

export async function provisionOwner(
  options: { uid?: string; email?: string; id?: string } = {},
): Promise<{ id: string; uid: string; email: string }> {
  const id = options.id ?? "owner-user-1";
  const uid = options.uid ?? "owner-uid-1";
  const email = options.email ?? "owner@example.test";
  const now = new Date().toISOString();
  await testEnv.DB.prepare(
    `INSERT INTO users (id, firebase_uid, email, role, status, created_at, updated_at, last_sign_in_at)
     VALUES (?, ?, ?, 'owner', 'active', ?, ?, ?)`,
  )
    .bind(id, uid, email, now, now, now)
    .run();
  return { id, uid, email };
}

export async function ownerToken(): Promise<{ token: string; id: string; uid: string; email: string }> {
  const owner = await provisionOwner();
  const token = await signTestToken({ uid: owner.uid, email: owner.email });
  return { token, ...owner };
}

export async function resetData(): Promise<void> {
  const statements = [
    "DELETE FROM rate_limits",
    "DELETE FROM audit_logs",
    "DELETE FROM enquiry_activity",
    "DELETE FROM enquiry_notes",
    "DELETE FROM enquiries",
    "DELETE FROM project_media",
    "DELETE FROM project_services",
    "DELETE FROM projects",
    "DELETE FROM project_categories",
    "DELETE FROM articles",
    "DELETE FROM article_categories",
    "DELETE FROM team_members",
    "DELETE FROM testimonials",
    "DELETE FROM users",
    "DELETE FROM user_profiles",
    "DELETE FROM media_assets",
    "DELETE FROM services WHERE id NOT IN ('svc-ai-machine-learning','svc-web-development','svc-mobile-app-development','svc-custom-software-development','svc-workflow-automation','svc-ecommerce-development','svc-data-analytics-bi','svc-ui-ux-design','svc-branding-identity','svc-api-cloud-integration')",
    "UPDATE services SET status = 'published'",
    "UPDATE services SET sort_order = 10 WHERE id = 'svc-ai-machine-learning'",
    "UPDATE services SET sort_order = 20 WHERE id = 'svc-web-development'",
    "UPDATE services SET sort_order = 30 WHERE id = 'svc-mobile-app-development'",
    "UPDATE services SET sort_order = 40 WHERE id = 'svc-custom-software-development'",
    "UPDATE services SET sort_order = 50 WHERE id = 'svc-workflow-automation'",
    "UPDATE services SET sort_order = 60 WHERE id = 'svc-ecommerce-development'",
    "UPDATE services SET sort_order = 70 WHERE id = 'svc-data-analytics-bi'",
    "UPDATE services SET sort_order = 80 WHERE id = 'svc-ui-ux-design'",
    "UPDATE services SET sort_order = 90 WHERE id = 'svc-branding-identity'",
    "UPDATE services SET sort_order = 100 WHERE id = 'svc-api-cloud-integration'",
    "DELETE FROM site_settings",
  ];
  await testEnv.DB.batch(statements.map((sql) => testEnv.DB.prepare(sql)));
  const now = "2026-01-01T00:00:00.000Z";
  await testEnv.DB.batch(
    Object.entries(DEFAULT_SETTINGS).map(([key, value]) =>
      testEnv.DB.prepare(
        "INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, NULL)",
      ).bind(key, JSON.stringify(value), now),
    ),
  );
}

export const VALID_ENQUIRY = {
  fullName: "Asha Rao",
  email: "asha@example.test",
  country: "India",
  serviceId: "svc-web-development",
  projectDescription: "We need a marketing site with a clear enquiry workflow and an editing dashboard.",
  budgetRange: "₹50,000 – ₹1,50,000 / $600 – $1,800",
  referenceLinks: "https://example.test/brief",
  privacyConsent: true,
};

export function validEnquiry(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    ...VALID_ENQUIRY,
    formStartedAt: Date.now() - 10_000,
    submissionKey: `sub-${crypto.randomUUID()}`,
    website: "",
    ...overrides,
  };
}
