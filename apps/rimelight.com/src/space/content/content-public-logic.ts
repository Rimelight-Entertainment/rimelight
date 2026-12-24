/**
 * Pure helpers of the public read API (content-public.ts): row mapping, mention filling, colours and hrefs.
 * Kept apart from the routes so tests can load them without the Workers runtime.
 */
import { UUID, type Row } from "#space/canvas-access.ts";
import { collectionColor, entryHref, resolveLabel } from "#content/labels.ts";
import { richTextToPlain } from "#content/richtext.ts";
import { textKind } from "./collab/registry.ts";
import { type ContentBlock, filterBlocks } from "./content-access.ts";

/* ---------- types ---------- */

type Localized = Record<string, string>;

/** A taxonomy term as an entry carries it: the taxonomy, its slug and its label. */
export type PublicTermRef = { taxonomy: string; slug: string; label: Localized | string };

/** An entry as the website reads it (mentions filled). */
export type PublicEntry = {
  id: string;
  collection: string;
  slug: string;
  title: Localized;
  description: Localized | null;
  tags: unknown[];
  bylines: unknown[];
  publishedAt: string | null;
  updatedAt: string | null;
  blocks: ContentBlock[];
  properties: Record<string, unknown>;
  terms: PublicTermRef[];
};

/** A stored mention: a reference to an entry, with snapshots that delivery replaces. */
export type MentionNode = {
  type: "mention";
  entryId: string;
  collection?: string;
  slug?: string;
  title?: string;
  color?: string;
  href?: string;
  [key: string]: unknown;
};

/** What delivery needs from the target of a mention. `public` is true only for a Public, published, undeleted page. */
/** A mention's target page. `collection` is its page type; `pageCollection` is its collection (wiki, blog, ...). */
export type MentionTarget = {
  collection: string;
  pageCollection: string;
  slug: string;
  title: unknown;
  public: boolean;
};

/** A collection (content type) as mentions need it: its explicit colour, and its features (routable). */
export type CollectionInfo = { color: string | null; features: Record<string, unknown> };

/** The key of a page type in a CollectionInfo map: page types are unique within their collection. */
export const pageTypeKey = (pageCollection: string, pageType: string) =>
  `${pageCollection}/${pageType}`;

/* ---------- pure helpers (unit tested: test/space-content-public.test.ts) ---------- */

/** A jsonb object as the driver returns it (already parsed). Anything else, text included, is `{}`. */
export function objectOf(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** A jsonb array as the driver returns it (already parsed). Anything else, text included, is `[]`. */
export function arrayOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** An ISO string for a timestamp, or null. */
export function isoOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(value as string);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** The shared Cache-Control value for `seconds`. */
export function cacheControl(seconds = 60): string {
  return `public, max-age=${seconds}, s-maxage=${seconds * 5}, stale-while-revalidate=86400`;
}

/**
 * The roles a website reader's role-restricted blocks are checked against (owner, 2026-11-23: shown when
 * signed in). Anonymous: none. Signed in: the session's roles, or `member` when it has none.
 */
export function readerRolesFor(session: { roles?: unknown } | null): string[] {
  if (!session) return [];
  const roles = Array.isArray(session.roles)
    ? session.roles.filter((r): r is string => typeof r === "string" && r !== "")
    : [];
  return roles.length ? roles : ["member"];
}

/**
 * Cache-Control for a response: shared caching for anonymous readers; never stored by a shared cache when the
 * response was filtered for a signed-in reader's roles.
 */
export function cacheControlFor(readerRoles: string[], seconds = 60): string {
  return readerRoles.length ? "private, no-store" : cacheControl(seconds);
}

/** A row of the Public, published, undeleted pages (the public filter, as SQL in publicWhere) as a public entry. */
export function entryFromRow(
  row: Row,
  terms: PublicTermRef[] = [],
  withContent = true,
  readerRoles: string[] = [],
): PublicEntry {
  const content = objectOf(row["content"]) as {
    blocks?: unknown;
    properties?: Record<string, unknown>;
  };
  const blocks =
    withContent && Array.isArray(content.blocks)
      ? filterBlocks(content.blocks as ContentBlock[], readerRoles, "public")
      : [];
  return {
    id: String(row["id"]),
    collection: String(row["type"]),
    slug: String(row["slug"]),
    title: (row["title"] as Localized | null) ?? { en: "" },
    description: (row["description"] as Localized | null) ?? null,
    tags: arrayOf(row["tags"]),
    bylines: arrayOf(row["bylines"]),
    publishedAt: isoOrNull(row["posted_at"]),
    updatedAt: isoOrNull(row["updated_at"]),
    blocks,
    properties: withContent ? (content.properties ?? {}) : {},
    terms,
  };
}

/** A taxonomy term row (with its Public published count). */
export function termView(row: Row) {
  const label = row["label"] as Localized | string;
  const count = Number(row["count"] ?? 0);
  return {
    id: String(row["id"]),
    taxonomy: String(row["taxonomy"]),
    slug: String(row["slug"]),
    label,
    name: resolveLabel(label),
    description: (row["description"] as Localized | string | null) ?? null,
    parentId: (row["parent_id"] as string | null) ?? null,
    displayOrder: Number(row["display_order"] ?? 0),
    count,
    postCount: count,
    createdAt: isoOrNull(row["created_at"]),
    updatedAt: isoOrNull(row["updated_at"]),
  };
}

/** A byline row in camelCase. */
export function bylineView(row: Row) {
  return {
    id: String(row["id"]),
    name: row["name"],
    slug: row["slug"],
    websiteUrl: (row["website_url"] as string | null) ?? null,
    bio: (row["bio"] as string | null) ?? null,
    avatar: (row["avatar"] as string | null) ?? null,
    userId: (row["user_id"] as string | null) ?? null,
    socials: objectOf(row["socials"]),
    metadata: objectOf(row["metadata"]),
    isGuest: row["is_guest"] === true || row["is_guest"] === "t",
    fields: objectOf(row["fields"]),
    createdAt: isoOrNull(row["created_at"]),
    updatedAt: isoOrNull(row["updated_at"]),
    deletedAt: isoOrNull(row["deleted_at"]),
  };
}

const isMention = (v: unknown): v is MentionNode =>
  !!v &&
  typeof v === "object" &&
  (v as { type?: unknown }).type === "mention" &&
  typeof (v as { entryId?: unknown }).entryId === "string";

function collectMentions(value: unknown, out: MentionNode[]): void {
  if (Array.isArray(value)) value.forEach((v) => collectMentions(v, out));
  else if (isMention(value)) out.push(value);
  else if (value && typeof value === "object")
    Object.values(value).forEach((v) => collectMentions(v, out));
}

function rewriteMentions(value: unknown, fn: (m: MentionNode) => MentionNode): unknown {
  if (Array.isArray(value)) return value.map((v) => rewriteMentions(v, fn));
  if (isMention(value)) return fn(value);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = rewriteMentions(v, fn);
    return out;
  }
  return value;
}

/** The ids of the mentioned entries (valid UUIDs only) in the blocks and properties of the given entries. */
export function mentionIds(entries: { blocks: unknown[]; properties: unknown }[]): string[] {
  const found: MentionNode[] = [];
  for (const e of entries) collectMentions([e.blocks, e.properties], found);
  return [...new Set(found.map((m) => m.entryId))].filter((id) => UUID.test(id));
}

/**
 * Fills every mention in the entries from its target. A Public, published target gets its
 * current title and slug and an href; any other target keeps its stored slug and title and gets no href. The colour
 * is the collection's colour, derived from the slug when the collection has none.
 */
export function fillMentions<
  T extends { blocks: ContentBlock[]; properties: Record<string, unknown> },
>(
  entries: T[],
  targets: Map<string, MentionTarget>,
  collections: Map<string, CollectionInfo>,
  locale = "en",
): T[] {
  const fill = (m: MentionNode): MentionNode => {
    const target = targets.get(m.entryId);
    const collection = target ? target.collection : (m.collection ?? "");
    const def = target
      ? collections.get(pageTypeKey(target.pageCollection, collection))
      : undefined;
    const { href: _href, color: _color, ...stored } = m;
    let slug = m.slug;
    let title = m.title;
    // This keeps an Internal page's title
    // and slug out of public output; the stored snapshot (already in the content) is what remains.
    if (target?.public) {
      slug = target.slug.replace(/^\/+/, "");
      const current = resolveLabel(target.title as Localized | string, locale);
      if (current) title = current;
    }
    const routable = def?.features["routable"] ?? true;
    return {
      ...stored,
      collection,
      ...(slug !== undefined ? { slug } : {}),
      ...(title ? { title } : {}),
      color: collectionColor(collection, def?.color),
      ...(target?.public ? { href: entryHref(routable, { slug: slug ?? "", collection }) } : {}),
    };
  };
  return entries.map((item) => ({
    ...item,
    blocks: rewriteMentions(item.blocks, fill) as ContentBlock[],
    properties: rewriteMentions(item.properties, fill) as Record<string, unknown>,
  }));
}

/** The text of a string, of rich text, or of every language of a per-language map of them. */
function plainText(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return [richTextToPlain(value)];
  if (value && typeof value === "object") return Object.values(value).flatMap(plainText);
  return [];
}

/** Longest text kept for one page's search row. */
const SEARCH_TEXT_MAX = 100_000;

/**
 * The searchable text of a page: its description and the text of its blocks, in every language. Only what an anonymous
 * reader sees is included, because search results show snippets of it.
 */
export function pageSearchText(description: unknown, content: unknown): string {
  const out = plainText(description);
  const walk = (blocks: ContentBlock[]) => {
    for (const block of blocks) {
      for (const [prop, value] of Object.entries(objectOf(block["props"]))) {
        if (textKind(String(block["type"]), prop)) out.push(...plainText(value));
      }
      if (Array.isArray(block.children)) walk(block.children);
    }
  };
  walk(filterBlocks(arrayOf(objectOf(content)["blocks"]) as ContentBlock[], [], "public"));
  return out.filter(Boolean).join("\n").slice(0, SEARCH_TEXT_MAX);
}
