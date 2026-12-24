import { createMiddleware } from "hono/factory";
import { and, eq, isNull } from "drizzle-orm";
import { t } from "@rimelight/i18n";
import { getPlayerDb } from "#db";
import { blockedRecords } from "#api/title-content";
import { isTitleSlug } from "#api/titles";
import { namesRecord, rulesWithout, type TitleRules } from "#space/game-content-logic.ts";
import { gameServerCredentials } from "#db/schema/game-server-credentials";
import type { EnvironmentVariables } from "./middleware";
import {
  hashGameServerSecret,
  parseGameServerHeader,
  sameSecretHash,
} from "#api/game-server-credentials";

export type GameServerVariables = EnvironmentVariables & {
  gameServerId: string;
  /** Its name, the test slot it plays, and the hash of its secret. */
  gameServer: { label: string; slot: string | null; secretHash: string };
  rules: TitleRules;
  /** The release the game server plays by, as it named it. */
  release: string | null;
};

/**
 * Lets only a game server through to the write routes, which are mounted at `/server/v1`, outside the client router. The server
 * sends `X-Game-Server: <id>.<secret>`. The credential must be an unrevoked row for the route's title whose secret hashes to the
 * stored hash. Each environment's database holds its own credentials, so a test server can't write live state or the other way
 * round. The player is named in the request body, so the route checks that the player exists. Sets `gameServerId`.
 *
 * A route that writes for a player also refuses what staff blocked: everything under a blocked release, and whatever names a
 * blocked record. The rest goes on under rules without those records.
 */
export const requireGameServer = createMiddleware<{
  Bindings: Env;
  Variables: GameServerVariables;
}>(async (c, next) => {
  const unauthorized = () =>
    c.json({ error: "Unauthorized", message: t("api.message.estate-server-unauthorized") }, 401);

  const credential = parseGameServerHeader(c.req.header("X-Game-Server"));
  if (!credential) return unauthorized();

  const [row] = await getPlayerDb(c.var.environment)
    .select({
      id: gameServerCredentials.id,
      label: gameServerCredentials.label,
      slot: gameServerCredentials.slot,
      secretHash: gameServerCredentials.secretHash,
    })
    .from(gameServerCredentials)
    .where(
      and(
        eq(gameServerCredentials.id, credential.id),
        eq(gameServerCredentials.title, c.req.param("title") ?? ""),
        isNull(gameServerCredentials.revokedAt),
      ),
    )
    .limit(1);
  if (!row || !sameSecretHash(hashGameServerSecret(credential.secret), row.secretHash)) {
    return unauthorized();
  }

  c.set("gameServerId", row.id);
  c.set("gameServer", { label: row.label, slot: row.slot, secretHash: row.secretHash });

  // The routes for the server's own release come before the rules are read, and nothing there can be blocked.
  const title = c.req.param("title") ?? "";
  const rules = c.get("rules") as TitleRules | undefined;
  if (rules !== undefined && isTitleSlug(title)) {
    const blocked = await blockedRecords(title, c.var.release ?? undefined);
    if (blocked === null || namesRecord(await c.req.text(), blocked)) {
      return c.json({ error: "blocked", message: t("api.message.write-blocked") }, 409);
    }
    c.set("rules", rulesWithout(rules, blocked));
  }
  return next();
});
