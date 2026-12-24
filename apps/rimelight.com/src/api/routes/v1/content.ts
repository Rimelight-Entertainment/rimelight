import { type } from "arktype";
import { Hono, type Context } from "hono";
import { t } from "@rimelight/i18n";
import { hashGameServerSecret, parseGameServerHeader } from "#api/game-server-credentials";
import {
  devRelease,
  fittingRelease,
  inMaintenance,
  packAccess,
  type Refused,
} from "#api/title-content";
import { isTitleSlug } from "#api/titles";
import { HASH, packKey } from "#space/game-content-logic.ts";
import { gameServers } from "#space/game-servers.ts";
import type { ClientVariables } from "./middleware";
import { requireGameServer, type GameServerVariables } from "./game-server-auth";
import { uuidSchema } from "./server-player";

/**
 * Releases for the game (Space's PROJECT.md, 8.4 and 9.6). A server asks which release it plays, downloads its pack and reports
 * every minute. A client asks which release its build plays, and downloads the pack that its server uses.
 */
const STAFF_ROLES = new Set(["staff", "admin", "owner"]);

const hash = type(HASH);
const name = type("1 <= string <= 60");
const startSchema = type({ server: uuidSchema, fingerprint: hash, build: name });
const reportSchema = type({
  release: name,
  client_pack: hash,
  players: "0 <= number.integer <= 100000",
  fallback: "boolean",
  finishing: "boolean",
});
const clientSchema = type({
  fingerprint: hash,
  build: name,
  "side?": "'server' | 'client'",
  "channel?": "'dev' | 'test'",
});

const invalid = (c: Context) =>
  c.json({ error: "Bad Request", message: t("api.message.body-must-be-json") }, 400);
const unknownTitle = (c: Context) =>
  c.json({ error: "Not Found", message: t("api.message.unknown-title") }, 404);
const unknownPack = (c: Context) =>
  c.json({ error: "Not Found", message: t("api.message.pack-unknown") }, 404);

/** The game reads `error` to know what to tell the player. */
const refused = (c: Context, why: Refused) =>
  c.json(
    {
      error: why,
      message: {
        outdated: t("api.message.build-outdated"),
        unregistered: t("api.message.build-unregistered"),
        "no-release": t("api.message.build-no-release"),
        revoked: t("api.message.release-revoked"),
        maintenance: t("api.message.maintenance"),
      }[why],
    },
    409,
  );

async function sendPack(c: Context, env: Env, wanted: string): Promise<Response> {
  const pack = await env.SPACE_BLOB.get(packKey(wanted));
  if (pack === null) return unknownPack(c);
  return new Response(pack.body, {
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
  });
}

export const contentServerRoutes = new Hono<{ Bindings: Env; Variables: GameServerVariables }>();

/** The release a server plays from now on. It asks when it starts, and before a world after its channel moved. */
contentServerRoutes.post("/titles/:title/content/servers", requireGameServer, async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) return unknownTitle(c);
  const body = startSchema(await c.req.json().catch(() => null));
  if (body instanceof type.errors) return invalid(c);
  const { environment, gameServer, gameServerId } = c.var;
  const channel = environment === "live" ? "live" : (gameServer.slot ?? "next");
  const found = await fittingRelease(
    title,
    environment,
    [channel],
    "server",
    body.fingerprint,
    body.build,
    true,
  );
  if ("refused" in found) return refused(c, found.refused);
  const stopped = await gameServers(c.env.GAME_SERVERS, title).start({
    id: body.server,
    environment,
    channel,
    credential: gameServerId,
    secretHash: gameServer.secretHash,
    label: gameServer.label,
    build: body.build,
    release: found.release,
    clientPack: found.clientPack,
  });
  return c.json({
    release: found.release,
    server_pack: found.serverPack,
    client_pack: found.clientPack,
    stopped,
  });
});

contentServerRoutes.get("/titles/:title/content/packs/:hash", requireGameServer, async (c) => {
  const title = c.req.param("title");
  const wanted = c.req.param("hash");
  if (!isTitleSlug(title)) return unknownTitle(c);
  if (!HASH.test(wanted) || (await packAccess(title, c.var.environment, wanted)) === null) {
    return unknownPack(c);
  }
  return sendPack(c, c.env, wanted);
});

/** A running server's report, every minute, and its orders. The list checks the credential, so this never wakes the database. */
contentServerRoutes.post("/titles/:title/content/servers/:server/report", async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) return unknownTitle(c);
  const credential = parseGameServerHeader(c.req.header("X-Game-Server"));
  const body = reportSchema(await c.req.json().catch(() => null));
  if (body instanceof type.errors) return invalid(c);
  const orders = credential
    ? await gameServers(c.env.GAME_SERVERS, title).report(
        c.req.param("server"),
        credential.id,
        hashGameServerSecret(credential.secret),
        {
          release: body.release,
          clientPack: body.client_pack,
          players: body.players,
          fallback: body.fallback,
          finishing: body.finishing,
        },
      )
    : null;
  if (orders === null) {
    return c.json(
      { error: "Not Found", message: t("api.message.estate-server-unauthorized") },
      404,
    );
  }
  return c.json(orders);
});

contentServerRoutes.delete("/titles/:title/content/servers/:server", async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) return unknownTitle(c);
  const credential = parseGameServerHeader(c.req.header("X-Game-Server"));
  if (credential) {
    await gameServers(c.env.GAME_SERVERS, title).stop(
      c.req.param("server"),
      credential.id,
      hashGameServerSecret(credential.secret),
    );
  }
  return c.json({ success: true });
});

export const contentRoutes = new Hono<{ Bindings: Env; Variables: ClientVariables }>();

/**
 * The newest release for a player's build: the live one, or in the test environment the newest in either slot. Staff can ask
 * for the dev channel there, and for the server's side, because the editor plays both.
 */
contentRoutes.get("/titles/:title/content", async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) return unknownTitle(c);
  const query = clientSchema(c.req.query());
  if (query instanceof type.errors) return invalid(c);
  const { environment, user } = c.var;
  const { fingerprint, build, side = "client", channel } = query;
  const staff = STAFF_ROLES.has(user.role);
  const special = side === "server" || channel === "dev";
  if (special && (!staff || environment !== "test")) return refused(c, "no-release");
  const found =
    channel === "dev"
      ? await devRelease(title, side, fingerprint)
      : await fittingRelease(
          title,
          environment,
          environment === "live" ? ["live"] : ["hotfix", "next"],
          side,
          fingerprint,
          build,
          staff,
        );
  if ("refused" in found) return refused(c, found.refused);
  return c.json({
    release: found.release,
    pack: side === "server" ? found.serverPack : found.clientPack,
  });
});

/** Who the player is, which a game server asks with the player's own token when they join. Only staff can during maintenance. */
contentRoutes.get("/titles/:title/content/player", async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) return unknownTitle(c);
  const { environment, user } = c.var;
  if (!STAFF_ROLES.has(user.role) && (await inMaintenance(title, environment))) {
    return refused(c, "maintenance");
  }
  return c.json({ id: user.id });
});

/** A pack a player may have. Every other one answers as if it didn't exist. */
contentRoutes.get("/titles/:title/content/packs/:hash", async (c) => {
  const title = c.req.param("title");
  const wanted = c.req.param("hash");
  if (!isTitleSlug(title)) return unknownTitle(c);
  const { environment, user } = c.var;
  const access = HASH.test(wanted) ? await packAccess(title, environment, wanted) : null;
  const allowed =
    access === "open" ||
    (access !== null && STAFF_ROLES.has(user.role)) ||
    (access === "older" &&
      (await gameServers(c.env.GAME_SERVERS, title).uses(environment, wanted)));
  return allowed ? sendPack(c, c.env, wanted) : unknownPack(c);
});
