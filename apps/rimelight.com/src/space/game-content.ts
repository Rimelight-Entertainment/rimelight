/**
 * Game content for Rimelight Space and `gtc` (Space's PROJECT.md, "Grand Tale content platform"): types, records with their
 * drafts, packs, and builds pulled from drafts. Staff only, under /v1/game-content/:title. Releases are in game-releases.ts.
 */
import type { Context } from "hono";
import { Hono } from "hono";
import { env as workerEnv } from "cloudflare:workers";
import { getSql } from "#db/index.ts";
import { isTitleSlug } from "#api/titles.ts";
import { auditFor } from "./audit.ts";
import { docRoomStub, issueRoomTicket } from "./content/content-live.ts";
import { roomName } from "./content/doc-room-logic.ts";
import { canonicalJson } from "./game-content-values.ts";
import { caller, isResponse } from "./session.ts";
import {
  BODY_MAX,
  backupKey,
  bodyProblem,
  GAME_ROLES,
  HASH,
  type Hidden,
  hiddenIn,
  identityOf,
  IMAGE_MAX,
  IMAGES,
  imageType,
  KEY,
  mayLimit,
  PACK_MAX,
  packKey,
  type Right,
  type Rights,
  rightsOf,
  sha256Hex,
  typeFacts,
  withHidden,
  withoutHidden,
} from "./game-content-logic.ts";

export type Sql = ReturnType<typeof getSql>;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const PAGE = 500;
const NO_STORE = { "Cache-Control": "no-store" };

/** Ends a handler with an error response. */
export class Refusal extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const refuse = (status: number, code: string, message: string): never => {
  throw new Refusal(status, code, message);
};
export const invalid = (message: string): never => refuse(422, "invalid_field", message);

const gameContent = new Hono();
gameContent.use("/game-content/*", auditFor("game-content"));

export type Call = {
  sql: Sql;
  title: string;
  userId: string;
  rights: Rights;
  roles: string[];
  /** What the person can't see, by record, once it was looked up. */
  hidden?: Map<string, Hidden>;
};

/** Refuses a person without the right. */
export const need = ({ rights }: Call, right: Right): void => {
  if (!rights.has(right)) refuse(403, "forbidden", "You don't have permission to do this.");
};

/** Checks the title and the right, runs something for a person, and closes the connection. Throws a Refusal. */
export async function asCall<T>(
  userId: string,
  title: string,
  needs: Right | "read",
  run: (call: Call) => Promise<T>,
): Promise<T> {
  const sql = getSql();
  try {
    if (!isTitleSlug(title)) return refuse(404, "not_found", "There is no such game.");
    const rows = await sql`SELECT role FROM user_roles WHERE user_id = ${userId}::text::uuid`;
    const roles = rows.map((r) => String(r["role"]));
    const call: Call = { sql, title, userId, rights: rightsOf(roles), roles };
    if (needs !== "read") need(call, needs);
    return await run(call);
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

/** Checks the session and runs a handler, which answers with data for a JSON response, or with a whole response. */
export async function handle(
  c: Context,
  needs: Right | "read",
  run: (call: Call) => Promise<unknown>,
): Promise<Response> {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const answer = await asCall(who.id, c.req.param("title") ?? "", needs, run);
    return answer instanceof Response ? answer : Response.json(answer, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof Refusal) {
      return Response.json(
        { error: err.code, message: err.message },
        { status: err.status, headers: NO_STORE },
      );
    }
    console.error(`game content failed ${c.req.method} ${c.req.path}`, err);
    return Response.json(
      { error: "server_error", message: "Something went wrong. Try again in a moment." },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function jsonBody(c: Context): Promise<Record<string, unknown>> {
  const value: unknown = await c.req.json().catch(() => null);
  if (typeof value !== "object" || value === null) return invalid("The request must be JSON.");
  return value as Record<string, unknown>;
}

export const isUnique = (err: unknown, constraint: string): boolean =>
  (err as { code?: string }).code === "23505" &&
  (err as { constraint_name?: string }).constraint_name === constraint;

/** Copies a save or release to the private bucket. A failed copy doesn't undo the save: `gtc backup` still has it. */
export async function keepCopy(title: string, name: string, value: unknown): Promise<void> {
  try {
    await workerEnv.SPACE_BLOB.put(backupKey(title, name), JSON.stringify(value), {
      httpMetadata: { contentType: "application/json" },
    });
  } catch (err) {
    console.error("game content copy failed", title, name, err);
  }
}

/**
 * What the person can't see, by record: everything the draft or the live contents limit to roles they don't have. Older
 * versions follow the same limits, so a new limit also covers what was written before it.
 */
export async function hiddenFrom(call: Call): Promise<Map<string, Hidden>> {
  if (call.hidden) return call.hidden;
  const hidden = new Map<string, Hidden>();
  if (!call.rights.has("all")) {
    const rows = await call.sql`SELECT r.id::text AS id, d.body, v.body AS live FROM gc_records r
      JOIN gc_drafts d ON d.record_id = r.id LEFT JOIN gc_live_items l ON l.record_id = r.id
      LEFT JOIN gc_revisions v ON v.record_id = l.record_id AND v.hash = l.hash
      WHERE r.title = ${call.title} AND (d.body ~ '"(roles|limits|allowedRoles)":' OR v.body ~ '"(roles|limits|allowedRoles)":')`;
    for (const row of rows) {
      const ids: Hidden = new Set();
      for (const body of [row["body"], row["live"]]) {
        if (body !== null) hiddenIn(String(body), call.roles, ids);
      }
      if (ids.size > 0) hidden.set(String(row["id"]), ids);
    }
  }
  call.hidden = hidden;
  return hidden;
}

/** What the person can't see in some contents of a record: what is limited now, and what was limited then. */
async function hiddenOf(call: Call, id: string, body: string): Promise<Hidden> {
  const now = (await hiddenFrom(call)).get(id);
  if (call.rights.has("all") || (!now && !mayLimit(body))) return new Set();
  return hiddenIn(body, call.roles, new Set(now));
}

/**
 * Contents of a record as the person may see them, or null when they may not. `whole` is the hash of all of it, when
 * something was left out.
 */
export async function seenBy(
  call: Call,
  id: string,
  stored: { body: string; hash: string },
): Promise<{ body: string; hash: string; whole?: string } | null> {
  const hidden = await hiddenOf(call, id, stored.body);
  if (hidden.size === 0) return stored;
  const body = withoutHidden(stored.body, hidden);
  if (body === null) return null;
  const hash = await sha256Hex(new TextEncoder().encode(body));
  return hash === stored.hash ? stored : { body, hash, whole: stored.hash };
}

export const typeRows = async ({ sql, title }: Call): Promise<unknown[]> => {
  const rows = await sql`SELECT body FROM gc_types WHERE title = ${title} ORDER BY name`;
  return rows.map((r) => JSON.parse(String(r["body"])) as unknown);
};

/** GET types: every type, as data, whether the person may change records, and the roles content can be limited to. */
gameContent.get("/game-content/:title/types", (c) =>
  handle(c, "read", async (call) => ({
    types: await typeRows(call),
    canEdit: call.rights.has("edit"),
    roles: GAME_ROLES,
  })),
);

/** PUT types: the whole set of type files. A type that has records can't be left out. */
gameContent.put("/game-content/:title/types", (c) =>
  handle(c, "types", async ({ sql, title, userId }) => {
    const { types } = await jsonBody(c);
    if (!Array.isArray(types) || types.length === 0) return invalid("There are no types.");
    const rows: { id: string; name: string; body: string; hash: string }[] = [];
    for (const entry of types as Record<string, unknown>[]) {
      const { id, body, hash } = entry ?? {};
      if (typeof id !== "string" || !UUID.test(id)) return invalid("A type has no valid id.");
      const problem = await bodyProblem(body, hash);
      if (problem !== null) return invalid(problem);
      const facts = typeFacts(body as string, id);
      if (facts === null) return invalid("A type file isn't valid.");
      rows.push({ id, name: facts.name, body: body as string, hash: hash as string });
    }
    const result = await sql.begin(async (tx) => {
      const ids = rows.map((r) => r.id);
      const missing = await tx`SELECT t.name FROM gc_types t WHERE t.title = ${title}
        AND NOT (t.id::text = ANY(string_to_array(${ids.join(",")}::text, ',')))
        AND EXISTS (SELECT 1 FROM gc_records r WHERE r.title = t.title AND r.type_id = t.id) LIMIT 1`;
      if (missing[0]) {
        refuse(409, "in_use", `${String(missing[0]["name"])} still has records.`);
      }
      const before =
        await tx`DELETE FROM gc_types WHERE title = ${title} RETURNING id::text AS id, hash, body,
        name, updated_by::text AS updated_by, updated_at`;
      const old = new Map(before.map((r) => [String(r["id"]), r]));
      let changed = before.length - rows.filter((r) => old.has(r.id)).length;
      for (const row of rows) {
        const same = old.get(row.id);
        const kept = same !== undefined && same["hash"] === row.hash;
        if (!kept) changed++;
        await tx`INSERT INTO gc_types (title, id, name, body, hash, updated_by, updated_at)
          VALUES (${title}, ${row.id}::text::uuid, ${row.name}, ${row.body}, ${row.hash},
            ${kept ? String(same["updated_by"]) : userId}::text::uuid,
            ${kept ? new Date(same["updated_at"] as string).toISOString() : new Date().toISOString()}::timestamptz)`;
      }
      return { changed };
    });
    if (result.changed > 0) await keepCopy(title, `types/${new Date().toISOString()}`, rows);
    return result;
  }),
);

export type RecordRow = {
  id: string;
  type: string;
  key: string;
  code: number | null;
  revision: number;
  body: string | null;
  ready: boolean;
  needs_build: boolean;
  live: boolean;
  draft: boolean;
  /** The ids of the fields and list items the person can't see. */
  hidden: string[];
};
type Wanted = {
  type: string | null;
  key: string | null;
  after: string;
  limit: number;
  text?: string | null;
};

/**
 * Records by key, each with its draft, or its live contents when it has none. `text` is looked for in keys and contents. What
 * the person can't see is left out, and isn't found either.
 */
export async function recordRows(
  call: Call,
  wanted: Wanted,
): Promise<{ records: RecordRow[]; next: string | null }> {
  const hidden = await hiddenFrom(call);
  const found: RecordRow[] = [];
  const text = wanted.text?.toLowerCase();
  let { after } = wanted;
  for (;;) {
    const page = await storedRows(call, { ...wanted, after, limit: wanted.limit + 1 });
    for (const row of page) {
      const ids = hidden.get(row.id);
      if (ids) {
        row.body = row.body === null ? null : withoutHidden(row.body, ids);
        if (ids.has(row.id)) continue;
        const words = `${row.key}\n${row.body ?? ""}`.toLowerCase();
        if (text !== undefined && !words.includes(text)) continue;
        row.hidden = [...ids];
      }
      found.push(row);
    }
    // A page may hold only records the person can't see, so it goes on until there are enough.
    if (page.length <= wanted.limit || found.length > wanted.limit) break;
    after = page.at(-1)!.key;
  }
  const records = found.slice(0, wanted.limit);
  return { records, next: found.length > wanted.limit ? records.at(-1)!.key : null };
}

async function storedRows(
  { sql, title }: Call,
  { type, key, after, limit, text = null }: Wanted,
): Promise<RecordRow[]> {
  const like = text === null ? null : `%${text.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  const rows =
    await sql`SELECT r.id::text AS id, r.type_id::text AS type, r.key, r.code, d.revision::text AS revision,
      COALESCE(d.body, v.body) AS body, d.ready, d.needs_build, d.updated_at, e.name AS updated_by,
      l.hash IS NOT NULL AS live, d.body IS NOT NULL OR l.hash IS NULL AS draft,
      d.body IS NOT NULL AND d.base_hash IS DISTINCT FROM l.hash AS moved
    FROM gc_records r JOIN gc_drafts d ON d.record_id = r.id LEFT JOIN employees e ON e.id = d.updated_by
    LEFT JOIN gc_live_items l ON l.record_id = r.id
    LEFT JOIN gc_revisions v ON v.record_id = l.record_id AND v.hash = l.hash
    WHERE r.title = ${title} AND r.discarded_at IS NULL
      AND (${type}::text IS NULL OR r.type_id = ${type}::text::uuid)
      AND (${like}::text IS NULL OR r.key ILIKE ${like}::text OR COALESCE(d.body, v.body) ILIKE ${like}::text)
      AND (${key}::text IS NULL OR r.key = ${key}::text) AND r.key COLLATE "C" > ${after}::text
    ORDER BY r.key COLLATE "C" LIMIT ${limit}`;
  return rows.map(
    (r) =>
      Object.assign({}, r, {
        revision: Number(r["revision"]),
        hidden: [],
      }) as unknown as RecordRow,
  );
}

/**
 * GET records?type=&key=&after=: a page of records. `after` is the last key of the previous page. `moved` says that live
 * changed since the draft was started.
 */
gameContent.get("/game-content/:title/records", (c) =>
  handle(c, "read", async (call) => {
    const type = c.req.query("type") ?? null;
    if (type !== null && !UUID.test(type)) invalid("type: not an id");
    const key = c.req.query("key") ?? null;
    return recordRows(call, { type, key, after: c.req.query("after") ?? "", limit: PAGE });
  }),
);

/** `version` is empty for an older text of a page that was in no release, and `live_at` is then when it was kept. */
export type Version = { version: string; live_at: string; made_by: string | null; body: string };

/** The versions in which a record changed, newest first. */
export async function historyOf(call: Call, id: string): Promise<{ versions: Version[] }> {
  const { sql, title } = call;
  const rows = await sql`SELECT g.version, g.live_at, e.name AS made_by, v.body
    FROM gc_release_items i JOIN gc_releases g ON g.id = i.release_id AND g.title = ${title} AND g.status = 'live'
    JOIN gc_revisions v ON v.record_id = i.record_id AND v.hash = i.hash
    LEFT JOIN employees e ON e.id = v.created_by
    WHERE i.record_id = ${id}::text::uuid
    UNION ALL SELECT '', v.created_at, e.name, v.body FROM gc_revisions v JOIN gc_page_rooms p USING (record_id)
    JOIN gc_records r ON r.id = v.record_id AND r.title = ${title} LEFT JOIN employees e ON e.id = v.created_by
    WHERE v.record_id = ${id}::text::uuid AND NOT EXISTS (SELECT 1 FROM gc_release_items i
      WHERE i.record_id = v.record_id AND i.hash = v.hash)
    ORDER BY 2 DESC LIMIT ${PAGE}`;
  const versions: Version[] = [];
  for (const row of rows as unknown as Version[]) {
    const seen = await seenBy(call, id, { body: row.body, hash: "" });
    if (seen) versions.push({ ...row, body: seen.body });
  }
  return { versions };
}

/** GET records/:id/history. */
gameContent.get("/game-content/:title/records/:id/history", (c) =>
  handle(c, "read", async (call) => {
    const id = c.req.param("id") ?? "";
    return UUID.test(id)
      ? historyOf(call, id)
      : refuse(404, "not_found", "There is no such record.");
  }),
);

type Created = {
  id: string;
  key: string;
  code: number | null;
  revision: number;
  body: string | null;
};

/**
 * Creates a record with an empty draft. The server hands out the player code: the next one after the highest used in the
 * type's range. A page starts internal, so nothing of it is published before someone says so. Choosing the id or the code, for an import, needs the right to change types.
 */
export async function createRecord(call: Call, given: Record<string, unknown>): Promise<Created> {
  const { sql, title, userId, rights } = call;
  const { type, key, id = null, code = null } = given;
  if (typeof type !== "string" || !UUID.test(type)) return invalid("type: not an id");
  if (typeof key !== "string" || !KEY.test(key) || key.length > 120) {
    return invalid('key: use lowercase words with dots, such as "item.ore.copper"');
  }
  if (id !== null || code !== null) {
    need(call, "types");
    if (id !== null && (typeof id !== "string" || !UUID.test(id))) return invalid("id: not an id");
    if (code !== null && !Number.isInteger(code)) return invalid("code: not a whole number");
  }
  const found =
    await sql`SELECT body FROM gc_types WHERE title = ${title} AND id = ${type}::text::uuid`;
  const facts = found[0] ? typeFacts(String(found[0]["body"]), type) : null;
  if (facts === null || facts.key === "") return invalid("type: there is no such type");
  if (facts.preview && !rights.has("types")) refuse(409, "preview", PREVIEW);
  if (!key.startsWith(`${facts.key}.`)) return invalid(`key: must start with "${facts.key}."`);
  const { codes } = facts;
  if (
    code !== null &&
    (codes === null || (code as number) < codes.from || (code as number) > codes.to)
  ) {
    return invalid(`code: outside the range of ${facts.name}`);
  }
  try {
    return await sql.begin(async (tx) => {
      let next = code as number | null;
      if (next === null && codes !== null) {
        // One at a time per game, so two people creating at once don't get the same code.
        await tx`SELECT pg_advisory_xact_lock(hashtext(${`gc_codes:${title}`}))`;
        const top =
          await tx`SELECT COALESCE(MAX(code), ${codes.from - 1}::int) + 1 AS next FROM gc_records
            WHERE title = ${title} AND code BETWEEN ${codes.from}::int AND ${codes.to}::int`;
        next = Number(top[0]!["next"]);
        if (next > codes.to) refuse(409, "no_codes", `${facts.name} has no player codes left.`);
      }
      const made = await tx`INSERT INTO gc_records (id, title, type_id, key, code, created_by)
          VALUES (COALESCE(${id as string | null}::text::uuid, gen_random_uuid()), ${title}, ${type}::text::uuid, ${key},
            ${next}::int, ${userId}::text::uuid) RETURNING id::text AS id`;
      const recordId = String(made[0]!["id"]);
      const body =
        facts.page === null
          ? null
          : canonicalJson({
              id: recordId,
              type,
              key,
              code: next ?? undefined,
              mark: "internal",
              values: {},
            });
      const hash = body === null ? null : await sha256Hex(new TextEncoder().encode(body));
      await tx`INSERT INTO gc_drafts (record_id, body, hash, updated_by)
        VALUES (${recordId}::text::uuid, ${body}, ${hash}, ${userId}::text::uuid)`;
      return { id: recordId, key, code: next, revision: 0, body };
    });
  } catch (err) {
    if (isUnique(err, "gc_records_title_key_key")) {
      return refuse(409, "conflict", `Another record already has the key ${key}.`);
    }
    if (isUnique(err, "gc_records_title_code_key") || isUnique(err, "gc_records_pkey")) {
      return refuse(409, "conflict", "Another record already has this id or player code.");
    }
    throw err;
  }
}

/** POST records: body { type, key, id?, code? }. */
gameContent.post("/game-content/:title/records", (c) =>
  handle(c, "edit", async (call) => createRecord(call, await jsonBody(c))),
);

const PREVIEW =
  "This is a copy. It is still made in the game's editor, and can be changed here once its type moves.";

/** Lets the open room of a page save its text, or take in what was saved outside it. The save itself doesn't depend on it. */
async function settleRoom(sql: Sql, id: string): Promise<void> {
  const rows = await sql`SELECT 1 FROM gc_page_rooms WHERE record_id = ${id}::text::uuid`;
  if (rows.length === 0) return;
  await docRoomStub(roomName("game", id))
    .settle()
    .catch((err: unknown) => console.error("game page room not settled", id, err));
}

/**
 * POST records/:id/live-ticket: a single-use ticket for the room where a page's text is written. It is read-only for someone
 * who can't change records. The room holds the whole text, so someone who can't see all of it can't join.
 */
gameContent.post("/game-content/:title/records/:id/live-ticket", (c) =>
  handle(c, "read", async (call) => {
    const { sql, title, userId, rights } = call;
    const id = c.req.param("id") ?? "";
    const hidden = (await hiddenFrom(call)).get(id);
    if (!UUID.test(id) || hidden?.has(id)) refuse(404, "not_found", "There is no such page.");
    if (hidden) {
      refuse(403, "hidden", "This page has parts you can't see, so you can only read it.");
    }
    const rows =
      await sql`SELECT r.type_id::text AS type, t.body, (SELECT name FROM employees WHERE id = ${userId}::text::uuid) AS name
        FROM gc_records r JOIN gc_types t ON t.title = r.title AND t.id = r.type_id
        WHERE r.title = ${title} AND r.id = ${id}::text::uuid AND r.discarded_at IS NULL`;
    const facts = rows[0] ? typeFacts(String(rows[0]["body"]), String(rows[0]["type"])) : null;
    if (!facts?.page) return refuse(404, "not_found", "There is no such page.");
    const who = { id: userId, display_name: String(rows[0]!["name"] ?? "") };
    const readonly = !rights.has("edit") || facts.preview;
    return issueRoomTicket(roomName("game", id), { kind: "game", pageId: id }, who, readonly);
  }),
);

/** Whether a candidate that may still go live contains the record. */
const inCandidate = (tx: Sql, id: string) =>
  tx`SELECT 1 FROM gc_release_items i JOIN gc_releases g ON g.id = i.release_id
    WHERE i.record_id = ${id}::text::uuid AND g.status IN ('candidate', 'approved') LIMIT 1`;

/**
 * Saves a draft, from { revision, body, hash, ready, needs_build }, if `revision` is still the current one. The contents may carry a new key until the record is in a candidate or has been live; the id, type and player
 * code can't change. Saving also accepts whatever is live now as the draft's base. Parts the person can't see stay as they are.
 */
export async function saveDraft(
  call: Call,
  id: string,
  given: Record<string, unknown>,
): Promise<{ revision: number }> {
  if (!UUID.test(id)) refuse(404, "not_found", "There is no such record.");
  const { sql, title, userId, rights } = call;
  const { revision, ready, needs_build, preview } = given;
  let { body, hash } = given;
  if (!Number.isInteger(revision)) return invalid("revision: not a whole number");
  const problem = await bodyProblem(body, hash);
  if (problem !== null) return invalid(problem);
  const claimed = identityOf(body as string);
  if (claimed === null) return invalid("The contents aren't a record.");
  const hidden = (await hiddenFrom(call)).get(id) ?? new Set<string>();
  if (hidden.has(id)) refuse(404, "not_found", "There is no such record.");
  await settleRoom(sql, id);
  try {
    const saved = await sql.begin(async (tx) => {
      const rows =
        await tx`SELECT r.type_id::text AS type, r.key, r.code, r.first_live, d.revision::text AS revision, t.body AS type_body,
            COALESCE(d.body, v.body) AS body
          FROM gc_records r JOIN gc_drafts d ON d.record_id = r.id
          LEFT JOIN gc_types t ON t.title = r.title AND t.id = r.type_id
          LEFT JOIN gc_live_items l ON l.record_id = r.id
          LEFT JOIN gc_revisions v ON v.record_id = l.record_id AND v.hash = l.hash
          WHERE r.title = ${title} AND r.id = ${id}::text::uuid AND r.discarded_at IS NULL FOR UPDATE OF r, d`;
      const row = rows[0];
      if (!row) return refuse(404, "not_found", "There is no such record.");
      if (Number(row["revision"]) !== revision) {
        return refuse(409, "stale", "Someone else changed this record. Load it again first.");
      }
      const facts = typeFacts(String(row["type_body"]), String(row["type"]));
      // `preview` is what an import says when it copies such a record again.
      if (facts?.preview && (preview !== true || ready === true || !rights.has("types"))) {
        refuse(409, "preview", PREVIEW);
      }
      const code = row["code"] as number | null;
      if (claimed.id !== id || claimed.type !== row["type"] || claimed.code !== code) {
        return invalid("The contents belong to another record.");
      }
      if (hidden.size > 0) {
        body = withHidden(String(row["body"]), body as string, hidden);
        if (body === null) {
          return refuse(
            409,
            "hidden",
            "You removed something with parts you can't see. Ask someone who sees them.",
          );
        }
        if ((body as string).length > BODY_MAX) invalid("The contents are too large.");
        hash = await sha256Hex(new TextEncoder().encode(body as string));
      }
      const lost = rights.has("all") ? new Set<string>() : hiddenIn(body as string, call.roles);
      if ([...lost].some((part) => !hidden.has(part))) {
        invalid("You would limit something to roles you don't have, and couldn't see it any more.");
      }
      if (claimed.key !== row["key"]) {
        if (row["first_live"] !== null) invalid("key: it has been live, so it can't change");
        if ((await inCandidate(tx as unknown as Sql, id)).length > 0) {
          refuse(409, "in_use", "A release candidate has this record, so its key can't change.");
        }
        if (!KEY.test(claimed.key) || !facts || !claimed.key.startsWith(`${facts.key}.`)) {
          return invalid(`key: must start with "${facts?.key ?? ""}."`);
        }
        await tx`UPDATE gc_records SET key = ${claimed.key} WHERE id = ${id}::text::uuid`;
      }
      const live = await tx`SELECT hash FROM gc_live_items WHERE record_id = ${id}::text::uuid`;
      const liveHash = live[0] ? String(live[0]["hash"]) : null;
      // Contents that are the live ones again are no draft.
      const same = hash === liveHash;
      await tx`UPDATE gc_drafts SET revision = revision + 1, body = ${same ? null : (body as string)},
            hash = ${same ? null : (hash as string)}, base_hash = ${same ? null : liveHash},
            ready = ${!same && ready === true}, needs_build = ${!same && needs_build === true},
            updated_by = ${userId}::text::uuid, updated_at = now()
          WHERE record_id = ${id}::text::uuid`;
      return { revision: (revision as number) + 1 };
    });
    await keepCopy(title, `drafts/${id}/${saved.revision}`, { body, hash, ready, by: userId });
    await settleRoom(sql, id);
    return saved;
  } catch (err) {
    if (isUnique(err, "gc_records_title_key_key")) {
      return refuse(409, "conflict", `Another record already has the key ${claimed.key}.`);
    }
    throw err;
  }
}

/** PUT records/:id/draft. */
gameContent.put("/game-content/:title/records/:id/draft", (c) =>
  handle(c, "edit", async (call) => saveDraft(call, c.req.param("id") ?? "", await jsonBody(c))),
);

/**
 * DELETE records/:id/draft?revision=: discards the draft, so live is what counts again. A record that was never live is gone
 * with it: its key is free again, but its id and player code are never used for another.
 */
gameContent.delete("/game-content/:title/records/:id/draft", (c) =>
  handle(c, "edit", async (call) => {
    const { sql, title, userId, rights } = call;
    const id = c.req.param("id") ?? "";
    const hidden = (await hiddenFrom(call)).get(id);
    if (!UUID.test(id) || hidden?.has(id)) refuse(404, "not_found", "There is no such record.");
    if (hidden) {
      refuse(409, "hidden", "It has parts you can't see. Ask someone who sees them to discard it.");
    }
    const revision = Number(c.req.query("revision"));
    await settleRoom(sql, id);
    const discarded = await sql.begin(async (tx) => {
      const rows =
        await tx`SELECT r.first_live, r.type_id::text AS type, t.body AS type_body, d.revision::text AS revision
        FROM gc_records r JOIN gc_drafts d ON d.record_id = r.id
        LEFT JOIN gc_types t ON t.title = r.title AND t.id = r.type_id
        WHERE r.title = ${title} AND r.id = ${id}::text::uuid AND r.discarded_at IS NULL FOR UPDATE OF r, d`;
      const row = rows[0];
      if (!row) return refuse(404, "not_found", "There is no such record.");
      if (Number(row["revision"]) !== revision) {
        return refuse(409, "stale", "Someone else changed this record. Load it again first.");
      }
      if (
        typeFacts(String(row["type_body"]), String(row["type"]))?.preview &&
        !rights.has("types")
      ) {
        refuse(409, "preview", PREVIEW);
      }
      if (row["first_live"] === null) {
        if ((await inCandidate(tx as unknown as Sql, id)).length > 0) {
          refuse(409, "in_use", "A release candidate has this record. Drop the candidate first.");
        }
        await tx`UPDATE gc_records SET discarded_at = now(), key = ${`discarded.${id}`} WHERE id = ${id}::text::uuid`;
      }
      await tx`UPDATE gc_drafts SET revision = revision + 1, body = NULL, hash = NULL, base_hash = NULL, ready = false,
          needs_build = false, updated_by = ${userId}::text::uuid, updated_at = now()
        WHERE record_id = ${id}::text::uuid`;
      return { revision: revision + 1 };
    });
    await settleRoom(sql, id);
    return discarded;
  }),
);

/**
 * GET contents?after=: everything a compile reads, a page of records at a time, by id: each record's live contents and its
 * draft. `types` are the uploaded type files; `live` has the live version and the types it was made with. `unseen` lists the
 * records the person can't see, with their hashes, so a build of the rest still knows what content it was made from.
 */
gameContent.get("/game-content/:title/contents", (c) =>
  handle(c, "read", async (call) => {
    const { sql, title } = call;
    const after = c.req.query("after") ?? null;
    if (after !== null && !UUID.test(after)) invalid("after: not an id");
    const rows =
      await sql`SELECT r.id::text AS id, d.body, d.hash, d.ready, d.needs_build, v.body AS live_body, v.hash AS live_hash
      FROM gc_records r JOIN gc_drafts d ON d.record_id = r.id
      LEFT JOIN gc_live_items l ON l.record_id = r.id
      LEFT JOIN gc_revisions v ON v.record_id = l.record_id AND v.hash = l.hash
      WHERE r.title = ${title} AND r.discarded_at IS NULL AND (d.body IS NOT NULL OR v.body IS NOT NULL)
        AND (${after}::text IS NULL OR r.id > ${after}::text::uuid)
      ORDER BY r.id LIMIT ${PAGE + 1}`;
    const [records, unseen]: [unknown[], unknown[]] = [[], []];
    for (const r of rows.slice(0, PAGE)) {
      const id = String(r["id"]);
      const part = async (body: unknown, hash: unknown) =>
        typeof body === "string" ? seenBy(call, id, { body, hash: String(hash) }) : null;
      const [seenLive, seenDraft] = [
        await part(r["live_body"], r["live_hash"]),
        await part(r["body"], r["hash"]),
      ];
      if (seenLive === null && seenDraft === null) {
        unseen.push({ id, live: r["live_hash"], draft: r["hash"] });
        continue;
      }
      records.push({
        live: seenLive,
        draft: seenDraft && { ...seenDraft, ready: r["ready"], needs_build: r["needs_build"] },
      });
    }
    const live = await sql`SELECT g.id::text AS id, g.version, s.body FROM gc_channels h
      JOIN gc_releases g ON g.id = h.release_id JOIN gc_type_sets s ON s.title = g.title AND s.hash = g.types_hash
      WHERE h.title = ${title} AND h.channel = 'live'`;
    return {
      types: await typeRows(call),
      live: live[0]
        ? {
            id: Number(live[0]["id"]),
            version: live[0]["version"],
            types: JSON.parse(String(live[0]["body"])) as unknown,
          }
        : null,
      // English is always on. Others can be switched on once releases carry the language settings.
      languages: [],
      records,
      unseen,
      next: rows.length > PAGE ? rows[PAGE - 1]!["id"] : null,
    };
  }),
);

/** PUT packs/:hash: stores a pack. The bucket refuses bytes that don't match the hash. */
gameContent.put("/game-content/:title/packs/:hash", (c) =>
  handle(c, "read", async ({ rights }) => {
    if (rights.size === 0) refuse(403, "forbidden", "You don't have permission to do this.");
    const hash = c.req.param("hash") ?? "";
    if (!HASH.test(hash)) return invalid("The hash isn't valid.");
    const size = Number(c.req.header("Content-Length") ?? 0);
    if (size > PACK_MAX) refuse(413, "too_large", "The pack is too large.");
    if ((await workerEnv.SPACE_BLOB.head(packKey(hash))) === null) {
      const bytes = await c.req.arrayBuffer();
      if (bytes.byteLength > PACK_MAX) refuse(413, "too_large", "The pack is too large.");
      try {
        await workerEnv.SPACE_BLOB.put(packKey(hash), bytes, {
          sha256: hash,
          httpMetadata: { contentType: "application/json" },
        });
      } catch (err) {
        console.error("game content pack refused", hash, err);
        return invalid("The pack doesn't match its hash.");
      }
    }
    return { hash };
  }),
);

/** PUT images/:hash: stores a PNG, JPEG or WebP image under the hash of its bytes. */
gameContent.put("/game-content/:title/images/:hash", (c) =>
  handle(c, "edit", async () => {
    const hash = c.req.param("hash") ?? "";
    if (!HASH.test(hash)) return invalid("The hash isn't valid.");
    const tooLarge = () => refuse(413, "too_large", "The image is larger than 5 MB.");
    if (Number(c.req.header("Content-Length") ?? 0) > IMAGE_MAX) tooLarge();
    if ((await workerEnv.SPACE_BLOB.head(IMAGES + hash)) === null) {
      const bytes = await c.req.arrayBuffer();
      if (bytes.byteLength > IMAGE_MAX) tooLarge();
      const type = imageType(new Uint8Array(bytes));
      if (type === null) return invalid("Choose a PNG, JPEG or WebP image.");
      try {
        await workerEnv.SPACE_BLOB.put(IMAGES + hash, bytes, {
          sha256: hash,
          httpMetadata: { contentType: type },
        });
      } catch (err) {
        console.error("game content image refused", hash, err);
        return invalid("The image doesn't match its hash.");
      }
    }
    return { hash };
  }),
);

/** GET images/:hash: a stored image. */
gameContent.get("/game-content/:title/images/:hash", (c) =>
  handle(c, "read", async () => {
    const hash = c.req.param("hash") ?? "";
    const image = HASH.test(hash) ? await workerEnv.SPACE_BLOB.get(IMAGES + hash) : null;
    if (image === null) return refuse(404, "not_found", "There is no such image.");
    return new Response(image.body, {
      headers: {
        "Content-Type": image.httpMetadata?.contentType ?? "application/octet-stream",
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }),
);

/** Refuses a build whose packs or images aren't all stored. `images` is the list the compiler reported. */
export async function needFiles(packs: readonly string[], images: unknown): Promise<void> {
  if (!Array.isArray(images) || !images.every((i) => typeof i === "string" && HASH.test(i))) {
    return invalid("images: not a valid list");
  }
  for (const pack of packs) {
    if ((await workerEnv.SPACE_BLOB.head(packKey(pack))) === null) {
      refuse(409, "missing_pack", "Upload the packs first.");
    }
  }
  const missing = new Set(images as string[]);
  let from: { cursor?: string } | null = {};
  while (missing.size > 0 && from !== null) {
    const page: R2Objects = await workerEnv.SPACE_BLOB.list({ prefix: IMAGES, ...from });
    for (const object of page.objects) missing.delete(object.key.slice(IMAGES.length));
    from = page.truncated ? { cursor: page.cursor } : null;
  }
  if (missing.size > 0) refuse(409, "missing_image", "An image isn't uploaded. Choose it again.");
}

/**
 * POST dev-builds: registers a build of the drafts, so the game API knows its rules. One with a `branch` was pulled into the
 * repository. One without is what the dev channel holds from now on, and is made by someone who sees everything.
 */
gameContent.post("/game-content/:title/dev-builds", (c) =>
  handle(c, "edit", async (call) => {
    const { sql, title, userId } = call;
    const body = await jsonBody(c);
    const hash = (name: string): string => {
      const value = body[name];
      return typeof value === "string" && HASH.test(value)
        ? value
        : invalid(`${name}: not a valid hash`);
    };
    const branch = body["branch"] ?? null;
    if (branch !== null && (typeof branch !== "string" || branch === "" || branch.length > 200)) {
      return invalid("branch: enter a name");
    }
    if (branch === null) need(call, "all");
    const packs = [hash("server_pack"), hash("client_pack"), hash("rules_pack")];
    await needFiles(packs, body["images"]);
    const rows =
      await sql`INSERT INTO gc_dev_builds (title, branch, content_hash, server_fingerprint, client_fingerprint,
        server_pack, client_pack, rules_pack, created_by)
      VALUES (${title}, ${branch}, ${hash("content_hash")}, ${hash("server_fingerprint")}, ${hash("client_fingerprint")},
        ${packs[0]!}, ${packs[1]!}, ${packs[2]!}, ${userId}::text::uuid)
      RETURNING id::text AS id`;
    // The dev channel and each branch use their newest build. The ones before it are kept for a week.
    await sql`DELETE FROM gc_dev_builds d WHERE title = ${title} AND created_at < now() - interval '7 days'
      AND EXISTS (SELECT 1 FROM gc_dev_builds n WHERE n.title = d.title AND n.branch IS NOT DISTINCT FROM d.branch
        AND n.id > d.id)`;
    return { release: `dev-${String(rows[0]!["id"])}` };
  }),
);

/** GET pins: the build each Git branch uses. */
gameContent.get("/game-content/:title/pins", (c) =>
  handle(c, "read", async ({ sql, title }) => ({
    pins: await sql`SELECT DISTINCT ON (d.branch) d.branch, 'dev-' || d.id AS release, d.created_at,
        e.name AS created_by
      FROM gc_dev_builds d LEFT JOIN employees e ON e.id = d.created_by
      WHERE d.title = ${title} AND d.branch IS NOT NULL ORDER BY d.branch, d.id DESC`,
  })),
);

/** DELETE pins?branch=: forgets the builds of a branch that is gone. The game API then refuses them. */
gameContent.delete("/game-content/:title/pins", (c) =>
  handle(c, "edit", async ({ sql, title }) => {
    const branch = c.req.query("branch") ?? "";
    const gone =
      await sql`DELETE FROM gc_dev_builds WHERE title = ${title} AND branch = ${branch} RETURNING id`;
    if (gone.length === 0) refuse(404, "not_found", "That branch has no build.");
    return { removed: gone.length };
  }),
);

export default gameContent;
