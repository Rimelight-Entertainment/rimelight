import { Hono } from "hono";
import { describe, expect, it } from "vite-plus/test";
import { parseWebAppOrigins, webCors } from "../src/space/web-cors";

const ALLOWED = "https://space.rimelight.com";
const OTHER = "https://evil.example";

function app() {
  const h = new Hono();
  h.use("*", webCors([ALLOWED]));
  h.get("/inboxes", (c) => c.json({ ok: true }));
  h.get(
    "/download",
    () =>
      new Response("bytes", {
        headers: {
          "Content-Type": "message/rfc822",
          "Content-Disposition": "attachment; filename=a.eml",
        },
      }),
  );
  h.put("/x", (c) => c.json({ ok: true }));
  h.patch("/x", (c) => c.json({ ok: true }));
  h.delete("/x", (c) => c.json({ ok: true }));
  h.post("/upload", (c) => c.json({ ok: true }));
  return h;
}

/**
 * Sends a request with exactly these headers. happy-dom's Request drops Origin and Access-Control-* headers, so the
 * request is a plain object carrying a Headers instance, as the Worker's request does.
 */
const send = (path: string, method: string, headers: Record<string, string>) =>
  app().fetch({
    url: `http://localhost${path}`,
    method,
    headers: new Headers(headers),
  } as unknown as Request);

const preflight = (origin: string | undefined, method = "PATCH") =>
  send("/x", "OPTIONS", {
    ...(origin === undefined ? {} : { Origin: origin }),
    "Access-Control-Request-Method": method,
    "Access-Control-Request-Headers": "authorization, content-type",
  });

describe("parseWebAppOrigins", () => {
  it("uses the default origin when the setting is empty", () => {
    expect(parseWebAppOrigins(undefined)).toEqual(["https://space.rimelight.com"]);
    expect(parseWebAppOrigins("  ")).toEqual(["https://space.rimelight.com"]);
  });

  it("splits the comma-separated list and drops trailing slashes", () => {
    expect(parseWebAppOrigins("https://a.example/, https://b.example")).toEqual([
      "https://a.example",
      "https://b.example",
    ]);
  });
});

describe("preflight", () => {
  it("allows an allowed origin, with the methods and headers the mail and admin routes need", async () => {
    const res = await preflight(ALLOWED);
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe(ALLOWED);
    const methods = (res.headers.get("Access-Control-Allow-Methods") ?? "").split(", ");
    for (const m of ["GET", "POST", "PUT", "PATCH", "DELETE"]) expect(methods).toContain(m);
    const headers = res.headers.get("Access-Control-Allow-Headers") ?? "";
    expect(headers).toContain("Authorization");
    expect(headers).toContain("Content-Type");
  });

  it("never answers with a wildcard origin", async () => {
    const res = await preflight(ALLOWED);
    expect(res.headers.get("Access-Control-Allow-Origin")).not.toBe("*");
  });

  it("gives no CORS grant to another origin", async () => {
    const res = await preflight(OTHER);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(res.headers.get("Access-Control-Allow-Methods")).toBeNull();
  });

  it("gives no CORS grant to a request with no Origin (native clients send none)", async () => {
    const res = await preflight(undefined);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});

describe("actual responses", () => {
  it("echoes an allowed origin exactly and exposes the download headers the client reads", async () => {
    const res = await send("/download", "GET", { Origin: ALLOWED });
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe(ALLOWED);
    const exposed = (res.headers.get("Access-Control-Expose-Headers") ?? "").split(", ");
    expect(exposed).toEqual(
      expect.arrayContaining(["Content-Disposition", "Content-Length", "Content-Type"]),
    );
    expect(res.headers.get("Vary")).toContain("Origin");
  });

  it("leaves another origin's response without CORS headers", async () => {
    const res = await send("/inboxes", "GET", { Origin: OTHER });
    expect(res.status).toBe(200);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("leaves a request with no Origin untouched", async () => {
    const res = await app().request("/inboxes");
    expect(res.status).toBe(200);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
