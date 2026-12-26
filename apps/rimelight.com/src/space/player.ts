/**
 * Players signed in to Rimelight Companion, and how others see them. Signing in is the website's own: the app opens /login in
 * the browser, which signs in there if it has to, and hands a one-time code back to the app on this computer.
 *
 *   GET  /player/login      ?redirect_uri=&code_challenge=&state=
 *   POST /player/exchange   { code, code_verifier } gives the app its token
 *   POST /player/signout
 *   GET  /player/me
 *   DELETE /player/me       { builds } deletes the account. builds: "delete", or "keep" for what others can see
 *   PUT  /player/profile    { name, about }
 */
import { type Context, Hono } from "hono";
import { provisionUser } from "#api/routes/v1/provision.ts";
import { ambientEnv, getAuth0Config } from "#auth/auth0";
import { getSession } from "#auth/session";
import { getDb, getSql } from "#db/index.ts";
import { appendQuery, htmlError, isS256Challenge, randomToken, verifyPkce } from "./auth.ts";
import { sha256Hex } from "./game-content-logic.ts";
import { invalid, isUnique, jsonBody, Refusal, refuse, type Sql } from "./game-content.ts";
import { ABOUT_MAX, isAppAddress, isPlayerName } from "./player-builds-logic.ts";

const NO_STORE = { "Cache-Control": "no-store" };

export type Player = {
  id: string;
  /** The public name. Null until one is picked. */
  name: string | null;
  about: string;
  /** Staff stopped this player from publishing. */
  blocked: boolean;
};

const hashOf = (token: string): Promise<string> => sha256Hex(new TextEncoder().encode(token));

const bearer = (c: Context): string | null =>
  /^bearer\s+(\S+)$/i.exec(c.req.header("Authorization") ?? "")?.[1] ?? null;

/** The website account behind the browser's cookie. Null when nobody is signed in or the account can't be used. */
async function visitor(c: Context): Promise<string | null> {
  const session = await getSession(c.req.raw, getAuth0Config(ambientEnv())).catch(() => null);
  if (!session?.email) return null;
  const db = getDb();
  try {
    const user = await provisionUser(db, { sub: session.userId, email: session.email });
    return user.banned || user.deletedAt ? null : user.id;
  } finally {
    await db.$client.end({ timeout: 5 }).catch(() => undefined);
  }
}

/** Who is asking: the app by its token, or a browser by the website's cookie. */
export async function playerOf(c: Context, sql: Sql): Promise<Player | null> {
  const token = bearer(c);
  let id: string | null;
  if (token === null) {
    id = await visitor(c);
    // Another site must not be able to change something with the cookie.
    const writes = c.req.method !== "GET" && c.req.method !== "HEAD";
    if (id !== null && writes && c.req.header("Origin") !== new URL(c.req.url).origin) {
      return refuse(403, "forbidden", "Send it from the website.");
    }
  } else {
    const hash = await hashOf(token);
    const found =
      await sql`SELECT s.user_id::text AS id, s.used_at < now() - interval '1 day' AS idle
      FROM player_sessions s JOIN users u ON u.id = s.user_id
      WHERE s.hash = ${hash} AND s.expires_at > now() AND NOT u.banned AND u.deleted_at IS NULL`;
    id = found[0] ? String(found[0]["id"]) : null;
    if (found[0]?.["idle"] === true) {
      await sql`UPDATE player_sessions SET used_at = now(), expires_at = now() + interval '90 days'
        WHERE hash = ${hash}`;
    }
  }
  if (id === null) return null;
  const rows = await sql`SELECT name, about, blocked_at IS NOT NULL AS blocked FROM player_profiles
    WHERE user_id = ${id}::text::uuid`;
  const row = rows[0];
  return {
    id,
    name: row ? String(row["name"]) : null,
    about: row ? String(row["about"]) : "",
    blocked: row?.["blocked"] === true,
  };
}

/** Runs a handler with a connection, and turns a refusal into its response. */
export async function answer(run: (sql: Sql) => Promise<unknown>): Promise<Response> {
  const sql = getSql();
  try {
    const value = await run(sql);
    return value instanceof Response ? value : Response.json(value, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof Refusal) {
      return Response.json(
        { error: err.code, message: err.message },
        { status: err.status, headers: NO_STORE },
      );
    }
    console.error("player request failed", err);
    return Response.json(
      { error: "server_error", message: "Something went wrong. Try again in a moment." },
      { status: 500, headers: NO_STORE },
    );
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

/** The same, for a signed-in player only. */
export const asPlayer = (
  c: Context,
  run: (sql: Sql, player: Player) => Promise<unknown>,
): Promise<Response> =>
  answer(async (sql) => {
    const player = await playerOf(c, sql);
    return player ? run(sql, player) : refuse(401, "unauthorized", "Sign in to continue.");
  });

const shown = ({ name, about, blocked }: Player) => ({ name, about, blocked });

const player = new Hono();

player.get("/player/login", async (c) => {
  const [address, challenge, state] = ["redirect_uri", "code_challenge", "state"].map(
    (name) => c.req.query(name) ?? "",
  ) as [string, string, string];
  if (
    !isAppAddress(address) ||
    !isS256Challenge(challenge) ||
    !/^[\x21-\x7e]{1,512}$/.test(state)
  ) {
    return htmlError(400, "This sign-in link is incomplete. Start again from Rimelight Companion.");
  }
  const id = await visitor(c);
  if (id === null) {
    // A cookie that can't be used any more would send the browser around in circles.
    if (c.req.query("again") !== undefined) {
      return htmlError(403, "This account can't be used with Rimelight Companion.");
    }
    const url = new URL(c.req.url);
    const back = `${url.pathname}${url.search}&again`;
    return c.redirect(`/api/auth/login?returnTo=${encodeURIComponent(back)}`, 302);
  }
  const code = randomToken();
  const sql = getSql();
  try {
    await sql`DELETE FROM player_login_codes WHERE expires_at < now()`;
    await sql`INSERT INTO player_login_codes (hash, user_id, challenge, expires_at)
      VALUES (${await hashOf(code)}, ${id}::text::uuid, ${challenge}, now() + interval '2 minutes')`;
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
  c.header("Cache-Control", "no-store");
  return c.redirect(
    appendQuery(address, [
      ["code", code],
      ["state", state],
    ]),
    302,
  );
});

player.post("/player/exchange", (c) =>
  answer(async (sql) => {
    const body = await jsonBody(c);
    const [code, verifier] = [String(body["code"]), String(body["code_verifier"])];
    // The code is spent before the verifier is checked, so nobody can try a second one.
    const spent = await sql`DELETE FROM player_login_codes WHERE hash = ${await hashOf(code)}
      RETURNING user_id::text AS id, challenge, expires_at > now() AS fresh`;
    const row = spent[0];
    if (!row || row["fresh"] !== true || !(await verifyPkce(verifier, String(row["challenge"])))) {
      return refuse(400, "invalid_code", "This sign-in has expired. Start again.");
    }
    const token = randomToken();
    await sql`DELETE FROM player_sessions WHERE user_id = ${String(row["id"])}::text::uuid AND expires_at < now()`;
    await sql`INSERT INTO player_sessions (hash, user_id, expires_at)
      VALUES (${await hashOf(token)}, ${String(row["id"])}::text::uuid, now() + interval '90 days')`;
    return { token };
  }),
);

player.post("/player/signout", (c) =>
  answer(async (sql) => {
    const token = bearer(c);
    if (token !== null) await sql`DELETE FROM player_sessions WHERE hash = ${await hashOf(token)}`;
    return { ok: true };
  }),
);

player.get("/player/me", (c) => asPlayer(c, async (_, who) => shown(who)));

const PROGRESS = [
  "title_heroes",
  "title_proficiencies",
  "title_estate_facilities",
  "title_estate_research_completions",
  "title_estate_expeditions",
];

/**
 * Everything of the account goes, the heroes and the progress in the game too. What the player shared can stay, by a "Former
 * player". The login itself is Auth0's: signing in with it again makes a new, empty account.
 */
player.delete("/player/me", (c) =>
  asPlayer(c, async (sql, who) => {
    const { builds } = await jsonBody(c);
    if (builds !== "delete" && builds !== "keep") return invalid("builds: delete or keep");
    await sql.begin(async (tx) => {
      await tx`DELETE FROM player_builds WHERE owner_id = ${who.id}::text::uuid
        AND (${builds} = 'delete' OR visibility = 'me' OR removed_at IS NOT NULL)`;
      // These don't go with the account by themselves.
      for (const table of PROGRESS) {
        await tx`DELETE FROM ${tx(table)} WHERE user_id = ${who.id}::text::uuid`;
      }
      await tx`DELETE FROM users WHERE id = ${who.id}::text::uuid`;
    });
    return { ok: true };
  }),
);

player.put("/player/profile", (c) =>
  asPlayer(c, async (sql, who) => {
    const { name, about } = await jsonBody(c);
    if (!isPlayerName(name)) {
      return invalid("name: 3 to 24 letters and digits, and not one that sounds like staff");
    }
    if (typeof about !== "string" || about.length > ABOUT_MAX) {
      return invalid(`about: at most ${ABOUT_MAX} characters`);
    }
    try {
      await sql`INSERT INTO player_profiles (user_id, name, about)
        VALUES (${who.id}::text::uuid, ${name}, ${about.trim()})
        ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, about = excluded.about`;
    } catch (err) {
      if (isUnique(err, "player_profiles_name_key")) {
        return refuse(409, "name_taken", "Another player has this name.");
      }
      throw err;
    }
    return shown({ ...who, name, about: about.trim() });
  }),
);

export default player;
