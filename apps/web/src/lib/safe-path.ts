/**
 * Restricts post-sign-in redirects to same-origin paths. URLSearchParams decodes
 * percent-encoded backslashes and slashes, and browsers normalise backslashes to
 * forward slashes, so a naive `startsWith("/")` check can be bypassed.
 */
export function safeReturnPath(next: string | null | undefined, fallback = "/account"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  // Reject backslashes and control characters before URL parsing normalises them.
  try {
    const decoded = decodeURIComponent(next);
    if (/[\\\u0000-\u001f\u007f]/.test(decoded) || decoded.startsWith("//")) return fallback;
    const parsed = new URL(next, "http://local.invalid");
    if (parsed.origin !== "http://local.invalid") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
