/**
 * Query parsing for the Space audit log (audit.ts runs the SQL). Pure: no database or Worker imports, so the
 * unit tests load it directly.
 */

export const DEFAULT_AUDIT_LIMIT = 50;
export const MAX_AUDIT_LIMIT = 200;

const UUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T/;

export type AuditQuery = {
  area?: string;
  actor?: string;
  action?: string;
  scope?: string;
  /** Keyset cursor: only events strictly older than this instant (ISO 8601, UTC). */
  before?: string;
  limit: number;
};

export type AuditQueryResult = { ok: true; query: AuditQuery } | { ok: false; message: string };

/** A non-empty trimmed string, or undefined when absent or blank. */
function text(raw: string | undefined): string | undefined {
  const t = raw?.trim();
  return t ? t : undefined;
}

/**
 * Parses the `GET /v1/admin/audit` query string. Filters are optional; `limit` defaults to 50 and must be an
 * integer from 1 to 200; `actor` must be a UUID; `before` must be an ISO 8601 date-time.
 */
export function parseAuditQuery(params: {
  area?: string | undefined;
  actor?: string | undefined;
  action?: string | undefined;
  scope?: string | undefined;
  before?: string | undefined;
  limit?: string | undefined;
}): AuditQueryResult {
  const query: AuditQuery = { limit: DEFAULT_AUDIT_LIMIT };

  const area = text(params.area);
  const action = text(params.action);
  const scope = text(params.scope);
  if (area !== undefined) query.area = area;
  if (action !== undefined) query.action = action;
  if (scope !== undefined) query.scope = scope;

  const actor = text(params.actor);
  if (actor !== undefined) {
    if (!UUID.test(actor)) return { ok: false, message: "actor must be a user id (UUID)." };
    query.actor = actor.toLowerCase();
  }

  const before = text(params.before);
  if (before !== undefined) {
    const time = Date.parse(before);
    if (!ISO_DATE_TIME.test(before) || Number.isNaN(time)) {
      return { ok: false, message: "before must be an ISO 8601 date-time." };
    }
    query.before = new Date(time).toISOString();
  }

  const limit = text(params.limit);
  if (limit !== undefined) {
    const n = Number(limit);
    if (!/^\d+$/.test(limit) || !Number.isInteger(n) || n < 1 || n > MAX_AUDIT_LIMIT) {
      return { ok: false, message: `limit must be an integer from 1 to ${MAX_AUDIT_LIMIT}.` };
    }
    query.limit = n;
  }

  return { ok: true, query };
}

/**
 * The `next` cursor for a page: the `at` of its last (oldest) event when the page is full, so a further page may
 * exist; null when the page is short and this is the end of the log.
 */
export function nextCursor(events: ReadonlyArray<{ at: string }>, limit: number): string | null {
  if (events.length < limit || events.length === 0) return null;
  return events[events.length - 1]!.at;
}
