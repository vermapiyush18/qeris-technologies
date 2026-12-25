import { ApiError } from "./http/errors.js";

export type RouteHandler = (ctx: RouteContext) => Promise<Response> | Response;

export interface RouteContext {
  request: Request;
  env: import("./env.js").Env;
  params: Record<string, string>;
  url: URL;
  requestId: string;
  user?: import("./env.js").UserRow;
  profile?: import("./env.js").ProfileRow;
}

export interface RouteDefinition {
  method: "GET" | "POST" | "PATCH" | "DELETE" | "HEAD";
  path: string;
  auth?: "none" | "user" | "owner";
  handler: RouteHandler;
}

interface CompiledRoute extends RouteDefinition {
  segments: string[];
}

export class Router {
  private readonly routes: CompiledRoute[] = [];

  add(route: RouteDefinition): this {
    this.routes.push({ ...route, segments: splitPath(route.path) });
    return this;
  }

  addAll(routes: RouteDefinition[]): this {
    for (const route of routes) this.add(route);
    return this;
  }

  match(method: string, pathname: string): {
    route: CompiledRoute;
    params: Record<string, string>;
  } | null {
    const segments = splitPath(pathname);
    const upper = method.toUpperCase();
    for (const route of this.routes) {
      const routeMethod = route.method === "HEAD" ? "GET" : route.method;
      const requestMethod = upper === "HEAD" ? "GET" : upper;
      if (routeMethod !== requestMethod) continue;
      const params = matchSegments(route.segments, segments);
      if (params) return { route, params };
    }
    return null;
  }

  hasPath(pathname: string): boolean {
    const segments = splitPath(pathname);
    return this.routes.some((route) => matchSegments(route.segments, segments) !== null);
  }
}

function splitPath(pathname: string): string[] {
  const trimmed = pathname.replace(/\/+$/, "");
  if (trimmed === "") return [];
  return trimmed.split("/").filter(Boolean).map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      throw new ApiError(400, "INVALID_PATH", "The request path contains invalid encoding.");
    }
  });
}

function matchSegments(
  pattern: string[],
  actual: string[],
): Record<string, string> | null {
  if (pattern.length !== actual.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < pattern.length; i += 1) {
    const expected = pattern[i] as string;
    const value = actual[i] as string;
    if (expected.startsWith(":")) {
      if (!value) return null;
      params[expected.slice(1)] = value;
    } else if (expected !== value) {
      return null;
    }
  }
  return params;
}
