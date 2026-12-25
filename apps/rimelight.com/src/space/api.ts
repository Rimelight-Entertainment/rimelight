/**
 * Rimelight Space API, served from the website Worker under /v1 (decision 0039 and the Space plan).
 * Mounted before the site middleware in fetch.ts, so the site's per-IP limits and redirects never
 * see Space traffic.
 *
 * Slice 1: health and the current user. Sign-in follows in a later slice; until then, sessions created
 * by the Rust backend (same `sessions` table) work here.
 */
import { Hono } from "hono";
import { getDb, getSql } from "#db/index.ts";
import auth from "./auth.ts";
import people from "./people.ts";
import peopleRead from "./people-read.ts";
import peopleAdmin from "./people-admin.ts";
import projectsRead from "./projects-read.ts";
import projectsWrite from "./projects-write.ts";
import projectsCreate from "./projects-create.ts";
import projectImages from "./project-images.ts";
import avatars from "./avatars.ts";
import attachments from "./attachments.ts";
import locations from "./locations.ts";
import areas from "./areas.ts";
import canvases from "./canvases.ts";
import canvasAssets from "./canvas-assets.ts";
import canvasLive from "./canvas-live.ts";
import tasks from "./tasks.ts";
import audit from "./audit.ts";
import { env as workerEnv } from "cloudflare:workers";
import { caller } from "./session.ts";
import { mailRoutes, spaceMailHost, sqlStore } from "./mail.ts";
import { mailTicketsRoom } from "./mail-tickets.ts";
import mailAdmin from "./mail-admin.ts";
import driveAdmin from "./drive-admin.ts";
import { driveRoutes } from "./drive.ts";
import { publicDriveApi } from "@rimelight/drive/api";
import { parseWebAppOrigins, webCors } from "./web-cors.ts";
import releases from "./releases.ts";
import contentPages from "./content/content-pages.ts";
import contentDrafts from "./content/content-drafts.ts";
import contentReview from "./content/content-review.ts";
import contentComments from "./content/content-comments.ts";
import contentLive from "./content/content-live.ts";
import contentMcp from "./content/content-mcp.ts";
import contentPublic from "./content/content-public.ts";
import contentScope from "./content/content-scope.ts";
import contentCollections from "./content/content-collections.ts";
import contentTemplates from "./content/content-templates.ts";
import gameContent from "./game-content.ts";
import gameContentMcp from "./game-content-mcp.ts";
import gamePublic from "./game-public.ts";
import gameReleases from "./game-releases.ts";
import player from "./player.ts";
import playerBuilds from "./player-builds.ts";

const space = new Hono();

space.route("/auth", auth);
space.route("/", people);
space.route("/", peopleRead);
space.route("/", peopleAdmin);
space.route("/", projectsRead);
space.route("/", projectsWrite);
space.route("/", projectsCreate);
space.route("/", projectImages);
space.route("/", avatars);
space.route("/", attachments);
space.route("/", locations);
space.route("/", areas);
space.route("/", canvases);
space.route("/", canvasAssets);
space.route("/", canvasLive);
space.route("/", tasks);
space.route("/admin", audit);
// Mail (mail plan): the Space session on every request, the SQL store, and the Space host. Served at /v1/mail/*.
const mailStore = () => sqlStore(getSql());
// The web app's origins (WEB_APP_ORIGINS, the allowlist auth.ts uses). CORS applies to the mail and admin-mail routes only.
const webOrigins = parseWebAppOrigins(
  (workerEnv as unknown as Record<string, string | undefined>)["WEB_APP_ORIGINS"],
);
const mailCors = webCors(webOrigins);
space.use("/mail", mailCors);
space.use("/mail/*", mailCors);
space.use("/admin/mail/*", mailCors);
space.route(
  "/mail",
  mailRoutes({
    authenticate: caller,
    store: mailStore,
    host: spaceMailHost({ env: workerEnv, makeStore: mailStore }),
    tickets: mailTicketsRoom(workerEnv.MAIL_TICKETS),
    allowedOrigins: webOrigins,
  }),
);
space.route("/", mailAdmin);
// Drive (@rimelight/drive): the signed-in drive API at /v1/drive, the public file route at /v1/drive-public (no session).
space.route("/drive", driveRoutes());
space.route("/drive-public", publicDriveApi());
space.route("/", driveAdmin);
space.route("/", releases);
space.route("/", contentPages);
space.route("/", contentDrafts);
space.route("/", contentReview);
space.route("/", contentComments);
space.route("/", contentLive);
space.route("/", contentMcp);
space.route("/", contentPublic);
space.route("/", contentScope);
space.route("/", contentCollections);
space.route("/", contentTemplates);
space.route("/", gameContent);
space.route("/", gameContentMcp);
space.route("/", gameReleases);
space.route("/", gamePublic);
space.route("/", player);
space.route("/", playerBuilds);

/** SHA-256 of the token, the same bytes the Rust backend stores in `sessions.token_hash`. */
async function hashToken(token: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return new Uint8Array(digest);
}

/** The token from `Authorization: Bearer <token>`, or `undefined`. Same rule as the Rust backend. */
function bearerToken(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const [scheme, token] = header.split(" ", 2);
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") return undefined;
  return token.trim() || undefined;
}

function unauthorized(): Response {
  return Response.json(
    { error: "unauthorized", message: "Sign in to continue." },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

function serverError(): Response {
  return Response.json(
    { error: "server_error", message: "Something went wrong. Try again in a moment." },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

space.get("/health", (c) => c.json({ ok: true }, 200, { "Cache-Control": "no-store" }));

/**
 * GET /v1/me: the signed-in person behind a live session. A live session is not revoked and not expired;
 * a successful call slides its expiry to 30 days from now, as the Rust backend does.
 */
space.get("/me", async (c) => {
  const token = bearerToken(c.req.header("Authorization"));
  if (!token) return unauthorized();

  try {
    const sql = getDb().$client;
    const hash = await hashToken(token);
    const rows = await sql`
      UPDATE sessions s
         SET last_used_at = now(),
             expires_at = now() + interval '30 days'
        FROM employees u
       WHERE s.token_hash = ${hash}
         AND s.revoked_at IS NULL
         AND s.expires_at > now()
         AND u.id = s.user_id
         AND u.is_active
         AND u.deleted_at IS NULL
       RETURNING u.id::text AS id, u.email, u.name AS display_name, u.auth0_id AS auth0_sub`;
    const row = rows[0];
    if (!row) return unauthorized();
    return c.json(
      {
        id: row["id"],
        email: row["email"],
        display_name: row["display_name"],
        auth0_sub: row["auth0_sub"] ?? null,
      },
      200,
      { "Cache-Control": "no-store" },
    );
  } catch (err) {
    console.error("space /v1/me failed", err);
    return serverError();
  }
});

/**
 * Fallback for anything no route answered. A known path with the wrong method gets 405 (as the Rust backend
 * does), an unknown path gets 404. Same JSON bodies as the Rust backend.
 */
space.all("*", (c) => {
  const suffix = new URL(c.req.url).pathname.replace(/^\/v1/, "");
  const methods = new Set<string>();
  for (const route of space.routes) {
    if (route.method === "ALL" || route.method === "*") continue;
    const pattern = new RegExp(
      "^" + route.path.replace(/\/\*$/, "").replace(/:[^/]+/g, "[^/]+") + "$",
    );
    if (pattern.test(suffix)) methods.add(route.method);
  }
  if (methods.size > 0) {
    return Response.json(
      { error: "method_not_allowed", message: "This method is not supported on this endpoint." },
      { status: 405, headers: { Allow: [...methods].join(", "), "Cache-Control": "no-store" } },
    );
  }
  return Response.json(
    { error: "not_found", message: "There is no such endpoint." },
    { status: 404, headers: { "Cache-Control": "no-store" } },
  );
});

export default space;
