export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;
  readonly headers?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>,
    headers?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.headers = headers;
  }
}

export interface EnvelopeInit {
  status?: number;
  headers?: Record<string, string>;
}

export function jsonResponse(
  body: unknown,
  init: EnvelopeInit = {},
): Response {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json; charset=utf-8");
  }
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers,
  });
}

export function dataResponse<T>(
  data: T,
  meta?: { total: number; limit: number; offset: number },
  init: EnvelopeInit = {},
): Response {
  const body: Record<string, unknown> = { data };
  if (meta) body.meta = meta;
  return jsonResponse(body, init);
}

export function errorResponse(
  error: ApiError,
  requestId: string,
): Response {
  const headers: Record<string, string> = { ...(error.headers ?? {}) };
  return jsonResponse(
    {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
        requestId,
      },
    },
    { status: error.status, headers },
  );
}

export interface IssueLike {
  path: ReadonlyArray<string | number>;
  message: string;
}

export function validationError(
  issues: ReadonlyArray<IssueLike>,
  message = "Check the highlighted fields.",
): ApiError {
  const details: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!(key in details)) details[key] = issue.message;
  }
  for (const issue of issues) {
    const first = issue.path[0];
    if (typeof first === "string" && !(first in details)) {
      details[first] = issue.message;
    }
  }
  return new ApiError(400, "VALIDATION_ERROR", message, details);
}
