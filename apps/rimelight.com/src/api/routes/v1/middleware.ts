import type { TitleRules } from "#space/game-content-logic.ts";
import { createMiddleware } from "hono/factory";
import { verifyAuth0Jwt } from "#auth/jwt";
import { getDb, getPlayerDb, hasEnvironment, type GameEnvironment } from "#db";
import { users, type AppUser } from "#db/schema/users";
import { ProvisionConflictError, provisionUser } from "./provision";
import { t } from "@rimelight/i18n";

export type EnvironmentVariables = { environment: GameEnvironment };
export type ClientVariables = EnvironmentVariables & {
  jwtPayload: Record<string, any>;
  user: AppUser;
  rules: TitleRules;
  /** The release the client plays by, as it named it. */
  release: string | null;
};

/** The player roles that may use the test environment. */
const TEST_ROLES = new Set(["tester", "staff", "admin", "owner"]);

/**
 * Reads the required `X-Game-Environment` header, `live` or `test`, of a game client or server. It picks the database that
 * holds player state, so a caller that doesn't name one is refused rather than sent to a default.
 */
export const requireEnvironment = createMiddleware<{
  Bindings: Env;
  Variables: EnvironmentVariables;
}>(async (c, next) => {
  const environment = c.req.header("X-Game-Environment");
  if ((environment !== "live" && environment !== "test") || !hasEnvironment(environment)) {
    return c.json({ error: "Bad Request", message: t("api.message.unknown-environment") }, 400);
  }
  c.set("environment", environment);
  return next();
});

/**
 * Lets a tester in to the test environment and gives them a row there, with the same id as their live account and no
 * personal data but the name.
 */
async function joinTest(user: AppUser): Promise<boolean> {
  if (!TEST_ROLES.has(user.role)) return false;
  await getPlayerDb("test")
    .insert(users)
    .values({
      id: user.id,
      auth0Id: `test|${user.id}`,
      email: `${user.id}@test.invalid`,
      name: user.name,
      tag: user.tag,
    })
    .onConflictDoNothing();
  return true;
}

export const requireClientToken = createMiddleware<{ Bindings: Env; Variables: ClientVariables }>(
  async (c, next) => {
    const header = c.req.header("Authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token)
      return c.json({ error: "Unauthorized", message: t("api.message.bearer-missing") }, 401);

    // verifyJwtRs256 skips the audience check when no audience is given, so a missing binding
    // would accept a token minted for any API in the tenant. Fail closed instead.
    if (!c.env.AUTH0_AUDIENCE) {
      console.error("[client] AUTH0_AUDIENCE is not set; refusing client API requests");
      return c.json(
        { error: "Internal Server Error", message: t("api.message.server-misconfigured") },
        500,
      );
    }

    // Read these bindings directly. getAuth0ConfigFromEnv() is not used here.
    const payload = await verifyAuth0Jwt(token, {
      domain: c.env.AUTH0_DOMAIN,
      audience: c.env.AUTH0_AUDIENCE,
    });
    if (!payload?.["sub"])
      return c.json({ error: "Unauthorized", message: t("api.message.token-invalid") }, 401);

    if (payload["https://rimelight.com/user_type"] !== "user") {
      return c.json({ error: "Forbidden", message: t("api.message.player-account-required") }, 403);
    }

    const email = payload["https://rimelight.com/email"];
    if (typeof email !== "string" || !email) {
      return c.json({ error: "Unauthorized", message: t("api.message.token-no-email") }, 401);
    }

    try {
      c.set("user", await provisionUser(getDb(), { sub: payload["sub"], email }));
    } catch (err) {
      if (err instanceof ProvisionConflictError) {
        console.error("[client] provisioning conflict for sub", payload["sub"]);
        return c.json({ error: "Conflict", message: err.message }, 409);
      }
      throw err;
    }

    if (c.var.environment === "test" && !(await joinTest(c.var.user))) {
      return c.json({ error: "Forbidden", message: t("api.message.testers-only") }, 403);
    }

    c.set("jwtPayload", payload);
    return await next();
  },
);
