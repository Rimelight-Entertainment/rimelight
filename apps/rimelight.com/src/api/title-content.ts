import { getSql, type GameEnvironment } from "#db";
import {
  isOutdated,
  packKey,
  releaseName,
  rulesOfPack,
  type RulesPack,
  type TitleRules,
} from "#space/game-content-logic.ts";
import { currencyCapsFor } from "./title-currencies";
import { itemCapsFor } from "./title-items";
import type { TitleSlug } from "./titles";

export type Side = "server" | "client";
type Fitting = { release: string; serverPack: string; clientPack: string };
type NoFit = { refused: "outdated" | "unregistered" | "no-release" };

/**
 * The newest release that has been in one of the channels and fits the build, or why there is none. `build` is the release in
 * the build's lock file, and `fingerprint` that of the code on its side. On live, a build must be registered and no older than
 * the last game update.
 */
export async function fittingRelease(
  title: TitleSlug,
  environment: GameEnvironment,
  channels: readonly string[],
  side: Side,
  fingerprint: string,
  build: string,
): Promise<Fitting | NoFit> {
  const sql = getSql();
  try {
    if (environment === "live") {
      const [last] =
        await sql`SELECT version FROM gc_releases WHERE title = ${title} AND status = 'live'
        AND class = 'game' ORDER BY position DESC LIMIT 1`;
      if (isOutdated(build, last ? String(last["version"]) : null)) return { refused: "outdated" };
      const [known] =
        await sql`SELECT 1 FROM gc_game_builds WHERE title = ${title} AND release = ${build}
        AND CASE WHEN ${side}::text = 'server' THEN server_fingerprint ELSE client_fingerprint END = ${fingerprint}`;
      if (!known) return { refused: "unregistered" };
    }
    const [row] = await sql`SELECT g.version, g.rc, g.status, g.server_pack, g.client_pack
      FROM gc_channel_history h JOIN gc_releases g ON g.id = h.release_id
      WHERE h.title = ${title} AND h.channel = ANY(string_to_array(${channels.join(",")}::text, ','))
        AND g.status <> 'dropped'
        AND CASE WHEN ${side}::text = 'server' THEN g.server_fingerprint ELSE g.client_fingerprint END = ${fingerprint}
      ORDER BY h.id DESC LIMIT 1`;
    if (!row) return { refused: "no-release" };
    const version = String(row["version"]);
    return {
      release: row["status"] === "live" ? version : `${version}-rc.${String(row["rc"])}`,
      serverPack: String(row["server_pack"]),
      clientPack: String(row["client_pack"]),
    };
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

/** The newest build of the dev channel, if its fingerprint fits. */
export async function devRelease(
  title: TitleSlug,
  side: Side,
  fingerprint: string,
): Promise<Fitting | NoFit> {
  const sql = getSql();
  try {
    const [row] =
      await sql`SELECT id::text AS id, server_pack, client_pack, server_fingerprint, client_fingerprint
      FROM gc_dev_builds WHERE title = ${title} AND branch IS NULL ORDER BY id DESC LIMIT 1`;
    if (row?.[`${side}_fingerprint`] !== fingerprint) return { refused: "no-release" };
    return {
      release: `dev-${String(row["id"])}`,
      serverPack: String(row["server_pack"]),
      clientPack: String(row["client_pack"]),
    };
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

/**
 * What a pack is to someone who asks for it: `open` for any player of the environment, `older` for one that only players of a
 * server that still uses it may have, `staff` for any other pack the game can load, and null when there is none.
 */
export async function packAccess(
  title: TitleSlug,
  environment: GameEnvironment,
  hash: string,
): Promise<"open" | "older" | "staff" | null> {
  const sql = getSql();
  try {
    const test = environment === "test";
    const [row] = await sql`SELECT
        EXISTS (SELECT 1 FROM gc_channels h JOIN gc_releases g ON g.id = h.release_id
          WHERE h.title = ${title} AND h.channel = 'live' AND g.client_pack = ${hash})
        OR (${test}::bool AND EXISTS (SELECT 1 FROM gc_channel_history h JOIN gc_releases g ON g.id = h.release_id
          WHERE h.title = ${title} AND g.client_pack = ${hash})) AS open,
        EXISTS (SELECT 1 FROM gc_releases WHERE title = ${title} AND status = 'live' AND client_pack = ${hash}) AS older,
        EXISTS (SELECT 1 FROM gc_releases WHERE title = ${title} AND ${hash} IN (server_pack, client_pack))
        OR EXISTS (SELECT 1 FROM gc_dev_builds WHERE title = ${title} AND ${hash} IN (server_pack, client_pack)) AS staff`;
    return row!["open"] ? "open" : row!["older"] ? "older" : row!["staff"] ? "staff" : null;
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

/** Rules by release. A release never changes, so an entry is never out of date. */
const cache = new Map<string, TitleRules>();
const CACHED = 8;

async function rulesOfRelease(
  env: Env,
  title: TitleSlug,
  release: string,
  environment: GameEnvironment,
): Promise<TitleRules | null> {
  const name = `${environment}/${title}/${release}`;
  const known = cache.get(name);
  if (known) return known;
  const wanted = releaseName(release);
  if (wanted === null) return null;
  // Unreleased content never touches live player state.
  const unreleased = environment === "test";
  if ("dev" in wanted && !unreleased) return null;
  const sql = getSql();
  try {
    // A candidate counts once it was in a test slot. After it went live, its own name still works, because a build may have it.
    const rows =
      "dev" in wanted
        ? await sql`SELECT rules_pack FROM gc_dev_builds WHERE title = ${title} AND id = ${wanted.dev}::text::bigint`
        : await sql`SELECT g.rules_pack FROM gc_releases g WHERE g.title = ${title} AND g.version = ${wanted.version}
            AND (${wanted.rc}::int IS NULL OR g.rc = ${wanted.rc}::int)
            AND (g.status = 'live' OR (${unreleased}::bool AND ${wanted.rc}::int IS NOT NULL AND EXISTS (
              SELECT 1 FROM gc_channel_history h WHERE h.release_id = g.id AND h.channel IN ('hotfix', 'next'))))`;
    const pack = rows[0] ? await env.SPACE_BLOB.get(packKey(String(rows[0]["rules_pack"]))) : null;
    if (pack === null) return null;
    const rules = rulesOfPack(await pack.json<RulesPack>());
    if (cache.size >= CACHED) cache.delete(cache.keys().next().value!);
    cache.set(name, rules);
    return rules;
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

/**
 * The rules the caller's build plays by: those of `release`, its `X-Content-Release` header. A build from before releases
 * sends none and gets only the built-in caps, until Items and Currencies are cut over. Null when the release is unknown.
 */
export async function titleRules(
  env: Env,
  title: TitleSlug,
  release: string | undefined,
  environment: GameEnvironment,
): Promise<TitleRules | null> {
  if (release === undefined) {
    return {
      ...rulesOfPack({ types: {} }),
      currencies: currencyCapsFor(title),
      items: itemCapsFor(title),
    };
  }
  return rulesOfRelease(env, title, release, environment);
}
