import {
  createLocalJWKSet,
  createRemoteJWKSet,
  jwtVerify,
  type JSONWebKeySet,
  type JWTVerifyGetKey,
} from "jose";
import type { Env } from "../env.js";
import { ApiError } from "../http/errors.js";

const FIREBASE_JWKS_URL = new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
);

const remoteJwks: JWTVerifyGetKey = createRemoteJWKSet(FIREBASE_JWKS_URL);

export interface FirebaseClaims {
  uid: string;
  email?: string;
  name?: string;
}

let cachedLocalJwks: { source: string; jwks: JWTVerifyGetKey } | null = null;

function getJwks(env: Env): JWTVerifyGetKey {
  if (env.ENVIRONMENT === "test" && env.FIREBASE_JWKS_JSON) {
    if (cachedLocalJwks?.source === env.FIREBASE_JWKS_JSON) return cachedLocalJwks.jwks;
    let parsed: JSONWebKeySet;
    try {
      parsed = JSON.parse(env.FIREBASE_JWKS_JSON) as JSONWebKeySet;
    } catch {
      throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Test signing keys are malformed.");
    }
    if (!Array.isArray(parsed.keys) || parsed.keys.length === 0) {
      throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Test signing keys are missing.");
    }
    const jwks = createLocalJWKSet(parsed);
    cachedLocalJwks = { source: env.FIREBASE_JWKS_JSON, jwks };
    return jwks;
  }
  return remoteJwks;
}

export function extractBearerToken(request: Request): string {
  const header = request.headers.get("Authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  if (!match?.[1]) {
    throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
  }
  return match[1];
}

export async function verifyFirebaseToken(
  token: string,
  env: Env,
): Promise<FirebaseClaims> {
  const projectId = (env.FIREBASE_PROJECT_ID ?? "").trim();
  if (!projectId) {
    throw new ApiError(
      503,
      "AUTH_NOT_CONFIGURED",
      "Sign-in is not configured on this server.",
    );
  }
  const jwks = getJwks(env);
  let payload: Record<string, unknown>;
  try {
    const verified = await jwtVerify(token, jwks, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      clockTolerance: 5,
    });
    payload = verified.payload as Record<string, unknown>;
  } catch {
    throw new ApiError(
      401,
      "UNAUTHENTICATED",
      "Your sign-in token is invalid or has expired.",
    );
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const uid = payload.sub;
  if (
    typeof uid !== "string" ||
    uid.length === 0 ||
    uid.length > 128 ||
    typeof payload.exp !== "number" ||
    typeof payload.iat !== "number" ||
    typeof payload.auth_time !== "number" ||
    payload.iat > nowSeconds + 60 ||
    payload.auth_time > nowSeconds + 60
  ) {
    throw new ApiError(401, "UNAUTHENTICATED", "Your sign-in token is missing required claims.");
  }

  return {
    uid,
    ...(typeof payload.email === "string" ? { email: payload.email } : {}),
    ...(typeof payload.name === "string" ? { name: payload.name } : {}),
  };
}

export async function verifyRequestToken(
  request: Request,
  env: Env,
): Promise<FirebaseClaims> {
  return verifyFirebaseToken(extractBearerToken(request), env);
}
