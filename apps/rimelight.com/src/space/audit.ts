/**
 * Space audit log: `recordAudit` writes one event to audit_events (migration 20261204120000_space_audit), and
 * GET /admin/audit reads them back, newest first, for admins. Mounted under /v1 by api.ts.
 *
 * Writing never throws: a failed audit write is logged and swallowed, so it can never fail the action it records.
 * Query parsing lives in audit-logic.ts.
 */
import { Hono } from "hono";
import { getSql } from "#db/index.ts";
import { ADMIN_DENIED, ROLE_ADMIN, gate } from "./people-admin.ts";
import { isResponse } from "./session.ts";
import { type Row, type Sql, badRequest, iso, json, serverError } from "./canvas-access.ts";
import { nextCursor, parseAuditQuery } from "./audit-logic.ts";

export type AuditEvent = {
  /** The employee who acted, or null for system actions. */
  actorId: string | null;
  area: string;
  action: string;
  targetKind: string;
  targetId: string;
  scope?: string;
  detail?: Record<string, unknown>;
};

/** Records one audit event. Never throws: a failure is logged and the caller carries on. */
export async function recordAudit(sql: Sql, e: AuditEvent): Promise<void> {
  try {
    await sql`
      INSERT INTO audit_events (actor_id, area, action, target_kind, target_id, scope, detail)
      VALUES (${e.actorId}::text::uuid, ${e.area}, ${e.action}, ${e.targetKind}, ${e.targetId},
              ${e.scope ?? null}, ${JSON.stringify(e.detail ?? {})}::jsonb)`;
  } catch (err) {
    console.error("space audit write failed", err);
  }
}

/** The detail column as an object: jsonb comes back parsed, but tolerate the text form. */
function detailObject(v: unknown): Record<string, unknown> {
  if (typeof v === "string") {
    try {
      const parsed: unknown = JSON.parse(v);
      return typeof parsed === "object" && parsed !== null
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
}

const audit = new Hono();

audit.get("/admin/audit", async (c) => {
  const who = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
  if (isResponse(who)) return who;

  const parsed = parseAuditQuery({
    area: c.req.query("area"),
    actor: c.req.query("actor"),
    action: c.req.query("action"),
    scope: c.req.query("scope"),
    before: c.req.query("before"),
    limit: c.req.query("limit"),
  });
  if (!parsed.ok) return badRequest(parsed.message);
  const q = parsed.query;
  const area = q.area ?? null;
  const action = q.action ?? null;
  const scope = q.scope ?? null;
  const actor = q.actor ?? null;
  const before = q.before ?? null;

  try {
    const sql = getSql();
    const rows: Row[] = await sql`
      SELECT e.id::text AS id, e.at, e.actor_id::text AS actor_id, a.name AS actor_name,
             e.area, e.action, e.target_kind, e.target_id, e.scope, e.detail
        FROM audit_events e
        LEFT JOIN employees a ON a.id = e.actor_id
       WHERE (${area}::text IS NULL OR e.area = ${area})
         AND (${action}::text IS NULL OR e.action = ${action})
         AND (${scope}::text IS NULL OR e.scope = ${scope})
         AND (${actor}::text IS NULL OR e.actor_id = ${actor}::text::uuid)
         AND (${before}::timestamptz IS NULL OR e.at < ${before}::timestamptz)
       ORDER BY e.at DESC, e.id DESC
       LIMIT ${q.limit}`;

    const events = rows.map((row) => ({
      id: row["id"] as string,
      at: iso(row["at"]),
      actor: row["actor_id"]
        ? { id: row["actor_id"] as string, name: row["actor_name"] as string }
        : null,
      area: row["area"] as string,
      action: row["action"] as string,
      targetKind: row["target_kind"] as string,
      targetId: row["target_id"] as string,
      scope: (row["scope"] as string | null) ?? null,
      detail: detailObject(row["detail"]),
    }));

    return json({ events, next: nextCursor(events, q.limit) });
  } catch (err) {
    console.error("space audit read failed", err);
    return serverError();
  }
});

export default audit;
