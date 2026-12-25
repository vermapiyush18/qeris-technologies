import { requireOwner, requireSessionUser } from "./auth/guard.js";
import type { Env } from "./env.js";
import { ApiError, errorResponse } from "./http/errors.js";
import { Router, type RouteDefinition } from "./router.js";
import { coreAdminRoutes } from "./routes/admin/core.js";
import { enquiryAdminRoutes } from "./routes/admin/enquiries.js";
import { insightAdminRoutes } from "./routes/admin/insights.js";
import { mediaAdminRoutes } from "./routes/admin/media.js";
import { projectAdminRoutes } from "./routes/admin/projects.js";
import { serviceAdminRoutes } from "./routes/admin/services.js";
import { teamAdminRoutes } from "./routes/admin/team.js";
import { testimonialAdminRoutes } from "./routes/admin/testimonials.js";
import { enquiryRoutes } from "./routes/enquiries.js";
import { meRoutes } from "./routes/me.js";
import { publicRoutes } from "./routes/public.js";

const allRoutes: RouteDefinition[] = [
  ...publicRoutes,
  ...enquiryRoutes,
  ...meRoutes,
  ...coreAdminRoutes,
  ...enquiryAdminRoutes,
  ...projectAdminRoutes,
  ...serviceAdminRoutes,
  ...insightAdminRoutes,
  ...teamAdminRoutes,
  ...testimonialAdminRoutes,
  ...mediaAdminRoutes,
];

const router = new Router().addAll(allRoutes);

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
};

const ALLOWED_METHODS = "GET,POST,PATCH,DELETE,OPTIONS";
const ALLOWED_HEADERS = "Authorization, Content-Type, Idempotency-Key";

function allowedOrigins(env: Env): string[] {
  return (env.WEB_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("Origin");
  if (!origin) return {};
  const allowed = allowedOrigins(env);
  if (!allowed.includes(origin)) return { Vary: "Origin" };
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": ALLOWED_METHODS,
    "Access-Control-Allow-Headers": ALLOWED_HEADERS,
    "Access-Control-Expose-Headers": "X-Request-Id, Retry-After",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function finalize(
  response: Response,
  request: Request,
  env: Env,
  requestId: string,
): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  if (!headers.has("X-Request-Id")) headers.set("X-Request-Id", requestId);
  const cors = corsHeaders(request, env);
  for (const [key, value] of Object.entries(cors)) {
    if (key === "Vary" && headers.has("Vary")) {
      const existing = headers.get("Vary") ?? "";
      if (!existing.toLowerCase().split(",").map((v) => v.trim()).includes("origin")) {
        headers.set("Vary", `${existing}, Origin`);
      }
    } else {
      headers.set(key, value);
    }
  }
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "no-store");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function isMutation(method: string): boolean {
  return !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());
}

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const requestId = crypto.randomUUID();
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  try {
    const origin = request.headers.get("Origin");
    const allowed = allowedOrigins(env);
    const originRejected = Boolean(origin) && !allowed.includes(origin!);

    if (method === "OPTIONS") {
      if (originRejected) {
        return finalize(
          errorResponse(
            new ApiError(403, "ORIGIN_NOT_ALLOWED", "This origin is not allowed to call the API."),
            requestId,
          ),
          request,
          env,
          requestId,
        );
      }
      return finalize(new Response(null, { status: 204 }), request, env, requestId);
    }

    if (originRejected && isMutation(method)) {
      return finalize(
        errorResponse(
          new ApiError(403, "ORIGIN_NOT_ALLOWED", "This origin is not allowed to change data."),
          requestId,
        ),
        request,
        env,
        requestId,
      );
    }

    const match = router.match(method, url.pathname);
    if (!match) {
      const knownPath = router.hasPath(url.pathname);
      const error = knownPath
        ? new ApiError(405, "METHOD_NOT_ALLOWED", "This method is not allowed for this endpoint.")
        : new ApiError(404, "NOT_FOUND", "Endpoint not found.");
      return finalize(errorResponse(error, requestId), request, env, requestId);
    }

    const { route, params } = match;
    let user: import("./env.js").UserRow | undefined;
    let profile: import("./env.js").ProfileRow | undefined;

    if (route.auth === "user") {
      const session = await requireSessionUser(request, env);
      user = session.user;
      profile = session.profile;
    } else if (route.auth === "owner") {
      user = await requireOwner(request, env);
    }

    const response = await route.handler({
      request,
      env,
      params,
      url,
      requestId,
      ...(user ? { user } : {}),
      ...(profile ? { profile } : {}),
    });
    return finalize(response, request, env, requestId);
  } catch (error) {
    if (error instanceof ApiError) {
      return finalize(errorResponse(error, requestId), request, env, requestId);
    }
    console.error(`Unhandled error [${requestId}]:`, error instanceof Error ? error.message : "unknown");
    return finalize(
      errorResponse(
        new ApiError(500, "INTERNAL_ERROR", "Something went wrong. Try again."),
        requestId,
      ),
      request,
      env,
      requestId,
    );
  }
}

export default {
  fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    return handleRequest(request, env);
  },
} satisfies ExportedHandler<Env>;
