/**
 * Rimelight Space mail ADMIN routes: shared inboxes, the team links on them, and aliases. Admins manage the
 * addresses here; they never read mail. Every route needs the `admin` role, through the same gate as
 * people-admin.ts.
 *
 * Tables (written by the mail migration): mail_inboxes (one row per address, `kind` 'user' or 'shared', an
 * `archived_at` that is NULL while the inbox is active), mail_inbox_teams, and mail_aliases (an address that
 * delivers into an inbox). An address is held by at most one inbox or alias at a time, except that an alias
 * may share the address of an archived inbox (the offboarding case). Each write that takes an address takes
 * the advisory lock for it first (`lockAddress` in people-admin.ts).
 *
 * The address helpers, COMPANY_MAIL_DOMAIN and the lock live in people-admin.ts, because that module creates
 * and removes user inboxes and must not import this one. They are re-exported here.
 */
import { Hono } from "hono";
import { getDb } from "#db/index.ts";
import { auditFor } from "./audit.ts";
import { isResponse } from "./session.ts";
import {
  ADMIN_DENIED,
  ROLE_ADMIN,
  addressTaken,
  companyAddressField,
  conflict,
  fail,
  gate,
  handle,
  invalid,
  isConstraint,
  isUuid,
  listTeams,
  lockAddress,
  notFound,
  readBody,
  required,
  type Row,
  type Sql,
  type Tx,
} from "./people-admin.ts";

export { COMPANY_MAIL_DOMAIN, companyAddress } from "./people-admin.ts";

const ADDRESS_TAKEN = "address_taken";
const NO_STORE = { "Cache-Control": "no-store" };

const mail = new Hono();

// Admin mail changes (inboxes, aliases) are audited under area mail. Reads are not recorded.
const auditMail = auditFor("mail");
mail.use("/admin/mail/inboxes", auditMail);
mail.use("/admin/mail/inboxes/:id", auditMail);
mail.use("/admin/mail/aliases", auditMail);
mail.use("/admin/mail/aliases/:id", auditMail);

type InboxOut = {
  id: string;
  address: string;
  display_name: string;
  kind: string;
  user_id: string | null;
  user_name: string | null;
  team_ids: string[];
  archived_at: string | null;
};

type AliasOut = {
  id: string;
  address: string;
  inbox_id: string;
  inbox_address: string;
};

const orNull = (value: unknown): string | null =>
  value === null || value === undefined ? null : String(value as string | number);

function toInbox(r: Row): InboxOut {
  return {
    id: String(r.id),
    address: String(r.address),
    display_name: String(r.display_name),
    kind: String(r.kind),
    user_id: orNull(r.user_id),
    user_name: orNull(r.user_name),
    team_ids: (r.team_ids as string[] | null) ?? [],
    archived_at: orNull(r.archived_at),
  };
}

function toAlias(r: Row): AliasOut {
  return {
    id: String(r.id),
    address: String(r.address),
    inbox_id: String(r.inbox_id),
    inbox_address: String(r.inbox_address),
  };
}

/** The inbox select with its team ids and the user's name; callers add their own WHERE or ORDER BY. */
function inboxSelect(sql: Sql) {
  return sql`
    SELECT i.id::text AS id, i.address, i.display_name, i.kind, i.user_id::text AS user_id,
           e.name AS user_name,
           COALESCE((SELECT array_agg(t.team_id::text ORDER BY t.team_id::text)
                       FROM mail_inbox_teams t WHERE t.inbox_id = i.id), '{}') AS team_ids,
           to_char(i.archived_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS archived_at
      FROM mail_inboxes i
      LEFT JOIN employees e ON e.id = i.user_id`;
}

async function loadInbox(sql: Sql, id: string): Promise<InboxOut | null> {
  const rows: Row[] = await sql`${inboxSelect(sql)} WHERE i.id = ${id}::text::uuid`;
  return rows[0] ? toInbox(rows[0]) : null;
}

function aliasSelect(sql: Sql) {
  return sql`
    SELECT a.id::text AS id, a.address, a.inbox_id::text AS inbox_id, i.address AS inbox_address
      FROM mail_aliases a
      JOIN mail_inboxes i ON i.id = a.inbox_id`;
}

async function loadAlias(sql: Sql, id: string): Promise<AliasOut | null> {
  const rows: Row[] = await sql`${aliasSelect(sql)} WHERE a.id = ${id}::text::uuid`;
  return rows[0] ? toAlias(rows[0]) : null;
}

/** Team ids from a request: lower-cased, de-duplicated, each a known team (400 `unknown_team` otherwise). */
async function checkTeams(sql: Sql, teamIds: string[]): Promise<string[]> {
  const unique = [...new Set(teamIds.map((t) => t.trim().toLowerCase()))];
  if (unique.length === 0) return [];
  const known = new Set((await listTeams(sql)).map((t) => t.id));
  for (const id of unique) {
    if (!isUuid(id) || !known.has(id))
      fail(400, "unknown_team", "A team in team_ids does not exist.");
  }
  return unique;
}

async function setTeams(tx: Tx, inboxId: string, teams: string[]): Promise<void> {
  await tx`DELETE FROM mail_inbox_teams WHERE inbox_id = ${inboxId}::text::uuid`;
  for (const team of teams) {
    await tx`
      INSERT INTO mail_inbox_teams (inbox_id, team_id)
      VALUES (${inboxId}::text::uuid, ${team}::text::uuid)`;
  }
}

/** An active inbox to deliver an alias into; a missing one is 422, an archived one 409. */
async function activeTarget(sql: Sql, inboxId: string): Promise<InboxOut> {
  const inbox = isUuid(inboxId) ? await loadInbox(sql, inboxId) : null;
  if (inbox === null) fail(422, "unknown_inbox", "That inbox does not exist.");
  if (inbox.archived_at !== null) conflict("inbox_archived", "That inbox is archived.");
  return inbox;
}

// ---------------------------------------------------------------------------------------------
// Routes: inboxes
// ---------------------------------------------------------------------------------------------

/** GET /admin/mail/inboxes: every inbox, archived ones included. */
mail.get("/admin/mail/inboxes", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const sql = getDb().$client;
    const rows: Row[] = await sql`${inboxSelect(sql)} ORDER BY i.address`;
    return c.json({ inboxes: rows.map(toInbox) }, 200, NO_STORE);
  }),
);

/** POST /admin/mail/inboxes: a new shared inbox. */
mail.post("/admin/mail/inboxes", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const body = await readBody(
      c,
      ["address", "display_name"],
      [],
      ["address", "display_name"],
      ["team_ids"],
    );
    const address = companyAddressField("address", body.address);
    const displayName = required("display_name", body.display_name, 200);

    const sql = getDb().$client;
    const teams = await checkTeams(sql, body.team_ids ?? []);
    let id: string;
    try {
      id = await sql.begin(async (tx) => {
        await lockAddress(tx, address);
        if (await addressTaken(tx, address))
          conflict(ADDRESS_TAKEN, "That address is already in use.");
        const rows: Row[] = await tx`
          INSERT INTO mail_inboxes (address, display_name, kind)
          VALUES (${address}::text, ${displayName}::text, 'shared')
          RETURNING id::text AS id`;
        const newId = String(rows[0]?.id);
        await setTeams(tx, newId, teams);
        return newId;
      });
    } catch (err) {
      if (isConstraint(err)) conflict(ADDRESS_TAKEN, "That address is already in use.");
      throw err;
    }
    const created = await loadInbox(sql, id);
    if (!created) throw new Error("created mail inbox not found");
    return c.json(created, 201, NO_STORE);
  }),
);

/**
 * PATCH /admin/mail/inboxes/:id: display name, teams (shared inboxes only), and archiving. A user's inbox is
 * archived when the person is removed (DELETE /admin/users/:id), so its `archived` flag cannot change here.
 */
mail.patch("/admin/mail/inboxes/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    if (!isUuid(id)) notFound("There is no such inbox.");
    const sql = getDb().$client;
    const current = await loadInbox(sql, id);
    if (!current) notFound("There is no such inbox.");

    const body = await readBody(c, ["display_name"], ["archived"], [], ["team_ids"]);
    const displayName =
      body.display_name === undefined
        ? undefined
        : required("display_name", body.display_name, 200);
    const archive: boolean | undefined = body.archived;
    const teams: string[] | undefined =
      body.team_ids === undefined ? undefined : await checkTeams(sql, body.team_ids);
    if (teams !== undefined && current.kind !== "shared") {
      invalid("team_ids", "only shared inboxes have teams");
    }
    const isArchived = current.archived_at !== null;
    if (current.kind === "user" && archive !== undefined && archive !== isArchived) {
      conflict("user_inbox", "A person's inbox is archived when they are removed, not here.");
    }

    await sql.begin(async (tx) => {
      await lockAddress(tx, current.address);
      if (archive === true && !isArchived) {
        const aliases: Row[] = await tx`
          SELECT 1 FROM mail_aliases WHERE inbox_id = ${id}::text::uuid LIMIT 1`;
        if (aliases.length > 0) {
          conflict(
            "inbox_has_aliases",
            "Aliases still deliver to this inbox. Move or delete them first.",
          );
        }
      }
      if (archive === false && isArchived) {
        // An alias that took the address while the inbox was archived blocks reactivating it.
        const taken: Row[] = await tx`
          SELECT 1 FROM mail_aliases WHERE address = ${current.address}::text LIMIT 1`;
        if (taken.length > 0) conflict(ADDRESS_TAKEN, "An alias already uses this address.");
      }
      await tx`
        UPDATE mail_inboxes SET
          display_name = COALESCE(${displayName ?? null}::text, display_name),
          archived_at = CASE WHEN ${archive ?? null}::bool IS NULL THEN archived_at
                             WHEN ${archive ?? null}::bool THEN COALESCE(archived_at, now())
                             ELSE NULL END
        WHERE id = ${id}::text::uuid`;
      if (teams !== undefined) await setTeams(tx, id, teams);
    });

    const updated = await loadInbox(sql, id);
    if (!updated) notFound("There is no such inbox.");
    return c.json(updated, 200, NO_STORE);
  }),
);

// ---------------------------------------------------------------------------------------------
// Routes: aliases
// ---------------------------------------------------------------------------------------------

/** GET /admin/mail/aliases */
mail.get("/admin/mail/aliases", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const sql = getDb().$client;
    const rows: Row[] = await sql`${aliasSelect(sql)} ORDER BY a.address`;
    return c.json({ aliases: rows.map(toAlias) }, 200, NO_STORE);
  }),
);

/**
 * Writes an alias row for `address` into the inbox `inboxId`. Both addresses are locked (the target's first),
 * the target is re-read as active under that lock, and an address held by any inbox or alias is a 409.
 */
async function insertAlias(sql: Sql, address: string, inboxId: string): Promise<string> {
  const target = await activeTarget(sql, inboxId);
  try {
    return await sql.begin(async (tx) => {
      await lockAddress(tx, target.address);
      await lockAddress(tx, address);
      const live: Row[] = await tx`
        SELECT archived_at FROM mail_inboxes WHERE id = ${inboxId}::text::uuid FOR SHARE`;
      if (live.length === 0) fail(422, "unknown_inbox", "That inbox does not exist.");
      if (live[0].archived_at !== null) conflict("inbox_archived", "That inbox is archived.");
      if (await addressTaken(tx, address))
        conflict(ADDRESS_TAKEN, "That address is already in use.");
      const rows: Row[] = await tx`
        INSERT INTO mail_aliases (address, inbox_id)
        VALUES (${address}::text, ${inboxId}::text::uuid)
        RETURNING id::text AS id`;
      return String(rows[0]?.id);
    });
  } catch (err) {
    if (isConstraint(err)) conflict(ADDRESS_TAKEN, "That address is already in use.");
    throw err;
  }
}

/** POST /admin/mail/aliases */
mail.post("/admin/mail/aliases", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const body = await readBody(c, ["address", "inbox_id"], [], ["address", "inbox_id"]);
    const address = companyAddressField("address", body.address);
    const inboxId = String(body.inbox_id).trim().toLowerCase();
    const sql = getDb().$client;
    const id = await insertAlias(sql, address, inboxId);
    const created = await loadAlias(sql, id);
    if (!created) throw new Error("created mail alias not found");
    return c.json(created, 201, NO_STORE);
  }),
);

/** PATCH /admin/mail/aliases/:id: moves an alias to another active inbox. */
mail.patch("/admin/mail/aliases/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    if (!isUuid(id)) notFound("There is no such alias.");
    const sql = getDb().$client;
    const current = await loadAlias(sql, id);
    if (!current) notFound("There is no such alias.");
    const body = await readBody(c, ["inbox_id"], [], ["inbox_id"]);
    const inboxId = String(body.inbox_id).trim().toLowerCase();
    const target = await activeTarget(sql, inboxId);

    await sql.begin(async (tx) => {
      await lockAddress(tx, target.address);
      const live: Row[] = await tx`
        SELECT archived_at FROM mail_inboxes WHERE id = ${inboxId}::text::uuid FOR SHARE`;
      if (live.length === 0) fail(422, "unknown_inbox", "That inbox does not exist.");
      if (live[0].archived_at !== null) conflict("inbox_archived", "That inbox is archived.");
      const rows: Row[] = await tx`
        UPDATE mail_aliases SET inbox_id = ${inboxId}::text::uuid
         WHERE id = ${id}::text::uuid
        RETURNING id::text AS id`;
      if (rows.length === 0) notFound("There is no such alias.");
    });

    const updated = await loadAlias(sql, id);
    if (!updated) notFound("There is no such alias.");
    return c.json(updated, 200, NO_STORE);
  }),
);

/** DELETE /admin/mail/aliases/:id */
mail.delete("/admin/mail/aliases/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    if (!isUuid(id)) notFound("There is no such alias.");
    const sql = getDb().$client;
    const rows: Row[] = await sql`
      DELETE FROM mail_aliases WHERE id = ${id}::text::uuid RETURNING id::text AS id`;
    if (rows.length === 0) notFound("There is no such alias.");
    return c.body(null, 204, NO_STORE);
  }),
);

export default mail;
