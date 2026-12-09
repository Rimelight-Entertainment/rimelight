/**
 * Rimelight Space page type admin routes (CMS.6, decision 0049): the content_types table. A page type belongs to one
 * collection (wiki, blog, docs or legal) and its slug is unique within that collection. Mounted under /v1 by the Space
 * API. Body validation is in content-collections-logic.ts.
 *
 *   POST   /v1/content/page-types {collection, slug, label, labelPlural, icon, color, features, fields}  -> 201 { pageType }
 *   PATCH  /v1/content/page-types/:collection/:slug {slug?, label?, labelPlural?, icon?, color?, features?, fields?} -> { pageType }
 *            A changed slug renames the page type and, in the same transaction, every reference to it in the collection
 *            (pages.type, page_versions.type of those pages, page_templates.page_type). 409 if the new slug is taken.
 *   DELETE /v1/content/page-types/:collection/:slug  -> { deleted: true, collection, slug }, or 409 while pages of that type exist
 *   GET    /v1/content/taxonomies  -> { taxonomies: [{ name, label }] }, every row of the taxonomies table (any signed-in user)
 *
 * Page type writes: features.routable is a path pattern or a boolean, features.taxonomies names existing taxonomies
 * (an unknown name is a 400). Both are checked in content-collections-logic.ts and, for the names, against the table.
 *
 * Allowed for global admins (user_roles.role = 'admin') and content editors (user_roles.role = 'content_editor').
 * The page type GET list stays in content-pages.ts.
 */
import { Hono } from "hono";
import { getSql } from "#db/index.ts";
import { caller, isResponse } from "#space/session.ts";
import {
  apiError,
  badRequest,
  forbidden,
  json,
  notFound,
  readBody,
  type Row,
  type Sql,
} from "#space/canvas-access.ts";
import {
  pageTypeInUseMessage,
  pageTypeListItem,
  parseCollectionBody,
  taxonomyView,
  unknownTaxonomyMessage,
  type CollectionValues,
  type PageCollection,
} from "./content-collections-logic.ts";
import { parseCollection } from "./content-access.ts";
import { auditFor } from "../audit.ts";

/** True for a global admin or a content editor. Shared with content-templates.ts. */
export async function isContentAdmin(sql: Sql, userId: string): Promise<boolean> {
  const rows = await sql`SELECT EXISTS (SELECT 1 FROM user_roles r
       WHERE r.user_id = ${userId}::text::uuid AND r.role IN ('admin', 'content_editor')) AS allowed`;
  return (rows[0] as Row | undefined)?.["allowed"] === true;
}

/** A page type as the admin routes return it (the same shape as the page types list). */
export function pageTypeView(r: Row) {
  return pageTypeListItem(r);
}

/**
 * The 400 message when features.taxonomies names a taxonomy that is not in the taxonomies table, or null. One query,
 * and none when the list is absent or empty.
 */
async function taxonomyNamesProblem(
  sql: Sql,
  featuresPatch: Record<string, unknown> | undefined,
): Promise<string | null> {
  const names = featuresPatch?.["taxonomies"];
  if (!Array.isArray(names) || names.length === 0) return null;
  const requested = names as string[];
  const rows =
    await sql`SELECT slug FROM taxonomies WHERE slug = ANY(${requested}::text[])`;
  return unknownTaxonomyMessage(
    requested,
    rows.map((r) => String((r as Row)["slug"])),
  );
}

const content = new Hono();

// Mutations under these paths are audited (area content). Reads are not recorded.
const auditContent = auditFor("content");
content.use("/content/page-types", auditContent);
content.use("/content/page-types/:collection/:slug", auditContent);

/** GET /v1/content/taxonomies: every taxonomy, { taxonomies: [{ name, label }] }. Any signed-in user may read it. */
content.get("/content/taxonomies", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const rows = await sql`SELECT slug, label FROM taxonomies ORDER BY slug`;
    return json({ taxonomies: rows.map((r) => taxonomyView(r as Row)) });
  } catch (err) {
    console.error("space GET /content/taxonomies failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

/** POST /v1/content/page-types: creates a page type in a collection. */
content.post("/content/page-types", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    if (!(await isContentAdmin(sql, who.id)))
      return forbidden("Only an admin or a content editor can do that.");
    const body = await readBody(c);
    if (body === null) return badRequest("The body must be a JSON object.");
    const parsed = parseCollectionBody(body, "create");
    if (!parsed.ok) return badRequest(parsed.message);
    const v = parsed.values;
    const features = v.featuresPatch ?? {};
    const unknown = await taxonomyNamesProblem(sql, v.featuresPatch);
    if (unknown !== null) return badRequest(unknown);
    try {
      const rows =
        await sql`INSERT INTO content_types (collection, slug, name, icon, color, features, field_schema)
         VALUES (${v.collection as string}::text, ${v.slug as string}::text, ${JSON.stringify(v.name)}::text::jsonb,
           ${v.icon as string}::text, ${v.color ?? null}::text, ${JSON.stringify(features)}::text::jsonb,
           ${JSON.stringify(v.fieldSchema)}::text::jsonb)
         RETURNING collection, slug, name, description, icon, color, mode, features, field_schema`;
      return json({ pageType: pageTypeView(rows[0] as Row) }, 201);
    } catch (err) {
      if ((err as { code?: string }).code === "23505") {
        return apiError(
          409,
          "conflict",
          "A page type with that slug already exists in this collection.",
        );
      }
      throw err;
    }
  } catch (err) {
    console.error("space POST /content/page-types failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

/**
 * PATCH /v1/content/page-types/:collection/:slug: changes a page type. The collection cannot change. A body slug that
 * differs renames it: content_types and the references to the old slug (all in the same collection) change in one
 * transaction, so a failure leaves every row as it was. The unique (collection, slug) index refuses a taken name (409).
 */
content.patch("/content/page-types/:collection/:slug", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    if (!(await isContentAdmin(sql, who.id)))
      return forbidden("Only an admin or a content editor can do that.");
    const collection = parseCollection(c.req.param("collection"));
    if (collection === null) return notFound("There is no such page type.");
    const slug = c.req.param("slug");
    const existing =
      await sql`SELECT collection, slug, name, description, icon, color, mode, features, field_schema
       FROM content_types WHERE collection = ${collection}::text AND slug = ${slug}::text`;
    const row = existing[0] as Row | undefined;
    if (!row) return notFound("There is no such page type.");
    const body = await readBody(c);
    if (body === null) return badRequest("The body must be a JSON object.");
    const parsed = parseCollectionBody(body, "update");
    if (!parsed.ok) return badRequest(parsed.message);
    const v: CollectionValues = parsed.values;
    const unknown = await taxonomyNamesProblem(sql, v.featuresPatch);
    if (unknown !== null) return badRequest(unknown);

    const name = v.name ?? row["name"];
    const icon = v.icon ?? row["icon"];
    const color = v.color !== undefined ? v.color : (row["color"] ?? null);
    const features = {
      ...(row["features"] as Record<string, unknown> | null),
      ...v.featuresPatch,
    };
    const fields = v.fieldSchema ?? row["field_schema"];
    const newSlug = v.slug ?? slug;
    const renaming = newSlug !== slug;
    try {
      const rows = await sql.begin(async (tx) => {
        // The content_types update goes first: a taken new slug fails the unique index (23505) before any reference moves.
        const updated = await tx`UPDATE content_types SET
             slug = ${newSlug}::text,
             name = ${JSON.stringify(name)}::text::jsonb,
             icon = ${icon as string}::text,
             color = ${color}::text,
             features = ${JSON.stringify(features)}::text::jsonb,
             field_schema = ${JSON.stringify(fields)}::text::jsonb,
             updated_at = now()
           WHERE collection = ${collection}::text AND slug = ${slug}::text
           RETURNING collection, slug, name, description, icon, color, mode, features, field_schema`;
        if (renaming) {
          await tx`UPDATE pages SET type = ${newSlug}::text
             WHERE collection = ${collection}::text AND type = ${slug}::text`;
          await tx`UPDATE page_versions SET type = ${newSlug}::text
             WHERE type = ${slug}::text
               AND page_id IN (SELECT id FROM pages WHERE collection = ${collection}::text)`;
          await tx`UPDATE page_templates SET page_type = ${newSlug}::text
             WHERE collection = ${collection}::text AND page_type = ${slug}::text`;
        }
        return updated;
      });
      return json({ pageType: pageTypeView(rows[0] as Row) });
    } catch (err) {
      if ((err as { code?: string }).code === "23505") {
        return apiError(
          409,
          "conflict",
          "A page type with that slug already exists in this collection.",
        );
      }
      throw err;
    }
  } catch (err) {
    console.error("space PATCH /content/page-types/:collection/:slug failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

/**
 * DELETE /v1/content/page-types/:collection/:slug: removes a page type. Refused (409) while pages of that type exist,
 * trashed pages included: they still hold the type until they are removed for good.
 */
content.delete("/content/page-types/:collection/:slug", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    if (!(await isContentAdmin(sql, who.id)))
      return forbidden("Only an admin or a content editor can do that.");
    const collection = parseCollection(c.req.param("collection"));
    if (collection === null) return notFound("There is no such page type.");
    const slug = c.req.param("slug");
    const exists =
      await sql`SELECT 1 FROM content_types WHERE collection = ${collection}::text AND slug = ${slug}::text`;
    if (exists.length === 0) return notFound("There is no such page type.");
    const counted = await sql`SELECT count(*)::int AS n FROM pages
       WHERE collection = ${collection}::text AND type = ${slug}::text`;
    const message = pageTypeInUseMessage(Number((counted[0] as Row)["n"]));
    if (message !== null) return apiError(409, "conflict", message);
    await sql`DELETE FROM content_types WHERE collection = ${collection}::text AND slug = ${slug}::text`;
    return json({ deleted: true, collection: collection as PageCollection, slug });
  } catch (err) {
    console.error("space DELETE /content/page-types/:collection/:slug failed", err);
    return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
  }
});

export default content;
