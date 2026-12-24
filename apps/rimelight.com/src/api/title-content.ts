import { getSql, type GameEnvironment } from "#db";
import {
  packKey,
  releaseName,
  rulesOfPack,
  type RulesPack,
  type TitleRules,
} from "#space/game-content-logic.ts";
import { currencyCapsFor } from "./title-currencies";
import { itemCapsFor } from "./title-items";
import type { TitleSlug } from "./titles";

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
