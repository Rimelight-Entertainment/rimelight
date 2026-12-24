/**
 * Rimelight Space content routes, part 1 (CMS.3, decision 0049): the page types and pages.
 * Mounted under /v1 by the Space API. Access rules are in content-access.ts.
 *
 *   GET    /v1/content/page-types?collection=            -> { pageTypes: [...] }
 *   GET    /v1/content/pages?scopeKind=&scopeId=&collection=&type=&state=active|archived|trashed
 *                                                         -> { pages: [...] }
 *   POST   /v1/content/pages {scopeKind, scopeId?, collection, type, slug, title, parent_id?, templateId?} -> 201 page
 *   GET    /v1/content/pages/:id                          -> page with content
 *   PATCH  /v1/content/pages/:id {visibility?, slug?, is_archived?, is_trashed?, parent_id?, position?}   -> page
 *   DELETE /v1/content/pages/:id  -> { deleted: true, id }, or 409 unless the page is trashed
 *
 * A page summary carries collection, parent_id, position, is_archived, is_trashed and author ({id, name}, or null for
 * a page with no recorded creator). Trash replaces the old soft
 * delete: a trashed page is restored with is_trashed false, and DELETE removes it for good (purgeTrashedPages runs
 * the same removal for pages trashed more than 30 days ago).
 */
import { Hono } from "hono";
import { getSql } from "#db/index.ts";
import { caller, isResponse } from "#space/session.ts";
import {
  type AccessLevel,
  apiError,
  atLeast,
  badRequest,
  forbidden,
  json,
  notFound,
  readBody,
  type Row,
  type Sql,
  UUID,
} from "#space/canvas-access.ts";
import {
  type ContentScope,
  type PageState,
  callerRoles,
  canNest,
  filterBlocks,
  loadPage,
  pageAccess,
  pageFromRow,
  type PageRow,
  pageAuthor,
  parseCollection,
  parsePageState,
  type ContentBlock,
  WIKI_ONLY_SCOPES,
} from "./content-access.ts";
import { pageTypeListItem, type PageCollection } from "./content-collections-logic.ts";
import { collectionColor, resolveLabel } from "#content/labels.ts";
import {
  MENTION_SCAN_LIMIT,
  mentionLimit,
  mentionPattern,
  normaliseMentionQuery,
} from "./content-mentions-logic.ts";
import { templateContent, templateIdField } from "./content-templates-logic.ts";
import { purgeDocRoom } from "./content-live.ts";
import { pageRoomNames } from "./doc-room-logic.ts";
import { auditFor } from "../audit.ts";

const SCOPE_KINDS: ContentScope[] = ["Project", "Team", "Department", "Company"];
const SLUG = /^[a-z0-9][a-z0-9-]{0,99}$/;
const TITLE_MAX = 200;
const POSITION_MAX = 2147483647;
export const NO_PARENT = "There is no such parent page.";

/** A page as the caller sees it in lists and headers (no content). */
export function pageSummary(p: PageRow, access: string) {
  return {
    id: p.id,
    slug: p.slug,
    type: p.type,
    collection: p.collection,
    parent_id: p.parentId,
    position: p.position,
    is_archived: p.isArchived,
    is_trashed: p.isTrashed,
    title: p.title,
    description: p.description,
    scope_kind: p.scopeKind,
    scope_id: p.scopeId,
    visibility: p.visibility,
    status: p.status,
    published_version_id: p.publishedVersionId,
    author: pageAuthor(p),
    created_at: p.createdAt,
    updated_at: p.updatedAt,
    my_access: access,
  };
}

/** The scope of a request: kind and id (null for Company). Returns a 400 response when the scope is bad. */
export function scopeFrom(
  kindRaw: unknown,
  idRaw: unknown,
): { kind: ContentScope; id: string | null } | Response {
  if (typeof kindRaw !== "string" || !SCOPE_KINDS.includes(kindRaw as ContentScope)) {
    return badRequest("scopeKind is Project, Team, Department or Company.");
  }
  const kind = kindRaw as ContentScope;
  if (kind === "Company") {
    if (idRaw !== undefined && idRaw !== null && idRaw !== "") {
      return badRequest("A Company page has no scopeId.");
    }
    return { kind, id: null };
  }
  if (typeof idRaw !== "string" || !UUID.test(idRaw)) {
    return badRequest("scopeId is the id of the project, team or department.");
  }
  return { kind, id: idRaw.toLowerCase() };
}

/** A parent id from a request: null (no parent), a lower-cased UUID, or a 400 message. */
function parentIdField(
  raw: unknown,
): { ok: true; id: string | null } | { ok: false; message: string } {
  if (raw === undefined || raw === null || raw === "") return { ok: true, id: null };
  if (typeof raw !== "string" || !UUID.test(raw)) {
    return { ok: false, message: "parent_id is the id of a page, or null." };
  }
  return { ok: true, id: raw.toLowerCase() };
}

/** Rules for a page's parent that need only the page's own scope and collection. Null when allowed. */
function parentRefusal(
  page: { scopeKind: ContentScope; scopeId: string | null; collection: PageCollection },
  parent: Row,
): string | null {
  if (!canNest(page.collection)) return "Only wiki and docs pages can have a parent.";
  if (
    parent["scope_kind"] !== page.scopeKind ||
    (parent["scope_id"] as string | null) !== page.scopeId ||
    parent["collection"] !== page.collection
  ) {
    return "The parent must be in the same scope and collection.";
  }
  if (parent["is_trashed"] === true) return "The parent page is in the trash.";
  return null;
}

/**
 * The pages in a scope the caller can view, filtered by collection, page type and state. Shared by GET /v1/content/pages
 * and the MCP list_pages tool. Returns a Response for a bad scope, a bad filter or no access.
 */
export async function pagesInScope(
  sql: Sql,
  userId: string,
  query: {
    scopeKind: unknown;
    scopeId: unknown;
    collection: unknown;
    type: string | null;
    state: unknown;
  },
): Promise<{ pages: ReturnType<typeof pageSummary>[] } | Response> {
  const scope = scopeFrom(query.scopeKind, query.scopeId);
  if (scope instanceof Response) return scope;
  let collection: PageCollection | null = null;
  if (query.collection !== undefined && query.collection !== null && query.collection !== "") {
    collection = parseCollection(query.collection);
    if (collection === null) return badRequest("collection is wiki, blog, docs or legal.");
  }
  const state: PageState | null = parsePageState(query.state);
  if (state === null) return badRequest("state is active, archived or trashed.");
  const access = await pageAccess(sql, userId, { scopeKind: scope.kind, scopeId: scope.id });
  if (access === "none") return notFound("There is no such scope.");

  const rows =
    await sql`SELECT id::text AS id, slug, type, collection, parent_id::text AS parent_id, position,
       is_archived, is_trashed, title, description, scope_kind, scope_id::text AS scope_id, visibility, status,
       published_version_id::text AS published_version_id, content, created_by::text AS created_by,
       (SELECT e.name FROM employees e WHERE e.id = pages.created_by) AS author_name, created_at, updated_at
     FROM pages
     WHERE scope_kind = ${scope.kind}::text
       AND scope_id IS NOT DISTINCT FROM ${scope.id}::text::uuid
       AND (${collection}::text IS NULL OR collection = ${collection}::text)
       AND (${query.type}::text IS NULL OR type = ${query.type}::text)
       AND (
         (${state}::text = 'active' AND NOT is_archived AND NOT is_trashed)
         OR (${state}::text = 'archived' AND is_archived AND NOT is_trashed)
         OR (${state}::text = 'trashed' AND is_trashed)
       )
     ORDER BY position, updated_at DESC, id`;
  return {
    pages: rows.map((r) => pageSummary(pageFromRow(r as Row), access)),
  };
}

/**
 * Creates an empty Internal draft page from a raw body {scopeKind, scopeId, collection, type, slug, title, parent_id?}.
 * Shared by POST /v1/content/pages and the MCP create_page tool. Needs edit on the scope. Returns a Response for every
 * refusal.
 */
export async function createPageFromInput(
  sql: Sql,
  userId: string,
  body: Record<string, unknown>,
): Promise<ReturnType<typeof pageSummary> | Response> {
  const scope = scopeFrom(body["scopeKind"], body["scopeId"]);
  if (scope instanceof Response) return scope;

  const collection = parseCollection(body["collection"]);
  if (collection === null) return badRequest("collection is wiki, blog, docs or legal.");
  if (WIKI_ONLY_SCOPES.includes(scope.kind) && collection !== "wiki") {
    return badRequest("Team and Department pages are wiki pages.");
  }

  const type = body["type"];
  if (typeof type !== "string" || type.trim() === "")
    return badRequest("type is a page type slug.");
  const slug = body["slug"];
  if (typeof slug !== "string" || !SLUG.test(slug)) {
    return badRequest("slug is lower-case letters, digits and hyphens, 1 to 100 characters.");
  }
  const title = typeof body["title"] === "string" ? body["title"].trim() : "";
  if (title.length < 1 || Array.from(title).length > TITLE_MAX) {
    return badRequest("title is 1 to 200 characters.");
  }
  const parent = parentIdField(body["parent_id"]);
  if (!parent.ok) return badRequest(parent.message);

  const access = await pageAccess(sql, userId, { scopeKind: scope.kind, scopeId: scope.id });
  if (access === "none") return notFound("There is no such scope.");
  if (access === "view") return forbidden("You can view this scope but not add pages to it.");

  if (parent.id !== null) {
    if (!canNest(collection)) return badRequest("Only wiki and docs pages can have a parent.");
    const found = await sql`SELECT scope_kind, scope_id::text AS scope_id, collection, is_trashed
       FROM pages WHERE id = ${parent.id}::text::uuid`;
    const row = found[0] as Row | undefined;
    if (!row) return badRequest(NO_PARENT);
    const refusal = parentRefusal({ scopeKind: scope.kind, scopeId: scope.id, collection }, row);
    if (refusal !== null) return badRequest(refusal);
  }

  const types = await sql`SELECT 1 FROM content_types
     WHERE collection = ${collection}::text AND slug = ${type}::text`;
  if (types.length === 0) return badRequest("There is no such page type in that collection.");

  // An optional template: the page starts from its initialBlocks and defaultProperties, with fresh block ids.
  const tid = templateIdField(body["templateId"]);
  if (!tid.ok) return badRequest(tid.message);
  let templateVersion = 1;
  let content = { blocks: [] as unknown[], properties: {} as Record<string, unknown> };
  if (tid.id !== null) {
    const found =
      await sql`SELECT collection, page_type, version, initial_blocks, default_properties
       FROM page_templates WHERE id = ${tid.id}::text::uuid`;
    const tpl = found[0] as Row | undefined;
    if (!tpl) return badRequest("There is no such template.");
    if (tpl["page_type"] !== type || tpl["collection"] !== collection)
      return badRequest("That template is for a different page type.");
    templateVersion = Number(tpl["version"] ?? 1);
    content = templateContent(
      { initialBlocks: tpl["initial_blocks"], defaultProperties: tpl["default_properties"] },
      () => crypto.randomUUID(),
    ) as typeof content;
  }

  const titleJson = JSON.stringify({ en: title });
  const contentJson = JSON.stringify(content);
  try {
    const rows =
      await sql`INSERT INTO pages (slug, type, collection, parent_id, title, content, status, visibility,
         scope_kind, scope_id, template_id, template_version, created_by)
       VALUES (${slug}::text, ${type}::text, ${collection}::text, ${parent.id}::text::uuid, ${titleJson}::text::jsonb,
         ${contentJson}::text::jsonb, 'draft', 'Internal',
         ${scope.kind}::text, ${scope.id}::text::uuid, ${tid.id}::text::uuid, ${templateVersion}::int,
         ${userId}::text::uuid)
       RETURNING id::text AS id, slug, type, collection, parent_id::text AS parent_id, position,
         is_archived, is_trashed, title, description, scope_kind, scope_id::text AS scope_id,
         visibility, status, published_version_id::text AS published_version_id, content,
         created_by::text AS created_by, (SELECT e.name FROM employees e WHERE e.id = pages.created_by) AS author_name,
         created_at, updated_at`;
    return pageSummary(pageFromRow(rows[0] as Row), access);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      return apiError(409, "conflict", "Another page already uses that slug.");
    }
    throw err;
  }
}

/**
 * Removes a page for good: its comments, drafts (with their members), main document, version approvals and comments,
 * versions, draft locks, taxonomy terms and search rows. The Space tables are removed explicitly; the other content tables
 * may have no foreign keys to pages, so they are removed here too. The page row goes last (its versions cascade).
 * The page's live rooms (its main room and one per draft, doc-room.ts) are cleared first, so no document state is
 * left behind; if a room cannot be cleared the error propagates before any row is removed, and the delete can be retried.
 */
export async function hardDeletePage(sql: Sql, pageId: string): Promise<void> {
  const drafts = (await sql`SELECT id::text AS id FROM content_drafts
     WHERE page_id = ${pageId}::text::uuid`) as Row[];
  const rooms = pageRoomNames(
    pageId,
    drafts.map((d) => d["id"] as string),
  );
  for (const name of rooms) await purgeDocRoom(name);
  await sql`DELETE FROM content_comments WHERE page_id = ${pageId}::text::uuid`;
  await sql`DELETE FROM content_drafts WHERE page_id = ${pageId}::text::uuid`;
  await sql`DELETE FROM content_docs WHERE page_id = ${pageId}::text::uuid`;
  await sql`DELETE FROM page_version_comments WHERE version_id IN
     (SELECT id FROM page_versions WHERE page_id = ${pageId}::text::uuid)`;
  await sql`DELETE FROM page_version_approvals WHERE version_id IN
     (SELECT id FROM page_versions WHERE page_id = ${pageId}::text::uuid)`;
  await sql`DELETE FROM page_drafts WHERE page_id = ${pageId}::text::uuid`;
  await sql`DELETE FROM page_draft_locks WHERE page_id = ${pageId}::text::uuid`;
  await sql`DELETE FROM page_taxonomy_terms WHERE page_id = ${pageId}::text::uuid`;
  await sql`DELETE FROM content_search_index WHERE page_id = ${pageId}::text::uuid`;
  await sql`DELETE FROM search_index WHERE source_id = ${pageId}::text`;
  await sql`DELETE FROM page_versions WHERE page_id = ${pageId}::text::uuid`;
  await sql`DELETE FROM pages WHERE id = ${pageId}::text::uuid`;
}

/** Removes for good every page trashed before `cutoff`. Returns how many were removed. Run by the daily purge. */
export async function purgeTrashedPages(sql: Sql, cutoff: Date): Promise<number> {
  const rows = await sql`SELECT id::text AS id FROM pages
     WHERE is_trashed AND trashed_at < ${cutoff.toISOString()}::timestamptz`;
  let removed = 0;
  for (const r of rows as Row[]) {
    try {
      await hardDeletePage(sql, r["id"] as string);
      removed++;
    } catch (err) {
      // One page that cannot be cleared (its room, say) keeps its row and is retried tomorrow; the rest still go.
      console.error("space trash purge failed for page", r["id"], err);
    }
  }
  return removed;
}

const content = new Hono();

// Mutations under these paths are audited (area content). Reads are not recorded.
const auditContent = auditFor("content");
content.use("/content/pages", auditContent);
content.use("/content/pages/:id", auditContent);

/** GET /v1/content/page-types?collection=: the page types, optionally of one collection. */
content.get("/content/page-types", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const raw = c.req.query("collection");
    let collection: PageCollection | null = null;
    if (raw !== undefined && raw.trim() !== "") {
      collection = parseCollection(raw.trim());
      if (collection === null) return badRequest("collection is wiki, blog, docs or legal.");
    }
    const rows =
      await sql`SELECT collection, slug, name, description, icon, color, mode, features, field_schema
       FROM content_types
       WHERE (${collection}::text IS NULL OR collection = ${collection}::text)
       ORDER BY collection, slug`;
    return json({ pageTypes: rows.map((r) => pageTypeListItem(r as Row)) });
  } catch (err) {
    console.error("space GET /content/page-types failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

/**
 * GET /v1/content/mentions?q=&limit=: pages whose title (in any locale) or slug contains q, that the caller may view.
 * limit is 1 to 25 (default 10). An empty q gives no results. Trashed pages are not offered.
 */
content.get("/content/mentions", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const q = normaliseMentionQuery(c.req.query("q"));
    const limit = mentionLimit(c.req.query("limit"));
    if (q === "") return json({ results: [] });

    const pattern = mentionPattern(q);
    const rows = await sql`SELECT p.id::text AS id, p.slug, p.type, p.title, p.scope_kind,
         p.scope_id::text AS scope_id, p.collection, ct.color
       FROM pages p
       LEFT JOIN content_types ct ON ct.collection = p.collection AND ct.slug = p.type
       WHERE NOT p.is_trashed
         AND (p.slug ILIKE ${pattern}::text ESCAPE '\\'
              OR EXISTS (SELECT 1 FROM jsonb_each_text(p.title) t
                         WHERE t.value ILIKE ${pattern}::text ESCAPE '\\'))
       ORDER BY p.updated_at DESC, p.id
       LIMIT ${MENTION_SCAN_LIMIT}`;

    // Access is per scope: one check for each scope among the candidates, in their order.
    const access = new Map<string, AccessLevel>();
    const viewable: Row[] = [];
    for (const r of rows as Row[]) {
      if (viewable.length >= limit) break;
      const key = `${r["scope_kind"]}:${r["scope_id"] ?? ""}`;
      if (!access.has(key)) {
        access.set(
          key,
          await pageAccess(sql, who.id, {
            scopeKind: r["scope_kind"] as ContentScope,
            scopeId: (r["scope_id"] as string | null) ?? null,
          }),
        );
      }
      if (atLeast(access.get(key) as AccessLevel, "view")) viewable.push(r);
    }
    return json({
      results: viewable.map((r) => ({
        entryId: r["id"],
        collection: r["type"],
        slug: r["slug"],
        title: resolveLabel(r["title"]),
        color: collectionColor(r["type"] as string, (r["color"] as string | null) ?? null),
      })),
    });
  } catch (err) {
    console.error("space GET /content/mentions failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

/**
 * GET /v1/content/pages?scopeKind=&scopeId=&collection=&type=&state=: the pages in a scope the caller can view.
 * state is active (the default), archived or trashed.
 */
content.get("/content/pages", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const listed = await pagesInScope(sql, who.id, {
      scopeKind: c.req.query("scopeKind"),
      scopeId: c.req.query("scopeId"),
      collection: c.req.query("collection"),
      type: c.req.query("type") ?? null,
      state: c.req.query("state"),
    });
    if (listed instanceof Response) return listed;
    return json(listed);
  } catch (err) {
    console.error("space GET /content/pages failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

/**
 * POST /v1/content/pages {scopeKind, scopeId, collection, type, slug, title, parent_id?}: a new draft page, empty,
 * Internal. Needs edit on the scope.
 */
content.post("/content/pages", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const body = await readBody(c);
    if (body === null) return badRequest("The body must be a JSON object.");
    const created = await createPageFromInput(sql, who.id, body);
    if (created instanceof Response) return created;
    return json(created, 201);
  } catch (err) {
    console.error("space POST /content/pages failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

/** GET /v1/content/pages/:id: the published content, with the blocks this caller may see. */
content.get("/content/pages/:id", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const found = await loadPage(sql, who.id, c.req.param("id"), "view");
    if (found instanceof Response) return found;
    const roles = await callerRoles(sql, who.id);
    const blocks = filterBlocks(
      (found.page.content?.blocks ?? []) as ContentBlock[],
      roles,
      "employee",
    );
    return json({
      ...pageSummary(found.page, found.access),
      content: {
        blocks,
        properties: found.page.content?.properties ?? {},
      },
    });
  } catch (err) {
    console.error("space GET /content/pages/:id failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

/**
 * PATCH /v1/content/pages/:id {visibility?, slug?, is_archived?, is_trashed?, parent_id?, position?}: manage only.
 * Trashing sets trashed_at; restoring clears it.
 */
content.patch("/content/pages/:id", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const found = await loadPage(sql, who.id, c.req.param("id"), "manage");
    if (found instanceof Response) return found;
    const body = await readBody(c);
    if (body === null) return badRequest("The body must be a JSON object.");
    const page = found.page;

    const hasVisibility = body["visibility"] !== undefined;
    const hasSlug = body["slug"] !== undefined;
    const hasArchived = body["is_archived"] !== undefined;
    const hasTrashed = body["is_trashed"] !== undefined;
    const hasParent = body["parent_id"] !== undefined;
    const hasPosition = body["position"] !== undefined;
    if (!hasVisibility && !hasSlug && !hasArchived && !hasTrashed && !hasParent && !hasPosition) {
      return badRequest("Send visibility, slug, is_archived, is_trashed, parent_id or position.");
    }
    if (hasVisibility && body["visibility"] !== "Internal" && body["visibility"] !== "Public") {
      return badRequest("visibility is Internal or Public.");
    }
    if (hasSlug && (typeof body["slug"] !== "string" || !SLUG.test(body["slug"]))) {
      return badRequest("slug is lower-case letters, digits and hyphens, 1 to 100 characters.");
    }
    if (hasArchived && typeof body["is_archived"] !== "boolean") {
      return badRequest("is_archived is true or false.");
    }
    if (hasTrashed && typeof body["is_trashed"] !== "boolean") {
      return badRequest("is_trashed is true or false.");
    }
    if (
      hasPosition &&
      (typeof body["position"] !== "number" ||
        !Number.isInteger(body["position"]) ||
        body["position"] < 0 ||
        body["position"] > POSITION_MAX)
    ) {
      return badRequest("position is a whole number, 0 or more.");
    }

    let parentId = page.parentId;
    if (hasParent) {
      const parent = parentIdField(body["parent_id"]);
      if (!parent.ok) return badRequest(parent.message);
      parentId = parent.id;
      if (parentId !== null) {
        if (parentId === page.id) return badRequest("A page cannot be its own parent.");
        const refusal = await parentCheck(sql, page, parentId);
        if (refusal !== null) return badRequest(refusal);
      }
    }

    const archived = hasArchived ? (body["is_archived"] as boolean) : page.isArchived;
    const trashed = hasTrashed ? (body["is_trashed"] as boolean) : page.isTrashed;

    try {
      const rows = await sql`UPDATE pages SET
           visibility = ${hasVisibility ? (body["visibility"] as string) : page.visibility}::text,
           slug = ${hasSlug ? (body["slug"] as string) : page.slug}::text,
           is_archived = ${archived}::boolean,
           is_trashed = ${trashed}::boolean,
           trashed_at = CASE WHEN ${trashed}::boolean THEN COALESCE(trashed_at, now()) ELSE NULL END,
           parent_id = ${parentId}::text::uuid,
           position = ${hasPosition ? (body["position"] as number) : page.position}::int,
           updated_at = now()
         WHERE id = ${page.id}::text::uuid
         RETURNING id::text AS id, slug, type, collection, parent_id::text AS parent_id, position,
           is_archived, is_trashed, title, description, scope_kind, scope_id::text AS scope_id, visibility, status,
           published_version_id::text AS published_version_id, content, created_by::text AS created_by,
           (SELECT e.name FROM employees e WHERE e.id = pages.created_by) AS author_name, created_at, updated_at`;
      return json(pageSummary(pageFromRow(rows[0] as Row), found.access));
    } catch (err) {
      if ((err as { code?: string }).code === "23505") {
        return apiError(409, "conflict", "Another page already uses that slug.");
      }
      throw err;
    }
  } catch (err) {
    console.error("space PATCH /content/pages/:id failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

/**
 * Checks a parent for a page: the parent exists, shares the page's scope and collection, is not trashed, and is not
 * one of the page's own descendants (which would make a cycle). Returns the refusal message, or null when it is fine.
 */
async function parentCheck(sql: Sql, page: PageRow, parentId: string): Promise<string | null> {
  const found = await sql`SELECT scope_kind, scope_id::text AS scope_id, collection, is_trashed
     FROM pages WHERE id = ${parentId}::text::uuid`;
  const row = found[0] as Row | undefined;
  if (!row) return NO_PARENT;
  const refusal = parentRefusal(page, row);
  if (refusal !== null) return refusal;
  const cycle = await sql`WITH RECURSIVE up AS (
       SELECT id, parent_id FROM pages WHERE id = ${parentId}::text::uuid
       UNION ALL
       SELECT p.id, p.parent_id FROM pages p JOIN up ON p.id = up.parent_id
     )
     SELECT 1 FROM up WHERE id = ${page.id}::text::uuid LIMIT 1`;
  if (cycle.length > 0) return "That parent is one of the page's own children.";
  return null;
}

/**
 * DELETE /v1/content/pages/:id: removes the page for good. Manage only. Only a trashed page can be deleted (409
 * otherwise).
 */
content.delete("/content/pages/:id", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const found = await loadPage(sql, who.id, c.req.param("id"), "manage");
    if (found instanceof Response) return found;
    if (!found.page.isTrashed) {
      return apiError(409, "conflict", "Move the page to the trash before deleting it for good.");
    }
    await hardDeletePage(sql, found.page.id);
    return json({ deleted: true, id: found.page.id });
  } catch (err) {
    console.error("space DELETE /content/pages/:id failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

export default content;
