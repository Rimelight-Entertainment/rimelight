/**
 * Space audit log, on the shared package @rimelight/audit. This file is the Postgres side: the AuditStore over
 * audit_events (migrations 20261204120000_space_audit and 20261207120000_space_audit_v2) and audit_settings, the
 * recorder every area writes through, the per-router middleware, and the admin API mounted under /v1 by api.ts.
 *
 * Writing never throws: the recorder logs and swallows a failed write, so it never fails the action it records.
 * The hash chain (seq, prev_hash, hash) is extended under a transaction-scoped advisory lock.
 * Retention purge is the only way rows leave the table: the database trigger allows DELETE only inside purge's
 * transaction (rimelight.audit_purge = 'on').
 */
import type { Context } from "hono";
import {
  type AuditEventInput,
  type AuditQuery,
  type AuditRecord,
  type AuditSettings,
  type AuditStore,
  type ExportSchedule,
  auditMiddleware,
  createRecorder,
  runAuditJobs,
} from "@rimelight/audit";
import { auditApi } from "@rimelight/audit/api";
import type { DriveEnv } from "@rimelight/drive";
import { parseDriveId } from "@rimelight/drive/types";
import type { DriveDO } from "@rimelight/drive/do";
import { env as workerEnv } from "cloudflare:workers";
import { getSql } from "#db/index.ts";
import { type Row, type Sql, iso } from "./canvas-access.ts";
import { DRIVE_LIMITS } from "./limits.ts";
import { type Caller, caller, isResponse } from "./session.ts";

/** The chain's genesis: the prev_hash of the first chained row, and the hash a NULL (legacy) row stands for. */
const GENESIS = "0".repeat(64);

const DEFAULT_SETTINGS = {
  retention: { "*": null },
  logReads: true,
  alertRules: [],
  schedules: [],
} as unknown as AuditSettings;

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

function toRecord(r: Row): AuditRecord {
  return {
    id: String(r["id"]),
    at: iso(r["at"]),
    seq: Number(r["seq"] ?? 0),
    actor: r["actor_id"] ? { id: String(r["actor_id"]), name: String(r["actor_name"]) } : null,
    area: r["area"],
    action: r["action"],
    targetKind: r["target_kind"],
    targetId: r["target_id"],
    scope: r["scope"] ?? null,
    detail: detailObject(r["detail"]),
    ip: r["ip"] ?? null,
    userAgent: r["user_agent"] ?? null,
    requestId: r["request_id"] ?? null,
    prevHash: r["prev_hash"] ?? null,
    hash: r["hash"] ?? null,
  } as AuditRecord;
}

/** The WHERE clause for a query. Every filter is optional: a null parameter matches everything. */
function filterSql(sql: Sql, q: AuditQuery) {
  const pattern = q.q ? `%${q.q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%` : null;
  const area = q.area ?? null;
  const action = q.action ?? null;
  const actor = q.actor ?? null;
  const scope = q.scope ?? null;
  const targetKind = q.targetKind ?? null;
  const targetId = q.targetId ?? null;
  const after = q.after ?? null;
  const before = q.before ?? null;
  const cursorAt = q.cursor?.at ?? null;
  const cursorId = q.cursor?.id ?? null;
  return sql`WHERE (${area}::text IS NULL OR e.area = ${area}::text)
    AND (${action}::text IS NULL OR e.action = ${action}::text)
    AND (${actor}::text IS NULL OR e.actor_id = ${actor}::text::uuid)
    AND (${scope}::text IS NULL OR e.scope = ${scope}::text)
    AND (${targetKind}::text IS NULL OR e.target_kind = ${targetKind}::text)
    AND (${targetId}::text IS NULL OR e.target_id = ${targetId}::text)
    AND (${after}::timestamptz IS NULL OR e.at >= ${after}::timestamptz)
    AND (${before}::timestamptz IS NULL OR e.at < ${before}::timestamptz)
    AND (${pattern}::text IS NULL OR e.action ILIKE ${pattern}::text
         OR e.target_id ILIKE ${pattern}::text OR e.detail::text ILIKE ${pattern}::text)
    AND (${cursorAt}::timestamptz IS NULL
         OR (e.at, e.id) < (${cursorAt}::timestamptz, ${cursorId}::text::uuid))`;
}

async function listRows(q: AuditQuery): Promise<AuditRecord[]> {
  const sql = getSql();
  const rows: Row[] = await sql`
    SELECT e.id::text AS id, e.at, e.seq, e.actor_id::text AS actor_id, a.name AS actor_name,
       e.area, e.action, e.target_kind, e.target_id, e.scope, e.detail,
       e.ip, e.user_agent, e.request_id, e.prev_hash, e.hash
      FROM audit_events e
      LEFT JOIN employees a ON a.id = e.actor_id
      ${filterSql(sql, q)}
     ORDER BY e.at DESC, e.id DESC
     LIMIT ${q.limit}`;
  return rows.map(toRecord);
}

const store: AuditStore = {
  async append(e: AuditEventInput & { at: Date }, chain) {
    const sql = getSql();
    return sql.begin(async (tx) => {
      // One chain writer at a time. The lock ends with the transaction.
      await tx`SELECT pg_advisory_xact_lock(hashtext('rimelight.audit_chain'))`;
      const last: Row[] = await tx`SELECT seq, hash FROM audit_events ORDER BY seq DESC LIMIT 1`;
      // Legacy rows have a NULL hash: the chain continues from the genesis value at their seq.
      const prevSeq = Number(last[0]?.["seq"] ?? 0);
      const prevHash = (last[0]?.["hash"] as string | null) ?? GENESIS;
      const link = await chain(prevHash, prevSeq);
      const inserted: Row[] = await tx`
        INSERT INTO audit_events (at, actor_id, area, action, target_kind, target_id, scope, detail,
                                  ip, user_agent, request_id, seq, prev_hash, hash)
        VALUES (${e.at.toISOString()}::timestamptz, ${e.actorId ?? null}::text::uuid, ${e.area}::text,
                ${e.action}::text, ${e.targetKind}::text, ${e.targetId}::text, ${e.scope ?? null}::text,
                ${JSON.stringify(e.detail ?? {})}::jsonb, ${e.ip ?? null}::text, ${e.userAgent ?? null}::text,
                ${e.requestId ?? null}::text, ${link.seq}::bigint, ${link.prevHash}::text, ${link.hash}::text)
        RETURNING id::text AS id`;
      let actorName: string | null = null;
      if (e.actorId) {
        const who: Row[] = await tx`SELECT name FROM employees WHERE id = ${e.actorId}::text::uuid`;
        actorName = (who[0]?.["name"] as string | undefined) ?? null;
      }
      return {
        id: String(inserted[0]?.["id"]),
        at: e.at.toISOString(),
        seq: link.seq,
        actor: e.actorId && actorName !== null ? { id: e.actorId, name: actorName } : null,
        area: e.area,
        action: e.action,
        targetKind: e.targetKind,
        targetId: e.targetId,
        scope: e.scope ?? null,
        detail: e.detail ?? {},
        ip: e.ip ?? null,
        userAgent: e.userAgent ?? null,
        requestId: e.requestId ?? null,
        prevHash: link.prevHash,
        hash: link.hash,
      } as AuditRecord;
    });
  },

  list: listRows,

  async *stream(q: AuditQuery) {
    let cursor = q.cursor;
    for (;;) {
      const page = await listRows(cursor ? { ...q, cursor } : q);
      for (const record of page) yield record;
      const last = page[page.length - 1];
      if (page.length < q.limit || !last) return;
      cursor = { at: last.at, id: last.id };
    }
  },

  async chain(fromSeq: number, limit: number) {
    const sql = getSql();
    const rows: Row[] = await sql`
      SELECT e.id::text AS id, e.at, e.seq, e.actor_id::text AS actor_id, a.name AS actor_name,
       e.area, e.action, e.target_kind, e.target_id, e.scope, e.detail,
       e.ip, e.user_agent, e.request_id, e.prev_hash, e.hash
        FROM audit_events e
        LEFT JOIN employees a ON a.id = e.actor_id
       WHERE e.seq > ${fromSeq}::bigint
         AND e.hash IS NOT NULL -- legacy rows predate the chain; verify anchors on the first chained row
       ORDER BY e.seq ASC
       LIMIT ${limit}`;
    return rows.map(toRecord);
  },

  async stats(q: AuditQuery) {
    const sql = getSql();
    const byArea: Row[] = await sql`
      SELECT e.area AS key, count(*)::int AS count
        FROM audit_events e ${filterSql(sql, q)}
       GROUP BY e.area ORDER BY count DESC, e.area`;
    const byActor: Row[] = await sql`
      SELECT e.actor_id::text AS key, a.name AS name, count(*)::int AS count
        FROM audit_events e LEFT JOIN employees a ON a.id = e.actor_id ${filterSql(sql, q)}
       GROUP BY e.actor_id, a.name ORDER BY count DESC, a.name`;
    const byDay: Row[] = await sql`
      SELECT to_char(e.at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, count(*)::int AS count
        FROM audit_events e ${filterSql(sql, q)}
       GROUP BY 1 ORDER BY 1`;
    return {
      byArea: byArea.map((r) => ({ key: r["key"], count: Number(r["count"]) })),
      byActor: byActor.map((r) => ({
        key: r["key"] ?? null,
        name: r["name"] ?? null,
        count: Number(r["count"]),
      })),
      byDay: byDay.map((r) => ({ day: r["day"], count: Number(r["count"]) })),
    } as unknown as Awaited<ReturnType<AuditStore["stats"]>>;
  },

  async count(q: AuditQuery) {
    const sql = getSql();
    const rows: Row[] =
      await sql`SELECT count(*)::int AS n FROM audit_events e ${filterSql(sql, q)}`;
    return Number(rows[0]?.["n"] ?? 0);
  },

  async getSettings() {
    const sql = getSql();
    const rows: Row[] = await sql`SELECT value FROM audit_settings WHERE id = 1`;
    const value = rows[0]?.["value"];
    return (value ?? DEFAULT_SETTINGS) as AuditSettings;
  },

  async putSettings(s: AuditSettings) {
    const sql = getSql();
    await sql`
      INSERT INTO audit_settings (id, value, updated_at)
      VALUES (1, ${JSON.stringify(s)}::jsonb, now())
      ON CONFLICT (id) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
  },

  async purge(area: string, olderThan: Date | string) {
    const sql = getSql();
    const cutoff = olderThan instanceof Date ? olderThan.toISOString() : olderThan;
    return sql.begin(async (tx) => {
      // The only transaction the append-only trigger lets delete rows. SET LOCAL ends with it.
      await tx`SELECT set_config('rimelight.audit_purge', 'on', true)`;
      const rows: Row[] = await tx`
        WITH gone AS (
          DELETE FROM audit_events
           WHERE (${area}::text = '*' OR area = ${area}::text) AND at < ${cutoff}::timestamptz
          RETURNING 1)
        SELECT count(*)::int AS n FROM gone`;
      return Number(rows[0]?.["n"] ?? 0);
    });
  },
} satisfies AuditStore;

/** The recorder every Space area writes through. Never throws. */
export const record = createRecorder(store);

/** Records one event without a request (background work, drive host hooks). Never throws. */
export function recordAudit(e: AuditEventInput): Promise<void> {
  return record(e);
}

/** The signed-in person a request is for, read from the context the session check sets (null before it runs). */
export function actorOf(c: Context): string | null {
  const who = (c as unknown as { get(key: string): Caller | undefined }).get("caller");
  return who?.id ?? null;
}

/** The middleware that records each mutation under `area`. Mount it on the paths of one area only. */
export function auditFor(area: string) {
  return auditMiddleware({ record: (e: AuditEventInput) => record(e), area, actor: actorOf });
}

/** Admin gate for the audit API: the session check, then the admin role. */
async function adminOnly(c: Context): Promise<{ actorId: string; name: string } | Response> {
  const who = await caller(c);
  if (isResponse(who)) return who;
  const rows: Row[] = await getSql()`
    SELECT 1 FROM user_roles r WHERE r.user_id = ${who.id}::text::uuid AND r.role = 'admin' LIMIT 1`;
  if (rows.length === 0) {
    return Response.json(
      { error: "forbidden", message: "Only admins can do this." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  return { actorId: who.id, name: who.display_name };
}

/** The uploader recorded on a scheduled export's file. A schedule has no signed-in user, so the file names the job. */
const EXPORT_UPLOADER = "system:audit-export";

/**
 * Saves a scheduled audit export into the schedule's drive and folder (null is the drive root), through the drive DO.
 * A file up to one part goes in one PUT; a larger one is uploaded in parts and completed. A name already taken gets the
 * drive's suggestion. Any failure aborts the upload and throws, so the job logs it and skips the schedule's run.
 */
async function driveSink(
  schedule: ExportSchedule,
  filename: string,
  contentType: string,
  bytes: Uint8Array,
): Promise<void> {
  const drive = parseDriveId(schedule.driveId);
  if (drive === null) throw new Error(`audit export schedule ${schedule.id} names no valid drive`);
  const env = workerEnv as unknown as DriveEnv;
  const stub: DurableObjectStub<DriveDO> = env.DRIVE_DO.get(
    env.DRIVE_DO.idFromName(schedule.driveId),
  );
  const ready = await stub.init(schedule.driveId, DRIVE_LIMITS.trashRetentionDays);
  if (!ready.ok) throw new Error(`audit export drive ${schedule.driveId} is not ready`);
  const limits = {
    quotaBytes: DRIVE_LIMITS.quotaBytes(drive.kind),
    maxFileBytes: DRIVE_LIMITS.maxFileBytes,
    partBytes: DRIVE_LIMITS.partBytes,
  };
  const size = bytes.byteLength;
  const folderId = schedule.folderId;
  let reserved = await stub.beginUpload(
    { folderId, name: filename, size, mime: contentType },
    EXPORT_UPLOADER,
    limits,
  );
  if (!reserved.ok && reserved.error === "name_taken") {
    reserved = await stub.beginUpload(
      { folderId, name: reserved.suggestion, size, mime: contentType },
      EXPORT_UPLOADER,
      limits,
    );
  }
  if (!reserved.ok)
    throw new Error(`audit export could not be reserved (${filename}): ${reserved.error}`);
  const fileId = reserved.file.id;
  const copy = (from: number, to: number) => bytes.slice(from, to).buffer as ArrayBuffer;
  try {
    if (reserved.uploadId === null) {
      const put = await stub.putSingle(fileId, copy(0, size), size);
      if (!put.ok) throw new Error(`audit export could not be stored (${filename})`);
      return;
    }
    const partBytes = reserved.partBytes;
    for (let n = 1, from = 0; from < size; n++, from += partBytes) {
      const to = Math.min(from + partBytes, size);
      const part = await stub.uploadPart(fileId, n, copy(from, to), to - from);
      if (!part.ok) throw new Error(`audit export part ${n} could not be stored (${filename})`);
    }
    const done = await stub.completeUpload(fileId);
    if (!done.ok) throw new Error(`audit export could not be completed (${filename})`);
  } catch (err) {
    await stub.abortUpload(fileId).catch(() => undefined);
    throw err;
  }
}

/** The archive bucket: the private one (MAIL_BLOB), not the public bucket. */
const archiveBucket = () => (workerEnv as unknown as { MAIL_BLOB: R2Bucket }).MAIL_BLOB;

/**
 * Audit API under /v1 (GET /audit, /audit/export, /audit/verify, /audit/stats, /audit/alerts, GET and PUT
 * /audit/settings, POST /audit/purge). Admins only. Archives go to the private bucket, and scheduled exports to the drive.
 */
export default auditApi({
  store,
  record,
  gate: adminOnly,
  archive: archiveBucket(),
  driveSink,
});

/** The daily job (retention, scheduled exports, alerts): called from the Worker's scheduled handler. */
export function runAuditSchedule(): ReturnType<typeof runAuditJobs> {
  return runAuditJobs({ store, record, archive: archiveBucket(), driveSink });
}
