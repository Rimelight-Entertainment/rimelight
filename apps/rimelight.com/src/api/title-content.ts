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
export type Refused = "outdated" | "unregistered" | "no-release" | "revoked" | "maintenance";
type NoFit = { refused: Refused };

// Hyperdrive answers a repeated query from its cache, unless it asks for the time. What decides who may play now asks for it.

/**
 * The newest release that has been in one of the channels and fits the build, or why there is none. `build` is the release in
 * the build's lock file, and `fingerprint` that of the code on its side. On live, a build must be registered and no older than
 * the last game update. During maintenance there is none for players. `staff`, which a server counts as, gets one again once the
 * old servers are gone: that of the maintenance, if it has one.
 */
export async function fittingRelease(
  title: TitleSlug,
  environment: GameEnvironment,
  channels: readonly string[],
  side: Side,
  fingerprint: string,
  build: string,
  staff: boolean,
): Promise<Fitting | NoFit> {
  const sql = getSql();
  try {
    let next: string | null = null;
    if (environment === "live") {
      const [closed] = await sql`SELECT m.release_id::text AS release, g.version,
          m.switched_at IS NOT NULL OR (m.release_id IS NULL AND m.finish_by <= now()) AS ready
        FROM gc_maintenance m LEFT JOIN gc_releases g ON g.id = m.release_id
        WHERE m.title = ${title} AND m.ended_at IS NULL`;
      if (closed && !(staff && closed["ready"] === true)) return { refused: "maintenance" };
      next = (closed?.["release"] as string | null | undefined) ?? null;
      const [last] =
        await sql`SELECT version FROM gc_releases WHERE title = ${title} AND status = 'live'
        AND class = 'game' AND live_at <= now() ORDER BY position DESC LIMIT 1`;
      const newest = next === null ? last?.["version"] : closed?.["version"];
      if (isOutdated(build, (newest as string | undefined) ?? null)) return { refused: "outdated" };
      const [known] =
        await sql`SELECT 1 FROM gc_game_builds WHERE title = ${title} AND release = ${build} AND created_at <= now()
        AND CASE WHEN ${side}::text = 'server' THEN server_fingerprint ELSE client_fingerprint END = ${fingerprint}`;
      if (!known) return { refused: "unregistered" };
    }
    // One that may be played comes before one that was revoked, which only tells why there is none.
    const [row] =
      next === null
        ? await sql`SELECT g.version, g.rc, g.status, g.server_pack, g.client_pack, g.revoked_at IS NOT NULL AS revoked
      FROM gc_channel_history h JOIN gc_releases g ON g.id = h.release_id
      WHERE h.title = ${title} AND h.channel = ANY(string_to_array(${channels.join(",")}::text, ','))
        AND g.status <> 'dropped' AND h.changed_at <= now()
        AND CASE WHEN ${side}::text = 'server' THEN g.server_fingerprint ELSE g.client_fingerprint END = ${fingerprint}
      ORDER BY g.revoked_at IS NULL DESC, h.id DESC LIMIT 1`
        : await sql`SELECT g.version, g.rc, 'live' AS status, g.server_pack, g.client_pack, false AS revoked
      FROM gc_releases g WHERE g.id = ${next}::text::bigint AND g.created_at <= now()
        AND CASE WHEN ${side}::text = 'server' THEN g.server_fingerprint ELSE g.client_fingerprint END = ${fingerprint}`;
    if (!row) return { refused: "no-release" };
    if (row["revoked"] === true) return { refused: "revoked" };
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

/** Whether players can't get in to the live game now. */
export async function inMaintenance(
  title: TitleSlug,
  environment: GameEnvironment,
): Promise<boolean> {
  if (environment !== "live") return false;
  const sql = getSql();
  try {
    const rows =
      await sql`SELECT now() FROM gc_maintenance WHERE title = ${title} AND ended_at IS NULL`;
    return rows.length > 0;
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

/**
 * What a server that plays a release can't write: everything (null), or whatever names one of these records. A block of a
 * record ends with a release that was made later and changes that record. Dev builds have no blocks.
 */
export async function blockedRecords(
  title: TitleSlug,
  release: string | undefined,
): Promise<string[] | null> {
  const name = release === undefined ? null : releaseName(release);
  if (name !== null && "dev" in name) return [];
  const sql = getSql();
  try {
    const rows = await sql`WITH own AS (
        SELECT g.id, COALESCE(g.position, b.position, 0) AS upto
        FROM gc_releases g LEFT JOIN gc_releases b ON b.id = g.base_id
        WHERE g.title = ${title} AND g.version = ${name?.version ?? null}::text
          AND (${name?.rc ?? null}::int IS NULL OR g.rc = ${name?.rc ?? null}::int)
        ORDER BY g.status = 'live' DESC, g.status <> 'dropped' DESC, g.id DESC LIMIT 1)
      SELECT k.record_id::text AS record FROM gc_blocks k LEFT JOIN own ON true
      WHERE k.title = ${title} AND k.lifted_at IS NULL AND k.created_at <= now()
        AND (k.release_id = own.id OR (k.record_id IS NOT NULL AND NOT EXISTS (
          SELECT 1 FROM gc_release_items i JOIN gc_releases p ON p.id = i.release_id
          WHERE i.record_id = k.record_id AND p.created_at > k.created_at
            AND (p.id = own.id OR p.position <= own.upto))))`;
    const records = rows.map((r) => r["record"] as string | null);
    return records.includes(null) ? null : (records as string[]);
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
    // The live release, or the one before it when that was revoked.
    const [row] = await sql`SELECT now(),
        COALESCE(${hash} = (SELECT g.client_pack FROM gc_releases g WHERE g.title = ${title} AND g.status = 'live'
          AND g.revoked_at IS NULL ORDER BY g.position DESC LIMIT 1), false)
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
        : await sql`SELECT g.rules_pack, g.status FROM gc_releases g WHERE g.title = ${title} AND g.version = ${wanted.version}
            AND (${wanted.rc}::int IS NULL OR g.rc = ${wanted.rc}::int)
            AND (g.status = 'live' OR EXISTS (SELECT 1 FROM gc_maintenance m WHERE m.release_id = g.id
              AND m.switched_at <= now() AND m.ended_at IS NULL) OR (${unreleased}::bool AND ${wanted.rc}::int IS NOT NULL AND EXISTS (
              SELECT 1 FROM gc_channel_history h WHERE h.release_id = g.id AND h.channel IN ('hotfix', 'next'))))`;
    const pack = rows[0] ? await env.SPACE_BLOB.get(packKey(String(rows[0]["rules_pack"]))) : null;
    if (pack === null) return null;
    const rules = rulesOfPack(await pack.json<RulesPack>());
    // One that is only being checked in maintenance may still be given up.
    if (environment === "test" || rows[0]!["status"] === "live") {
      if (cache.size >= CACHED) cache.delete(cache.keys().next().value!);
      cache.set(name, rules);
    }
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
