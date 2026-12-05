/**
 * Pure helpers for the one-shot move of the old CMS media library (media_assets, bytes in the R2 binding BLOB under
 * `content/<uuid>/<name>`) into the org drive. The routes that served it are gone; the migration (drive.ts
 * migrateMediaBatch) still needs to recognise the old references in stored content. Kept apart so the tests load
 * without the Workers runtime or the database module. Drop this file with the table (drizzle/20261204140000_drop_media_assets).
 */

export const MEDIA_KEY_PREFIX = "content/";
export const MEDIA_FILE_ROUTE = "/content/media/file/";

/** The public URL the old media library served a stored key at (what ImageBlock.src held). */
export function mediaFileUrl(storageKey: string): string {
  return `/v1${MEDIA_FILE_ROUTE}${storageKey}`;
}

/**
 * The storage key from a request path that contains `/content/media/file/<key>`, each segment URL-decoded. Null when
 * the path has no such part, a segment is malformed, or the key would leave the content/ prefix (no `..`, no empty
 * segments).
 */
export function mediaKeyFromPath(path: string): string | null {
  const i = path.indexOf(MEDIA_FILE_ROUTE);
  if (i < 0) return null;
  const segments = path
    .slice(i + MEDIA_FILE_ROUTE.length)
    .split("/")
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return null;
      }
    });
  if (segments.some((s) => s === null || s === "" || s === "." || s === "..")) return null;
  const key = (segments as string[]).join("/");
  if (!key.startsWith(MEDIA_KEY_PREFIX) || key.includes("\\")) return null;
  return key;
}

/** What a legacy media row can be referenced by: its id, or its storage key (in a path or bare). */
export type LegacyMediaRefs = {
  /** media_assets.id -> the replacement value (a drive URI). */
  byId: ReadonlyMap<string, string>;
  /** media_assets.storage_key -> the replacement value. */
  byKey: ReadonlyMap<string, string>;
};

/** The replacement for one string, or null when it is not a legacy media reference. */
function legacyReplacement(s: string, refs: LegacyMediaRefs): string | null {
  const byId = refs.byId.get(s);
  if (byId !== undefined) return byId;
  const bare = refs.byKey.get(s);
  if (bare !== undefined) return bare;
  const key = mediaKeyFromPath(s);
  if (key !== null) return refs.byKey.get(key) ?? null;
  return null;
}

/**
 * Replaces every legacy media reference in a JSON value (strings at any depth: an id, a storage key, or a URL with
 * the /content/media/file/ path). `changed` says whether anything was replaced. Pure: the input is not mutated.
 */
export function rewriteLegacyMedia(
  value: unknown,
  refs: LegacyMediaRefs,
): { value: unknown; changed: boolean } {
  if (typeof value === "string") {
    const next = legacyReplacement(value, refs);
    return next === null ? { value, changed: false } : { value: next, changed: true };
  }
  if (Array.isArray(value)) {
    let changed = false;
    const items = value.map((item) => {
      const r = rewriteLegacyMedia(item, refs);
      changed = changed || r.changed;
      return r.value;
    });
    return { value: items, changed };
  }
  if (value !== null && typeof value === "object") {
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      const r = rewriteLegacyMedia(item, refs);
      changed = changed || r.changed;
      out[key] = r.value;
    }
    return { value: out, changed };
  }
  return { value, changed: false };
}
