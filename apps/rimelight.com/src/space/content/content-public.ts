/**
 * Public read API for the website (decision 0049): the published, Public content the website shows. Mounted under /v1 by
 * the Space API (api.ts registers the default export). No session: anyone may read. The website reads it through the
 * `content` client (src/content/client.ts).
 *
 *   GET /content/public/collections/:collection          list: { entries, total }
 *   GET /content/public/collections/:collection/:slug    one: { entry }; a `.md` suffix renders Markdown
 *   GET /content/public/docs/nav                         sidebar: { config }
 *   GET /content/public/taxonomies/:taxonomy             terms: { terms }
 *   GET /content/public/bylines/:slug                    byline: { byline }
 *   GET /content/public/search                           array of hits
 * Mentions have no route of their own: every entry response has its mentions filled (see fillMentions).
 *
 * - Entry (PublicEntry): id, collection (= pages.type), slug, title, description, tags, bylines (the jsonb columns as
 *   stored), publishedAt (= posted_at), updatedAt (= updated_at), blocks and properties (from pages.content, the
 *   published read cache), terms ({ taxonomy, slug, label }). Dates are ISO strings. `content=false` on a list returns
 *   blocks [] and properties {}.
 * - Blocks: filterBlocks(blocks, readerRoles, "public") from content-access.ts. Blocks with visibility "internal" are
 *   always dropped. Role- and permission-gated blocks are shown to a signed-in website reader who has the role (the
 *   website session's roles, or `member` when it has none; owner, 2026-11-23) and dropped for anonymous readers.
 *   Children are filtered too. A response filtered for a signed-in reader is `private, no-store`.
 * - Terms: id, taxonomy, slug, label, name, description, parentId, displayOrder, count, postCount, createdAt, updatedAt.
 *   `count` and `postCount` count only Public, published, undeleted entries.
 * - Mentions: stored mentions carry only entryId and snapshots. Each one is filled with its collection's colour, the
 *   target's current title and slug, and an href only when the target is Public and published and undeleted. A
 *   target that is not public keeps its stored slug and title (no lookup of an Internal page's title), and gets no href.
 * - Search: publishing a page writes its row in search_index (indexPage). Type, address and visibility are read from the
 *   page at query time, so changing them needs no new index.
 *
 * Caching: 60 s for entries and lists, 300 s for nav, taxonomies and bylines, 30 s for search, 3600 s for Markdown.
 * Error responses are not cached.
 */
import { Hono } from "hono";
import { buildDocsNavFromPages } from "#content/docs/nav.ts";
import { renderPageAsMarkdown } from "#content/docs/page-markdown.ts";
import { entryHref, resolveLabel } from "#content/labels.ts";
import { getSql } from "#db/index.ts";
import { ambientEnv, getAuth0Config } from "#auth/auth0";
import { getSession } from "#auth/session";
import { apiError, badRequest, json, type Row, type Sql, UUID } from "#space/canvas-access.ts";
import { driveEnv, publicEntryMedia } from "#space/drive.ts";

import {
  type PublicTermRef,
  type PublicEntry,
  type MentionTarget,
  type CollectionInfo,
  objectOf,
  cacheControl,
  cacheControlFor,
  readerRolesFor,
  entryFromRow,
  pageSearchText,
  termView,
  bylineView,
  mentionIds,
  fillMentions,
  pageTypeKey,
} from "./content-public-logic.ts";

type Localized = Record<string, string>;

/* ---------- SQL ---------- */

/** The public filter: not trashed or archived, status = 'published', visibility = 'Public', plus optional type and taxonomy. */
function publicWhere(
  sql: Sql,
  collection: string | null,
  taxonomy: { taxonomy: string; term: string } | null,
) {
  const type = collection === null ? sql`` : sql`AND p.type = ${collection}`;
  const term = taxonomy
    ? sql`AND p.id IN (SELECT ptt.page_id FROM page_taxonomy_terms ptt
         JOIN taxonomy_terms t ON t.id = ptt.term_id
         WHERE t.taxonomy = ${taxonomy.taxonomy} AND t.slug = ${taxonomy.term})`
    : sql``;
  return sql`NOT p.is_trashed AND NOT p.is_archived AND p.status = 'published' AND p.visibility = 'Public' ${type} ${term}`;
}

/** The ORDER BY of a list. Keys are fixed here, never taken from the query string. */
function orderClause(sql: Sql, key: string) {
  switch (key) {
    case "updated":
      return sql`coalesce(p.updated_at, p.created_at) DESC`;
    case "created":
      return sql`p.created_at DESC`;
    case "title":
      return sql`cast(p.title AS text) ASC`;
    case "slug":
      return sql`p.slug ASC`;
    case "type":
      return sql`p.type ASC, coalesce(p.updated_at, p.created_at) DESC`;
    default:
      return sql`p.posted_at DESC NULLS LAST, p.created_at DESC`;
  }
}

const ORDER_KEYS = ["posted", "updated", "created", "title", "slug", "type"];

/** Column list shared by the entry queries (the `Row` shape entryFromRow reads). */
function entryColumns(sql: Sql) {
  return sql`p.id::text AS id, p.type, p.slug, p.title, p.description, p.tags, p.bylines, p.content, p.posted_at, p.updated_at`;
}

/** The terms of many entries, grouped by entry id (one query). */
async function termsFor(sql: Sql, ids: string[]): Promise<Map<string, PublicTermRef[]>> {
  const out = new Map<string, PublicTermRef[]>();
  if (!ids.length) return out;
  const rows = await sql`SELECT ptt.page_id::text AS page_id, t.taxonomy, t.slug, t.label
    FROM page_taxonomy_terms ptt
    JOIN taxonomy_terms t ON t.id = ptt.term_id
    WHERE ptt.page_id = ANY(${ids}::uuid[])
    ORDER BY t.display_order ASC, t.slug ASC`;
  for (const r of rows) {
    const list = out.get(String(r["page_id"])) ?? [];
    list.push({
      taxonomy: String(r["taxonomy"]),
      slug: String(r["slug"]),
      label: r["label"] as Localized | string,
    });
    out.set(String(r["page_id"]), list);
  }
  return out;
}

/** Fills the mentions of the entries from their targets and the collection table (two queries, none if no mentions). */
async function fillEntryMentions<T extends PublicEntry>(
  sql: Sql,
  entries: T[],
  locale: string,
): Promise<T[]> {
  const ids = mentionIds(entries);
  if (!ids.length) return entries;
  const [targetRows, collectionRows] = await Promise.all([
    sql`SELECT p.id::text AS id, p.type, p.collection, p.slug, p.title, p.status, p.visibility, p.is_trashed,
        p.is_archived
      FROM pages p WHERE p.id = ANY(${ids}::uuid[])`,
    sql`SELECT collection, slug, color, features FROM content_types`,
  ]);
  const targets = new Map<string, MentionTarget>(
    targetRows.map((r) => [
      String(r["id"]),
      {
        collection: String(r["type"]),
        pageCollection: String(r["collection"]),
        slug: String(r["slug"]),
        title: r["title"],
        public:
          r["is_trashed"] !== true &&
          r["is_archived"] !== true &&
          r["status"] === "published" &&
          r["visibility"] === "Public",
      },
    ]),
  );
  const collections = new Map<string, CollectionInfo>(
    collectionRows.map((r) => [
      pageTypeKey(String(r["collection"]), String(r["slug"])),
      {
        color: (r["color"] as string | null) ?? null,
        features: objectOf(r["features"]),
      },
    ]),
  );
  return fillMentions(entries, targets, collections, locale);
}

/** One public entry by id or by slug within a collection. */
async function loadPublicEntry(sql: Sql, collection: string, key: string): Promise<Row | null> {
  const rows = UUID.test(key)
    ? await sql`SELECT ${entryColumns(sql)} FROM pages p
        WHERE p.id = ${key}::text::uuid AND ${publicWhere(sql, null, null)}`
    : await sql`SELECT ${entryColumns(sql)} FROM pages p
        WHERE p.slug = ${key} AND p.type = ${collection} AND ${publicWhere(sql, null, null)}`;
  return (rows[0] as Row | undefined) ?? null;
}

/* ---------- routes ---------- */

const pub = new Hono();

/** A JSON response with shared cache headers (json() alone sends no-store). */
function cached(body: unknown, seconds = 60): Response {
  const res = json(body);
  res.headers.set("Cache-Control", cacheControl(seconds));
  return res;
}

/** An entry response: shared caching for anonymous readers, private when filtered for a signed-in reader. */
function entriesResponse(body: unknown, readerRoles: string[]): Response {
  const res = json(body);
  res.headers.set("Cache-Control", cacheControlFor(readerRoles));
  return res;
}

/**
 * The website reader's roles for role-restricted blocks, from the site's own sign-in (cookie or Auth0 bearer).
 * Any failure reads as anonymous.
 */
async function readerRoles(request: Request): Promise<string[]> {
  try {
    return readerRolesFor(await getSession(request, getAuth0Config(ambientEnv())));
  } catch (err) {
    console.warn("space public content: reader roles unavailable; reading as anonymous", err);
    return [];
  }
}

/** A query number, or the fallback when absent or not a number. */
function num(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  return Number.isNaN(n) ? fallback : n;
}

pub.get("/content/public/collections/:collection", async (c) => {
  const sql = getSql();
  const collection = c.req.param("collection");
  const locale = c.req.query("locale") ?? "en";
  const orderKey = c.req.query("orderBy") ?? "posted";
  if (!ORDER_KEYS.includes(orderKey)) {
    return badRequest(`orderBy is one of ${ORDER_KEYS.join(", ")}.`);
  }
  const limit = Math.min(Math.max(num(c.req.query("limit"), 50), 1), 1000);
  const offset = Math.max(num(c.req.query("offset"), 0), 0);
  const taxonomy = c.req.query("taxonomy");
  const term = c.req.query("term");
  const withContent = c.req.query("content") !== "false";
  const roles = await readerRoles(c.req.raw);
  const where = publicWhere(sql, collection, taxonomy && term ? { taxonomy, term } : null);

  const [rows, count] = await Promise.all([
    sql`SELECT ${entryColumns(sql)} FROM pages p
      WHERE ${where}
      ORDER BY ${orderClause(sql, orderKey)}
      LIMIT ${limit} OFFSET ${offset}`,
    sql`SELECT count(*)::int AS n FROM pages p WHERE ${where}`,
  ]);
  const terms = await termsFor(
    sql,
    rows.map((r) => String(r["id"])),
  );
  const entries = rows.map((r) =>
    entryFromRow(r as Row, terms.get(String(r["id"])) ?? [], withContent, roles),
  );
  const filled = await fillEntryMentions(sql, entries, locale);
  const resolved = await publicEntryMedia(driveEnv(), filled);
  return entriesResponse(
    { entries: resolved, total: Number((count[0] as Row | undefined)?.["n"] ?? 0) },
    roles,
  );
});

pub.get("/content/public/collections/:collection/:slug{.+}", async (c) => {
  const sql = getSql();
  const collection = c.req.param("collection");
  const raw = c.req.param("slug");
  const asMarkdown = raw.endsWith(".md");
  const key = asMarkdown ? raw.slice(0, -3) : raw;
  const locale = c.req.query("locale") ?? "en";

  const roles = await readerRoles(c.req.raw);
  const row = await loadPublicEntry(sql, collection, key);
  if (!row) {
    return asMarkdown
      ? new Response("Not Found", {
          status: 404,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        })
      : json({ entry: null }, 404);
  }
  const terms = await termsFor(sql, [String(row["id"])]);
  const [filled] = await fillEntryMentions(
    sql,
    [entryFromRow(row, terms.get(String(row["id"])) ?? [], true, roles)],
    locale,
  );
  if (!filled) return json({ entry: null }, 404);
  const [entry] = await publicEntryMedia(driveEnv(), [filled]);

  if (asMarkdown) {
    const url = new URL(c.req.url);
    return new Response(
      renderPageAsMarkdown(entry as unknown as Parameters<typeof renderPageAsMarkdown>[0], locale, {
        siteUrl: `${url.protocol}//${url.host}`,
      }),
      {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Cache-Control": roles.length ? "private, no-store" : "public, max-age=3600",
        },
      },
    );
  }
  return entriesResponse({ entry }, roles);
});

/** Sidebar navigation from a collection's Public, published entries (default collection "doc"). */
pub.get("/content/public/docs/nav", async (c) => {
  const sql = getSql();
  const collection = c.req.query("collection") ?? "doc";
  const rows = await sql`SELECT ${entryColumns(sql)} FROM pages p
    WHERE ${publicWhere(sql, collection, null)}
    ORDER BY p.slug ASC
    LIMIT 1000`;
  const entries = rows.map((r) => entryFromRow(r as Row));
  const basePath = c.req.query("basePath");
  return cached(
    {
      config: buildDocsNavFromPages(entries, {
        ...(basePath ? { basePath } : {}),
        locale: c.req.query("locale") ?? "en",
      }),
    },
    300,
  );
});

/** Terms of a taxonomy, with the count of Public, published entries that use each. */
pub.get("/content/public/taxonomies/:taxonomy", async (c) => {
  const sql = getSql();
  const rows = await sql`SELECT t.id::text AS id, t.taxonomy, t.slug, t.label, t.description,
      t.parent_id::text AS parent_id, t.display_order, t.created_at, t.updated_at,
      (SELECT count(*)::int FROM page_taxonomy_terms ptt
         JOIN pages p ON p.id = ptt.page_id
         WHERE ptt.term_id = t.id
           AND NOT p.is_trashed AND NOT p.is_archived AND p.status = 'published' AND p.visibility = 'Public') AS count
    FROM taxonomy_terms t
    WHERE t.taxonomy = ${c.req.param("taxonomy")}
    ORDER BY t.display_order ASC, t.slug ASC`;
  return cached({ terms: rows.map((r) => termView(r as Row)) }, 300);
});

/** A byline by slug or id. Bylines are public profiles, so there is no visibility filter. */
pub.get("/content/public/bylines/:slug", async (c) => {
  // UNSURE: `fields` and `socials` are returned whole. Check that no internal field lives there.
  const sql = getSql();
  const key = c.req.param("slug");
  const rows = UUID.test(key)
    ? await sql`SELECT id::text AS id, name, slug, website_url, bio, avatar, user_id, socials, metadata,
        is_guest, fields, created_at, updated_at, deleted_at
      FROM bylines WHERE deleted_at IS NULL AND (slug = ${key} OR id = ${key}::text::uuid) LIMIT 1`
    : await sql`SELECT id::text AS id, name, slug, website_url, bio, avatar, user_id, socials, metadata,
        is_guest, fields, created_at, updated_at, deleted_at
      FROM bylines WHERE deleted_at IS NULL AND slug = ${key} LIMIT 1`;
  const row = rows[0] as Row | undefined;
  if (!row) return apiError(404, "not_found", "There is no such byline.");
  return cached({ byline: bylineView(row) }, 300);
});

/**
 * Full-text search over Public, published entries. Query: q, collection,
 * limit (default 10, at most 50). Responds with an array of hits.
 */
pub.get("/content/public/search", async (c) => {
  const sql = getSql();
  const query = (c.req.query("q") ?? "").trim();
  const collection = c.req.query("collection") || null;
  const limit = Math.min(Math.max(num(c.req.query("limit"), 10), 1), 50);
  if (!query) return cached([], 30);

  // The tsquery terms: punctuation dropped, each word a prefix match.
  const tsq = query
    .replace(/[!|&():*'\\]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => `${t}:*`)
    .join(" & ");
  if (!tsq) return cached([], 30);

  const scope = collection ? sql`AND p.type = ${collection}` : sql``;
  const rows =
    await sql`SELECT s.title, s.source_id, p.type, p.slug, ct.features->'routable' AS routable,
      ts_rank(s.searchable_text, to_tsquery('simple', ${tsq})) AS rank,
      ts_headline('simple', s.body_content, to_tsquery('simple', ${tsq}),
        'StartSel=<mark>, StopSel=</mark>, MaxWords=24, MinWords=8') AS snippet
    FROM search_index s
    JOIN pages p ON p.id::text = s.source_id
    LEFT JOIN content_types ct ON ct.collection = p.collection AND ct.slug = p.type
    WHERE (s.searchable_text @@ to_tsquery('simple', ${tsq}) OR s.title ILIKE ${`%${query}%`})
      AND NOT p.is_trashed AND NOT p.is_archived AND p.status = 'published' AND p.visibility = 'Public'
      AND COALESCE(ct.features->>'search', 'true') <> 'false'
      ${scope}
    ORDER BY rank DESC, s.updated_at DESC
    LIMIT ${limit}`;
  return cached(
    rows.map((r) => ({
      title: r["title"],
      url: entryHref(r["routable"], { slug: String(r["slug"]), collection: String(r["type"]) }),
      sourceType: r["type"],
      sourceId: r["source_id"],
      snippet: r["snippet"],
      rank: Number(r["rank"]),
    })),
    30,
  );
});

/** Writes a published page's search row from its published content. Called on every publish. */
export async function indexPage(sql: Sql, pageId: string): Promise<void> {
  const [page] = await sql`SELECT type, slug, title, description, content FROM pages
    WHERE id = ${pageId}::text::uuid`;
  if (!page) return;
  const title = resolveLabel(page["title"]) || String(page["slug"]);
  const body = pageSearchText(page["description"], page["content"]);
  await sql`DELETE FROM search_index WHERE source_id = ${pageId}::text`;
  await sql`INSERT INTO search_index (source_type, source_id, title, url, body_content, searchable_text)
    VALUES (${page["type"] as string}::text, ${pageId}::text, ${title}::text, ${page["slug"] as string}::text,
      ${body}::text, setweight(to_tsvector('simple', ${title}::text), 'A') ||
        setweight(to_tsvector('simple', ${body}::text), 'B'))`;
}

export default pub;
