/**
 * CORS for Space's web app on the mail and admin mail routes. The origins are the existing allowlist (WEB_APP_ORIGINS, the
 * same list auth.ts uses for return addresses). An allowed origin is echoed back exactly, never "*". Requests without an
 * Origin (native clients) are not affected. Pure, so it is tested without the Worker runtime.
 */
import type { Context, MiddlewareHandler } from "hono";

const DEFAULT_WEB_APP_ORIGIN = "https://space.rimelight.com";

/** The allowed web origins from the comma-separated WEB_APP_ORIGINS value, with the default when it is empty. */
export function parseWebAppOrigins(raw: string | undefined): string[] {
  const origins = (raw ?? "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return origins.length ? origins : [DEFAULT_WEB_APP_ORIGIN];
}

/** Whether an Origin header value is one of the allowed origins (exact match). */
export function isAllowedOrigin(origin: string | undefined, allowed: string[]): origin is string {
  return origin !== undefined && allowed.includes(origin);
}

const ALLOW_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
const ALLOW_HEADERS = "Authorization, Content-Type";
/** Response headers the web client reads from downloads (attachments and raw messages). */
const EXPOSE_HEADERS = "Content-Disposition, Content-Length, Content-Type";

/**
 * CORS for the routes it is mounted on. A preflight from an allowed origin is answered here, before any auth; an actual
 * response from an allowed origin gets the allow and expose headers. A disallowed origin gets no CORS headers, so the
 * browser blocks it.
 */
export function webCors(allowed: string[]): MiddlewareHandler {
  return async (c: Context, next) => {
    const origin = c.req.header("Origin");
    if (c.req.method === "OPTIONS" && c.req.header("Access-Control-Request-Method") !== undefined) {
      const headers: Record<string, string> = { Vary: "Origin" };
      if (origin !== undefined && isAllowedOrigin(origin, allowed)) {
        headers["Access-Control-Allow-Origin"] = origin;
        headers["Access-Control-Allow-Methods"] = ALLOW_METHODS;
        headers["Access-Control-Allow-Headers"] = ALLOW_HEADERS;
        headers["Access-Control-Max-Age"] = "600";
      }
      return new Response(null, { status: 204, headers });
    }
    await next();
    // A WebSocket upgrade (101) has immutable headers and is checked by its own Origin rule (mail.ts).
    if (origin !== undefined && isAllowedOrigin(origin, allowed) && c.res.status !== 101) {
      c.res.headers.set("Access-Control-Allow-Origin", origin);
      c.res.headers.set("Access-Control-Expose-Headers", EXPOSE_HEADERS);
      c.res.headers.append("Vary", "Origin");
    }
    return undefined;
  };
}
