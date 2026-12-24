import { getSql } from "#db";
import { capsOfRules, packKey, type RulesPack, type TitleCaps } from "#space/game-content-logic.ts";
import { currencyCapsFor } from "./title-currencies";
import { itemCapsFor } from "./title-items";
import type { TitleSlug } from "./titles";

/** Caps by release. A release never changes, so an entry is never out of date. */
const cache = new Map<string, TitleCaps>();
const CACHED = 8;

async function capsOfRelease(
  env: Env,
  title: TitleSlug,
  release: string,
): Promise<TitleCaps | null> {
  const name = `${title}/${release}`;
  const known = cache.get(name);
  if (known) return known;
  // Only builds pulled from drafts exist so far. They are for the local copy, so the live API doesn't know them.
  const id = /^dev-([1-9]\d{0,14})$/.exec(release)?.[1];
  if (id === undefined || env.GAME_CONTENT_DEV_BUILDS !== "true") return null;
  const sql = getSql();
  try {
    const rows =
      await sql`SELECT rules_pack FROM gc_dev_builds WHERE title = ${title} AND id = ${id}::text::bigint`;
    const pack = rows[0] ? await env.SPACE_BLOB.get(packKey(String(rows[0]["rules_pack"]))) : null;
    if (pack === null) return null;
    const caps = capsOfRules(await pack.json<RulesPack>());
    if (cache.size >= CACHED) cache.delete(cache.keys().next().value!);
    cache.set(name, caps);
    return caps;
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

/**
 * The caps the caller's build plays by: those of `release`, its `X-Content-Release` header. A build from before releases
 * sends none and gets the built-in lists, until Items and Currencies are cut over. Null when the release is unknown.
 */
export async function titleCaps(
  env: Env,
  title: TitleSlug,
  release: string | undefined,
): Promise<TitleCaps | null> {
  if (release === undefined) {
    return { currencies: currencyCapsFor(title), items: itemCapsFor(title) };
  }
  return capsOfRelease(env, title, release);
}
