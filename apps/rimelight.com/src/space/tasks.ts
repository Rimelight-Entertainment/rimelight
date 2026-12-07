/**
 * Rimelight Space tasks, notes and notebooks: the Personal app's todos, notes and notebooks on the Space Postgres.
 * Mounted under /v1 by api.ts, at the same relative paths Rimelight Personal's worker serves (/todos, /notes,
 * /notebooks, /notebooks/entries), with the same bodies and response JSON, so the shared Rust client works with both.
 *
 * Every query is scoped to the caller's own user id, including the by-id PATCH and DELETE and the entry routes.
 * Tables: space_todos, space_notes, space_notebooks, space_notebook_entries (migration 20261130120000_space_tasks_notebooks).
 */
import { Hono } from "hono";
import { getSql } from "#db/index.ts";
import { caller, isResponse } from "./session.ts";
import {
  type Row,
  UUID,
  badRequest,
  iso,
  json,
  notFound,
  readBody,
  serverError,
  type Sql,
} from "./canvas-access.ts";
import { collectDriveUris, driveRefAllowed, type DriveScope } from "./drive-logic.ts";
import { driveEnv, refusedDriveRef, syncDriveRefs } from "./drive.ts";
import { purgeTrashedPages } from "./content/content-pages.ts";
import { auditFor } from "./audit.ts";

/** A notebook is personal content: it may reference the owner's drive and the org drive. */
const notebookScope = (userId: string): DriveScope => ({ owner: "personal", userId });

/** Every drive reference the entries of one of the caller's notebooks hold, each once. */
async function notebookUris(sql: Sql, userId: string, notebookId: string): Promise<string[]> {
  const rows = await sql<{ content: string }[]>`
    SELECT e.content FROM space_notebook_entries e
      JOIN space_notebooks n ON n.id = e.notebook_id
     WHERE e.notebook_id = ${notebookId}::uuid AND n.user_id = ${userId}::text::uuid`;
  return [...new Set(rows.flatMap((r) => collectDriveUris(r.content)))];
}

/** The notebook a caller's entry sits in, or null when the caller has no such entry. */
async function entryNotebook(sql: Sql, userId: string, entryId: string): Promise<string | null> {
  const rows = await sql<{ notebook_id: string }[]>`
    SELECT notebook_id::text AS notebook_id FROM space_notebook_entries
     WHERE id = ${entryId}::uuid AND user_id = ${userId}::text::uuid`;
  return rows[0]?.notebook_id ?? null;
}

/**
 * Registers a notebook's drive references as they now stand (titled by the notebook), dropping the ones in oldUris
 * that it no longer holds. A deleted notebook holds none. A failure is logged; the save stands.
 */
async function syncNotebookRefs(
  sql: Sql,
  userId: string,
  notebookId: string,
  oldUris: string[],
): Promise<void> {
  try {
    const rows = await sql<{ title: string }[]>`
      SELECT title FROM space_notebooks WHERE id = ${notebookId}::uuid AND user_id = ${userId}::text::uuid`;
    const title = rows[0]?.title;
    const scope = notebookScope(userId);
    const newUris = title === undefined ? [] : await notebookUris(sql, userId, notebookId);
    await syncDriveRefs(
      driveEnv(),
      "notebook",
      notebookId,
      title ?? "",
      oldUris,
      newUris.filter((uri) => driveRefAllowed(scope, uri)),
    );
  } catch (err) {
    console.error("space notebook drive references not registered", notebookId, err);
  }
}

const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
const INTERVALS = ["daily", "weekly", "monthly"] as const;
type Priority = (typeof PRIORITIES)[number];
type Interval = (typeof INTERVALS)[number];

const NO_TODO = "There is no such todo.";
const NO_NOTE = "There is no such note.";
const NO_NOTEBOOK = "There is no such notebook.";

const isStr = (v: unknown): v is string => typeof v === "string";
const isBool = (v: unknown): v is boolean => typeof v === "boolean";
const isStrArray = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);
const isPriority = (v: unknown): v is Priority => PRIORITIES.includes(v as Priority);
const isInterval = (v: unknown): v is Interval => INTERVALS.includes(v as Interval);
const uuidOrNull = (v: unknown): string | null =>
  isStr(v) && UUID.test(v.trim()) ? v.trim().toLowerCase() : null;

/** An optional interval: null when absent or empty, the interval when valid, "invalid" otherwise. */
function optInterval(v: unknown): Interval | null | "invalid" {
  if (v === undefined || v === null || v === "") return null;
  return isInterval(v) ? v : "invalid";
}

/** A tags value from the database: jsonb comes back parsed, but tolerate the text form. */
function tagList(v: unknown): string[] {
  if (Array.isArray(v)) return v as string[];
  if (typeof v === "string") {
    try {
      const parsed: unknown = JSON.parse(v);
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

const nullableIso = (v: unknown) => (v == null ? null : iso(v));

/* ---------- views (the Personal wire shapes, camelCase) ---------- */

function todoView(r: Row) {
  return {
    id: String(r["id"]),
    title: r["title"] as string,
    description: (r["description"] as string | null) ?? null,
    category: r["category"] as string,
    priority: r["priority"] as string,
    isCompleted: r["is_completed"] as boolean,
    dueDate: nullableIso(r["due_date"]),
    isRecurring: r["is_recurring"] as boolean,
    recurringInterval: (r["recurring_interval"] as string | null) ?? null,
    createdAt: nullableIso(r["created_at"]),
    updatedAt: nullableIso(r["updated_at"]),
  };
}

function noteView(r: Row) {
  return {
    id: String(r["id"]),
    title: r["title"] as string,
    content: r["content"] as string,
    tags: tagList(r["tags"]),
    color: r["color"] as string,
    isPinned: r["is_pinned"] as boolean,
    isArchived: r["is_archived"] as boolean,
    isTrashed: r["is_trashed"] as boolean,
    createdAt: nullableIso(r["created_at"]),
    updatedAt: nullableIso(r["updated_at"]),
  };
}

function notebookView(r: Row, entryCount: number) {
  return {
    id: String(r["id"]),
    title: r["title"] as string,
    color: r["color"] as string,
    isPinned: r["is_pinned"] as boolean,
    isArchived: r["is_archived"] as boolean,
    isTrashed: r["is_trashed"] as boolean,
    createdAt: nullableIso(r["created_at"]),
    updatedAt: nullableIso(r["updated_at"]),
    entryCount,
  };
}

function entryView(r: Row) {
  return {
    id: String(r["id"]),
    notebookId: String(r["notebook_id"]),
    content: r["content"] as string,
    createdAt: nullableIso(r["created_at"]),
    updatedAt: nullableIso(r["updated_at"]),
  };
}

const tasks = new Hono();

// Mutations under these paths are audited (area tasks). Reads are not recorded.
const auditTasks = auditFor("tasks");
tasks.use("/notebooks", auditTasks);
tasks.use("/notebooks/entries", auditTasks);
tasks.use("/notes", auditTasks);
tasks.use("/todos", auditTasks);

/* ---------- todos ---------- */

tasks.get("/todos", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT id::text AS id, title, description, category, priority, is_completed, due_date,
             is_recurring, recurring_interval, created_at, updated_at
        FROM space_todos
       WHERE user_id = ${who.id}::text::uuid
       ORDER BY created_at DESC, id`;
    return json({ todos: rows.map((r) => todoView(r)) });
  } catch (err) {
    console.error("space GET /todos failed", err);
    return serverError();
  }
});

/**
 * POST /v1/todos: a create, or a batch when the body has an `action` (batchComplete or batchDelete over `ids`).
 * Non-UUID ids cannot name a todo, so they are dropped from a batch.
 */
tasks.post("/todos", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const body = await readBody(c);
  if (!body) return badRequest("The body must be a JSON object.");
  try {
    const sql = getSql();

    if (body["action"] !== undefined) {
      if (body["action"] !== "batchComplete" && body["action"] !== "batchDelete") {
        return badRequest("Unknown action.");
      }
      const ids = Array.isArray(body["ids"])
        ? [...new Set(body["ids"].map(uuidOrNull).filter((x): x is string => x !== null))]
        : [];
      if (ids.length === 0) return badRequest("Missing ids.");
      const rows =
        body["action"] === "batchComplete"
          ? await sql`
              UPDATE space_todos SET is_completed = true, updated_at = now()
               WHERE user_id = ${who.id}::text::uuid AND id = ANY(${ids}::uuid[])
              RETURNING id`
          : await sql`
              DELETE FROM space_todos
               WHERE user_id = ${who.id}::text::uuid AND id = ANY(${ids}::uuid[])
              RETURNING id`;
      return json({ success: true, count: rows.length });
    }

    const title = isStr(body["title"]) ? body["title"].trim() : "";
    if (!title) return badRequest("Missing title.");
    let dueDate: Date | null = null;
    if (body["dueDate"]) {
      const parsed =
        isStr(body["dueDate"]) || typeof body["dueDate"] === "number"
          ? new Date(body["dueDate"])
          : new Date(Number.NaN);
      if (Number.isNaN(parsed.getTime())) return badRequest("Invalid dueDate.");
      dueDate = parsed;
    }
    const category = isStr(body["category"]) && body["category"] ? body["category"] : "General";
    const priority =
      body["priority"] === undefined || body["priority"] === "" ? "medium" : body["priority"];
    if (!isPriority(priority)) return badRequest("Invalid priority.");
    const isRecurring = body["isRecurring"] === undefined ? false : body["isRecurring"];
    if (!isBool(isRecurring)) return badRequest("isRecurring must be a boolean.");
    const interval = optInterval(body["recurringInterval"]);
    if (interval === "invalid") return badRequest("Invalid recurringInterval.");

    const rows = await sql`
      INSERT INTO space_todos (user_id, title, category, priority, due_date, is_recurring, recurring_interval)
      VALUES (${who.id}::text::uuid, ${title}, ${category}, ${priority}, ${dueDate}, ${isRecurring}, ${interval})
      RETURNING id::text AS id, title, description, category, priority, is_completed, due_date,
                is_recurring, recurring_interval, created_at, updated_at`;
    return json(todoView(rows[0] as Row), 201);
  } catch (err) {
    console.error("space POST /todos failed", err);
    return serverError();
  }
});

tasks.patch("/todos", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const body = await readBody(c);
  if (!body) return badRequest("The body must be a JSON object.");
  if (!isStr(body["id"]) || !body["id"].trim()) return badRequest("Missing id.");
  const id = uuidOrNull(body["id"]);
  if (!id) return notFound(NO_TODO);
  const patch: Record<string, string | number | boolean | Date | null> = { updated_at: new Date() };
  if (body["title"] !== undefined) {
    if (!isStr(body["title"]) || !body["title"].trim()) return badRequest("Invalid title.");
    patch["title"] = body["title"].trim();
  }
  if (body["isCompleted"] !== undefined) {
    if (!isBool(body["isCompleted"])) return badRequest("isCompleted must be a boolean.");
    patch["is_completed"] = body["isCompleted"];
  }
  if (body["priority"] !== undefined) {
    if (!isPriority(body["priority"])) return badRequest("Invalid priority.");
    patch["priority"] = body["priority"];
  }
  if (body["category"] !== undefined) {
    if (!isStr(body["category"]) || !body["category"].trim())
      return badRequest("Invalid category.");
    patch["category"] = body["category"];
  }
  if (body["isRecurring"] !== undefined) {
    if (!isBool(body["isRecurring"])) return badRequest("isRecurring must be a boolean.");
    patch["is_recurring"] = body["isRecurring"];
  }
  if (body["recurringInterval"] !== undefined) {
    const interval = optInterval(body["recurringInterval"]);
    if (interval === "invalid") return badRequest("Invalid recurringInterval.");
    patch["recurring_interval"] = interval;
  }
  try {
    const sql = getSql();
    const rows = await sql`
      UPDATE space_todos SET ${sql(patch)}
       WHERE id = ${id}::uuid AND user_id = ${who.id}::text::uuid
      RETURNING id`;
    if (rows.length === 0) return notFound(NO_TODO);
    return json({ success: true });
  } catch (err) {
    console.error("space PATCH /todos failed", err);
    return serverError();
  }
});

tasks.delete("/todos", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const raw = c.req.query("id");
  if (!raw || !raw.trim()) return badRequest("Missing id.");
  const id = uuidOrNull(raw);
  if (!id) return notFound(NO_TODO);
  try {
    const sql = getSql();
    const rows = await sql`
      DELETE FROM space_todos WHERE id = ${id}::uuid AND user_id = ${who.id}::text::uuid
      RETURNING id`;
    if (rows.length === 0) return notFound(NO_TODO);
    return json({ success: true });
  } catch (err) {
    console.error("space DELETE /todos failed", err);
    return serverError();
  }
});

/* ---------- notes ---------- */

tasks.get("/notes", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT id::text AS id, title, content, tags, color, is_pinned, is_archived, is_trashed,
             created_at, updated_at
        FROM space_notes
       WHERE user_id = ${who.id}::text::uuid
       ORDER BY updated_at DESC, id`;
    return json({ notes: rows.map((r) => noteView(r)) });
  } catch (err) {
    console.error("space GET /notes failed", err);
    return serverError();
  }
});

tasks.post("/notes", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const body = await readBody(c);
  if (!body) return badRequest("The body must be a JSON object.");
  const title = isStr(body["title"]) && body["title"].trim() ? body["title"].trim() : "Untitled";
  const content = body["content"] === undefined ? "" : body["content"];
  if (!isStr(content)) return badRequest("content must be a string.");
  const tags = body["tags"] === undefined ? [] : body["tags"];
  if (!isStrArray(tags)) return badRequest("tags must be an array of strings.");
  const color = body["color"] === undefined || body["color"] === "" ? "default" : body["color"];
  if (!isStr(color)) return badRequest("color must be a string.");
  const isPinned = body["isPinned"] === undefined ? false : body["isPinned"];
  if (!isBool(isPinned)) return badRequest("isPinned must be a boolean.");
  try {
    const sql = getSql();
    const rows = await sql`
      INSERT INTO space_notes (user_id, title, content, tags, color, is_pinned)
      VALUES (${who.id}::text::uuid, ${title}, ${content}, ${JSON.stringify(tags)}::jsonb, ${color}, ${isPinned})
      RETURNING id::text AS id, title, content, tags, color, is_pinned, is_archived, is_trashed,
                created_at, updated_at`;
    return json(noteView(rows[0] as Row), 201);
  } catch (err) {
    console.error("space POST /notes failed", err);
    return serverError();
  }
});

tasks.patch("/notes", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const body = await readBody(c);
  if (!body) return badRequest("The body must be a JSON object.");
  if (!isStr(body["id"]) || !body["id"].trim()) return badRequest("Missing id.");
  const id = uuidOrNull(body["id"]);
  if (!id) return notFound(NO_NOTE);
  const { title, content, tags, color, isPinned, isArchived, isTrashed } = body;
  if (title !== undefined && (!isStr(title) || !title.trim())) return badRequest("Invalid title.");
  if (content !== undefined && !isStr(content)) return badRequest("content must be a string.");
  if (tags !== undefined && !isStrArray(tags))
    return badRequest("tags must be an array of strings.");
  if (color !== undefined && !isStr(color)) return badRequest("color must be a string.");
  for (const flag of [isPinned, isArchived, isTrashed]) {
    if (flag !== undefined && !isBool(flag)) return badRequest("Flags must be booleans.");
  }
  try {
    const sql = getSql();
    const rows = await sql`
      UPDATE space_notes SET
             title       = COALESCE(${isStr(title) ? title.trim() : null}::text, title),
             content     = COALESCE(${isStr(content) ? content : null}::text, content),
             tags        = COALESCE(${isStrArray(tags) ? JSON.stringify(tags) : null}::jsonb, tags),
             color       = COALESCE(${isStr(color) ? color : null}::text, color),
             is_pinned   = COALESCE(${isBool(isPinned) ? isPinned : null}::boolean, is_pinned),
             is_archived = COALESCE(${isBool(isArchived) ? isArchived : null}::boolean, is_archived),
             is_trashed  = COALESCE(${isBool(isTrashed) ? isTrashed : null}::boolean, is_trashed),
             updated_at  = now()
       WHERE id = ${id}::uuid AND user_id = ${who.id}::text::uuid
      RETURNING id`;
    if (rows.length === 0) return notFound(NO_NOTE);
    return json({ success: true });
  } catch (err) {
    console.error("space PATCH /notes failed", err);
    return serverError();
  }
});

tasks.delete("/notes", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const raw = c.req.query("id");
  if (!raw || !raw.trim()) return badRequest("Missing id.");
  const id = uuidOrNull(raw);
  if (!id) return notFound(NO_NOTE);
  try {
    const sql = getSql();
    const rows = await sql`
      DELETE FROM space_notes WHERE id = ${id}::uuid AND user_id = ${who.id}::text::uuid
      RETURNING id`;
    if (rows.length === 0) return notFound(NO_NOTE);
    return json({ success: true });
  } catch (err) {
    console.error("space DELETE /notes failed", err);
    return serverError();
  }
});

/* ---------- notebooks ---------- */

tasks.get("/notebooks", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT n.id::text AS id, n.title, n.color, n.is_pinned, n.is_archived, n.is_trashed,
             n.created_at, n.updated_at,
             (SELECT count(*)::int FROM space_notebook_entries e WHERE e.notebook_id = n.id) AS entry_count
        FROM space_notebooks n
       WHERE n.user_id = ${who.id}::text::uuid
       ORDER BY n.updated_at DESC, n.id`;
    return json({ notebooks: rows.map((r) => notebookView(r, Number(r["entry_count"] ?? 0))) });
  } catch (err) {
    console.error("space GET /notebooks failed", err);
    return serverError();
  }
});

tasks.get("/notebooks/entries", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const raw = c.req.query("id");
  if (!raw || !raw.trim()) return badRequest("Missing id.");
  const notebookId = uuidOrNull(raw);
  if (!notebookId) return notFound(NO_NOTEBOOK);
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT id::text AS id, notebook_id::text AS notebook_id, content, created_at, updated_at
        FROM space_notebook_entries
       WHERE notebook_id = ${notebookId}::uuid AND user_id = ${who.id}::text::uuid
       ORDER BY created_at, id`;
    return json({ entries: rows.map((r) => entryView(r)) });
  } catch (err) {
    console.error("space GET /notebooks/entries failed", err);
    return serverError();
  }
});

/** POST /v1/notebooks: a notebook, with `content` (when non-empty) as its first entry. */
tasks.post("/notebooks", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const body = await readBody(c);
  if (!body) return badRequest("The body must be a JSON object.");
  const title = isStr(body["title"]) && body["title"].trim() ? body["title"].trim() : "Untitled";
  const color = body["color"] === undefined || body["color"] === "" ? "neutral" : body["color"];
  if (!isStr(color)) return badRequest("color must be a string.");
  const isPinned = body["isPinned"] === undefined ? false : body["isPinned"];
  if (!isBool(isPinned)) return badRequest("isPinned must be a boolean.");
  if (body["content"] !== undefined && !isStr(body["content"]))
    return badRequest("content must be a string.");
  const content = isStr(body["content"]) ? body["content"].trim() : "";
  const refused = refusedDriveRef(notebookScope(who.id), content);
  if (refused) return refused;
  try {
    const sql = getSql();
    const created = await sql.begin(async (tx) => {
      const [nb] = await tx`
        INSERT INTO space_notebooks (user_id, title, color, is_pinned)
        VALUES (${who.id}::text::uuid, ${title}, ${color}, ${isPinned})
        RETURNING id::text AS id, title, color, is_pinned, is_archived, is_trashed, created_at, updated_at`;
      if (content) {
        await tx`
          INSERT INTO space_notebook_entries (notebook_id, user_id, content)
          VALUES (${nb?.["id"]}::text::uuid, ${who.id}::text::uuid, ${content})`;
      }
      return nb as Row;
    });
    await syncNotebookRefs(sql, who.id, String(created["id"]), []);
    return json(notebookView(created, content ? 1 : 0), 201);
  } catch (err) {
    console.error("space POST /notebooks failed", err);
    return serverError();
  }
});

tasks.patch("/notebooks", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const body = await readBody(c);
  if (!body) return badRequest("The body must be a JSON object.");
  if (!isStr(body["id"]) || !body["id"].trim()) return badRequest("Missing id.");
  const id = uuidOrNull(body["id"]);
  if (!id) return notFound(NO_NOTEBOOK);
  const { title, color, isPinned, isArchived, isTrashed } = body;
  if (title !== undefined && (!isStr(title) || !title.trim())) return badRequest("Invalid title.");
  if (color !== undefined && !isStr(color)) return badRequest("color must be a string.");
  for (const flag of [isPinned, isArchived, isTrashed]) {
    if (flag !== undefined && !isBool(flag)) return badRequest("Flags must be booleans.");
  }
  try {
    const sql = getSql();
    const rows = await sql`
      UPDATE space_notebooks SET
             title       = COALESCE(${isStr(title) ? title.trim() : null}::text, title),
             color       = COALESCE(${isStr(color) ? color : null}::text, color),
             is_pinned   = COALESCE(${isBool(isPinned) ? isPinned : null}::boolean, is_pinned),
             is_archived = COALESCE(${isBool(isArchived) ? isArchived : null}::boolean, is_archived),
             is_trashed  = COALESCE(${isBool(isTrashed) ? isTrashed : null}::boolean, is_trashed),
             updated_at  = now()
       WHERE id = ${id}::uuid AND user_id = ${who.id}::text::uuid
      RETURNING id`;
    if (rows.length === 0) return notFound(NO_NOTEBOOK);
    if (title !== undefined) {
      await syncNotebookRefs(sql, who.id, id, await notebookUris(sql, who.id, id));
    }
    return json({ success: true });
  } catch (err) {
    console.error("space PATCH /notebooks failed", err);
    return serverError();
  }
});

/** DELETE /v1/notebooks?id=: the notebook and its entries (the entries go by ON DELETE CASCADE). */
tasks.delete("/notebooks", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const raw = c.req.query("id");
  if (!raw || !raw.trim()) return badRequest("Missing id.");
  const id = uuidOrNull(raw);
  if (!id) return notFound(NO_NOTEBOOK);
  try {
    const sql = getSql();
    const before = await notebookUris(sql, who.id, id);
    const rows = await sql`
      DELETE FROM space_notebooks WHERE id = ${id}::uuid AND user_id = ${who.id}::text::uuid
      RETURNING id`;
    if (rows.length === 0) return notFound(NO_NOTEBOOK);
    await syncNotebookRefs(sql, who.id, id, before);
    return json({ success: true });
  } catch (err) {
    console.error("space DELETE /notebooks failed", err);
    return serverError();
  }
});

/* ---------- notebook entries ---------- */

/** POST /v1/notebooks/entries: an entry in a notebook the caller owns; the notebook's updatedAt moves to now. */
tasks.post("/notebooks/entries", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const body = await readBody(c);
  if (!body) return badRequest("The body must be a JSON object.");
  if (!isStr(body["notebookId"]) || !body["notebookId"].trim())
    return badRequest("Missing notebookId.");
  const notebookId = uuidOrNull(body["notebookId"]);
  if (!notebookId) return notFound(NO_NOTEBOOK);
  const content = isStr(body["content"]) ? body["content"].trim() : "";
  if (!content) return badRequest("Missing content.");
  const refused = refusedDriveRef(notebookScope(who.id), content);
  if (refused) return refused;
  try {
    const sql = getSql();
    const before = await notebookUris(sql, who.id, notebookId);
    const entry = await sql.begin(async (tx) => {
      const owned = await tx`
        SELECT 1 FROM space_notebooks WHERE id = ${notebookId}::uuid AND user_id = ${who.id}::text::uuid`;
      if (owned.length === 0) return null;
      const [row] = await tx`
        INSERT INTO space_notebook_entries (notebook_id, user_id, content)
        VALUES (${notebookId}::uuid, ${who.id}::text::uuid, ${content})
        RETURNING id::text AS id, notebook_id::text AS notebook_id, content, created_at, updated_at`;
      await tx`
        UPDATE space_notebooks SET updated_at = now()
         WHERE id = ${notebookId}::uuid AND user_id = ${who.id}::text::uuid`;
      return row;
    });
    if (!entry) return notFound(NO_NOTEBOOK);
    await syncNotebookRefs(sql, who.id, notebookId, before);
    return json(entryView(entry as Row), 201);
  } catch (err) {
    console.error("space POST /notebooks/entries failed", err);
    return serverError();
  }
});

/**
 * PATCH /v1/notebooks/entries: edits an entry the caller owns. The notebook that holds it (not the body's
 * notebookId, which is not trusted) has its updatedAt moved to now.
 */
tasks.patch("/notebooks/entries", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const body = await readBody(c);
  if (!body) return badRequest("The body must be a JSON object.");
  if (!isStr(body["id"]) || !body["id"].trim()) return badRequest("Missing id.");
  const id = uuidOrNull(body["id"]);
  if (!id) return notFound(NO_NOTEBOOK);
  if (body["content"] !== undefined && !isStr(body["content"]))
    return badRequest("content must be a string.");
  const content = isStr(body["content"]) ? body["content"] : null;
  if (content !== null) {
    const refused = refusedDriveRef(notebookScope(who.id), content);
    if (refused) return refused;
  }
  try {
    const sql = getSql();
    const holder = await entryNotebook(sql, who.id, id);
    const before = holder === null ? [] : await notebookUris(sql, who.id, holder);
    const found = await sql.begin(async (tx) => {
      const rows = await tx`
        UPDATE space_notebook_entries SET content = COALESCE(${content}::text, content), updated_at = now()
         WHERE id = ${id}::uuid AND user_id = ${who.id}::text::uuid
        RETURNING notebook_id::text AS notebook_id`;
      if (rows.length === 0) return false;
      await tx`
        UPDATE space_notebooks SET updated_at = now()
         WHERE id = ${String(rows[0]?.["notebook_id"])}::uuid AND user_id = ${who.id}::text::uuid`;
      return true;
    });
    if (!found) return notFound(NO_NOTEBOOK);
    if (holder !== null) await syncNotebookRefs(sql, who.id, holder, before);
    return json({ success: true });
  } catch (err) {
    console.error("space PATCH /notebooks/entries failed", err);
    return serverError();
  }
});

/** DELETE /v1/notebooks/entries?id=: removes an entry the caller owns and moves its notebook's updatedAt. */
tasks.delete("/notebooks/entries", async (c) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const raw = c.req.query("id");
  if (!raw || !raw.trim()) return badRequest("Missing id.");
  const id = uuidOrNull(raw);
  if (!id) return notFound(NO_NOTEBOOK);
  try {
    const sql = getSql();
    const holder = await entryNotebook(sql, who.id, id);
    const before = holder === null ? [] : await notebookUris(sql, who.id, holder);
    const found = await sql.begin(async (tx) => {
      const rows = await tx`
        DELETE FROM space_notebook_entries WHERE id = ${id}::uuid AND user_id = ${who.id}::text::uuid
        RETURNING notebook_id::text AS notebook_id`;
      if (rows.length === 0) return false;
      await tx`
        UPDATE space_notebooks SET updated_at = now()
         WHERE id = ${String(rows[0]?.["notebook_id"])}::uuid AND user_id = ${who.id}::text::uuid`;
      return true;
    });
    if (!found) return notFound(NO_NOTEBOOK);
    if (holder !== null) await syncNotebookRefs(sql, who.id, holder, before);
    return json({ success: true });
  } catch (err) {
    console.error("space DELETE /notebooks/entries failed", err);
    return serverError();
  }
});

/** Days a page, note or notebook waits in the trash before the daily purge removes it for good. */
export const TRASH_RETENTION_DAYS = 30;

/** Removes for good the notes and notebooks trashed before `cutoff` (by updated_at). Notebook entries cascade. */
export async function purgeTrashedNotes(
  sql: Sql,
  cutoff: Date,
): Promise<{ notes: number; notebooks: number }> {
  const at = cutoff.toISOString();
  const notes = await sql`DELETE FROM space_notes
     WHERE is_trashed AND updated_at < ${at}::timestamptz RETURNING id`;
  const notebooks = await sql`DELETE FROM space_notebooks
     WHERE is_trashed AND updated_at < ${at}::timestamptz RETURNING id`;
  return { notes: notes.length, notebooks: notebooks.length };
}

/**
 * The daily trash purge (fetch.ts scheduled, cron 0 4 * * *): pages trashed more than TRASH_RETENTION_DAYS ago, and
 * notes and notebooks trashed as long ago, are removed for good.
 */
export async function runTrashPurge(
  sql: Sql,
  now: Date,
): Promise<{ pages: number; notes: number; notebooks: number }> {
  const cutoff = new Date(now.getTime() - TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const pages = await purgeTrashedPages(sql, cutoff);
  const { notes, notebooks } = await purgeTrashedNotes(sql, cutoff);
  return { pages, notes, notebooks };
}

export default tasks;
