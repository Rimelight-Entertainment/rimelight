import { Hono } from "hono";
import { t } from "@rimelight/i18n";
import { titleRules } from "#api/title-content";
import { isTitleSlug } from "#api/titles";
import type { GameServerVariables } from "./v1/game-server-auth";
import { requireEnvironment } from "./v1/middleware";
import { contentServerRoutes } from "./v1/content";
import { estateServerRoutes } from "./v1/estate";
import { ledgerServerRoutes } from "./v1/ledger";
import { mailServerRoutes } from "./v1/mail";

/**
 * The game server's API, version 1. Mounted at `/server/v1`, outside the client router, so no player bearer token reaches these
 * routes. Each route checks the `X-Game-Server` credential itself and names the player it writes for in its body.
 */
const serverV1 = new Hono<{ Bindings: Env; Variables: GameServerVariables }>();

serverV1.use("*", requireEnvironment);

// A starting server asks these for its release, so they come before the check of the release it names.
serverV1.route("/", contentServerRoutes);

serverV1.use("/titles/:title/*", async (c, next) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) {
    return c.json({ error: "Not Found", message: t("api.message.unknown-title") }, 404);
  }
  const rules = await titleRules(
    c.env,
    title,
    c.req.header("X-Content-Release"),
    c.var.environment,
  );
  if (rules === null) {
    return c.json({ error: "Conflict", message: t("api.message.unknown-release") }, 409);
  }
  c.set("rules", rules);
  c.set("release", c.req.header("X-Content-Release") ?? null);
  return next();
});

serverV1.route("/", estateServerRoutes);
serverV1.route("/", ledgerServerRoutes);
serverV1.route("/", mailServerRoutes);

export default serverV1;
