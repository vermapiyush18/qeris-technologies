import { ENQUIRY_RATE_LIMITS } from "@company/shared";
import type { Env } from "../env.js";
import { ApiError } from "../http/errors.js";

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return toHex(signature);
}

function clientIp(request: Request, env: Env): string {
  const cf = request.headers.get("CF-Connecting-IP")?.trim();
  if (cf) return cf;
  if (env.ENVIRONMENT !== "production") {
    const forwarded = request.headers.get("X-Forwarded-For");
    if (forwarded) {
      const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean);
      const last = parts[parts.length - 1];
      if (last) return last;
    }
    return "127.0.0.1";
  }
  return "unknown";
}

function rateLimitSalt(env: Env): string {
  const configured = (env.RATE_LIMIT_SALT ?? "").trim();
  if (configured) return configured;
  if (env.ENVIRONMENT === "production") {
    throw new ApiError(500, "CONFIGURATION_ERROR", "Rate limiting is not configured.");
  }
  return "local-development-rate-limit-salt-not-for-production";
}

export interface RateLimitOutcome {
  ipHash: string;
}

export async function consumeEnquiryRateLimit(
  request: Request,
  env: Env,
): Promise<RateLimitOutcome> {
  const salt = rateLimitSalt(env);
  const ipHash = await hmacHex(salt, `ip:${clientIp(request, env)}`);
  const nowSec = Math.floor(Date.now() / 1000);

  await env.DB.prepare("DELETE FROM rate_limits WHERE expires_at <= ?").bind(nowSec).run();

  for (const [bucket, config] of Object.entries(ENQUIRY_RATE_LIMITS)) {
    const expiresAt = nowSec + config.windowSeconds;
    const result = await env.DB.prepare(
      `INSERT INTO rate_limits (key_hash, bucket, window_started_at, count, expires_at)
       VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(key_hash, bucket) DO UPDATE SET
         window_started_at = CASE WHEN rate_limits.expires_at <= ? THEN ? ELSE rate_limits.window_started_at END,
         count = CASE WHEN rate_limits.expires_at <= ? THEN 1 ELSE rate_limits.count + 1 END,
         expires_at = CASE WHEN rate_limits.expires_at <= ? THEN ? ELSE rate_limits.expires_at END
       RETURNING count, expires_at`,
    )
      .bind(ipHash, bucket, nowSec, expiresAt, nowSec, nowSec, nowSec, nowSec, expiresAt)
      .all<{ count: number; expires_at: number }>();

    const row = result.results[0];
    if (row && row.count > config.limit) {
      const retryAfter = Math.max(1, row.expires_at - nowSec);
      throw new ApiError(
        429,
        "RATE_LIMITED",
        "Too many enquiries were sent from this connection. Try again later.",
        { retryAfterSeconds: retryAfter },
        { "Retry-After": String(retryAfter) },
      );
    }
  }

  return { ipHash };
}
