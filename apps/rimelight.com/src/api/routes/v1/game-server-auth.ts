import { createMiddleware } from "hono/factory";
import { and, eq, isNull } from "drizzle-orm";
import { t } from "@rimelight/i18n";
import { getPlayerDb } from "#db";
import type { TitleRules } from "#space/game-content-logic.ts";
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
  return next();
});
