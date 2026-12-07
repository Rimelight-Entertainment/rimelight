/**
 * Rimelight Space mail: the Space MailHost (recipients, send-as, notifications), the mail routes that api.ts mounts at
 * /v1/mail, and the scheduled-send helper. Every route, the WebSocket included, passes the Space session check first.
 * Access to an inbox is decided in SQL on every request; the client's ids are never trusted, and an admin gets no extra
 * access to other people's mail.
 *
 * Audit events go through recordAudit (./audit.ts), which loads the Postgres client, so tests stub that module. The
 * Postgres client, the Space session and the Worker env are otherwise passed in by api.ts and fetch.ts.
 */
import { Hono, type Context } from "hono";
import { createMailApi, type MailContext } from "@rimelight/mail/api";
import { notifyStored } from "@rimelight/mail/events";
import type { Address, InboxId, MailEnv, MailHost, StoredMessage } from "@rimelight/mail/types";
import type { getSql } from "#db/index.ts";
import { recordAudit } from "./audit.ts";
import type { Caller } from "./session.ts";
import { TICKET_TTL_MS } from "./canvas-room-logic.ts";
import { isAllowedOrigin } from "./web-cors.ts";

/** The Worker bindings the mail module needs (see cloudflare.config.ts). */
export interface MailBindings {
  MAIL_BLOB: R2Bucket;
  INBOX: DurableObjectNamespace;
  MAIL_EVENTS: DurableObjectNamespace;
  EMAIL: SendEmail;
  SENDING_ENABLED: string;
}

export function mailEnv(env: MailBindings): MailEnv {
  return {
    MAIL_BLOB: env.MAIL_BLOB,
    INBOX: env.INBOX,
    MAIL_EVENTS: env.MAIL_EVENTS,
    EMAIL: env.EMAIL,
    SENDING_ENABLED: env.SENDING_ENABLED,
  };
}

/** One inbox as the list route returns it. */
export interface InboxSummary {
  id: InboxId;
  address: Address;
  kind: string;
}

/** The queries the mail module needs. Addresses arrive lower-cased; ids are uuid strings. */
export interface MailStore {
  /** The active (not archived) inbox with this address. */
  activeInboxByAddress(address: string): Promise<InboxId | null>;
  /** The active inbox an alias with this address delivers into. An alias whose target is archived gives null. */
  aliasInbox(address: string): Promise<InboxId | null>;
  /** The inbox's own address and the aliases pointing to it. Empty for an archived or missing inbox. */
  sendAsRows(inboxId: InboxId): Promise<Address[]>;
  /** Active users to tell about new mail: the owner of a user inbox, or every active member of a shared inbox's teams. */
  recipientUserIds(inboxId: InboxId): Promise<string[]>;
  /** The access rule, in SQL: the owner of a user inbox, or a member of a team the shared inbox is shared with. */
  canAccess(userId: string, inboxId: InboxId): Promise<boolean>;
  /** The user's own active inbox plus the active shared inboxes of their teams. */
  listInboxes(userId: string): Promise<InboxSummary[]>;
  /** Every active inbox id, for the scheduled send. */
  activeInboxIds(): Promise<InboxId[]>;
  /** The user as a Caller, only while the user is active (checked again when a live ticket is used). */
  activeUser(userId: string): Promise<Caller | null>;
  /** Active people whose name or email contains the query, by name. `pattern` is a LIKE pattern (see likePattern). */
  searchDirectory(pattern: string, limit: number): Promise<Address[]>;
}

/** Single-use live tickets for the events socket (mail-tickets.ts). */
export interface MailTickets {
  issue(userId: string): Promise<string>;
  /** The user the ticket belongs to, or null. */
  redeem(ticket: string): Promise<string | null>;
}

/** The Postgres client the SQL store uses (type only: nothing is imported at runtime). */
type Sql = ReturnType<typeof getSql>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The MailStore over a postgres.js client. */
export function sqlStore(sql: Sql): MailStore {
  return {
    async activeInboxByAddress(address) {
      const rows = await sql<{ id: string }[]>`
        SELECT id::text AS id FROM mail_inboxes
         WHERE address = ${address} AND archived_at IS NULL
         LIMIT 1`;
      return rows[0]?.id ?? null;
    },

    async aliasInbox(address) {
      const rows = await sql<{ id: string }[]>`
        SELECT a.inbox_id::text AS id
          FROM mail_aliases a
          JOIN mail_inboxes i ON i.id = a.inbox_id
         WHERE a.address = ${address} AND i.archived_at IS NULL
         LIMIT 1`;
      return rows[0]?.id ?? null;
    },

    async sendAsRows(inboxId) {
      if (!UUID.test(inboxId)) return [];
      const rows = await sql<{ address: string; name: string | null }[]>`
        SELECT address, display_name AS name
          FROM mail_inboxes
         WHERE id = ${inboxId}::text::uuid AND archived_at IS NULL
        UNION ALL
        SELECT a.address, NULL AS name
          FROM mail_aliases a
          JOIN mail_inboxes i ON i.id = a.inbox_id
         WHERE a.inbox_id = ${inboxId}::text::uuid AND i.archived_at IS NULL`;
      return rows.map((r) =>
        r.name === null ? { address: r.address } : { address: r.address, name: r.name },
      );
    },

    async recipientUserIds(inboxId) {
      if (!UUID.test(inboxId)) return [];
      const rows = await sql<{ id: string }[]>`
        SELECT DISTINCT e.id::text AS id
          FROM mail_inboxes i
          LEFT JOIN mail_inbox_teams it ON it.inbox_id = i.id
          JOIN employees e
            ON (i.kind = 'user' AND e.id = i.user_id)
            OR (i.kind = 'shared' AND e.team_id = it.team_id)
         WHERE i.id = ${inboxId}::text::uuid
           AND i.archived_at IS NULL
           AND e.is_active AND e.deleted_at IS NULL`;
      return rows.map((r) => r.id);
    },

    async canAccess(userId, inboxId) {
      if (!UUID.test(inboxId) || !UUID.test(userId)) return false;
      const rows = await sql<{ ok: boolean }[]>`
        SELECT EXISTS (
          SELECT 1
            FROM mail_inboxes i
           WHERE i.id = ${inboxId}::text::uuid
             AND i.archived_at IS NULL
             AND (
               (i.kind = 'user' AND i.user_id = ${userId}::text::uuid)
               OR (i.kind = 'shared' AND EXISTS (
                     SELECT 1
                       FROM mail_inbox_teams it
                       JOIN employees e ON e.team_id = it.team_id
                      WHERE it.inbox_id = i.id
                        AND e.id = ${userId}::text::uuid
                        AND e.is_active AND e.deleted_at IS NULL))
             )
        ) AS ok`;
      return rows[0]?.ok === true;
    },

    async listInboxes(userId) {
      if (!UUID.test(userId)) return [];
      const rows = await sql<{ id: string; address: string; display_name: string; kind: string }[]>`
        SELECT i.id::text AS id, i.address, i.display_name, i.kind
          FROM mail_inboxes i
         WHERE i.archived_at IS NULL
           AND (
             (i.kind = 'user' AND i.user_id = ${userId}::text::uuid)
             OR (i.kind = 'shared' AND EXISTS (
                   SELECT 1
                     FROM mail_inbox_teams it
                     JOIN employees e ON e.team_id = it.team_id
                    WHERE it.inbox_id = i.id
                      AND e.id = ${userId}::text::uuid
                      AND e.is_active AND e.deleted_at IS NULL))
           )
         ORDER BY i.kind, i.address`;
      return rows.map((r) => ({
        id: r.id,
        address: { name: r.display_name, address: r.address },
        kind: r.kind,
      }));
    },

    async activeInboxIds() {
      const rows = await sql<
        { id: string }[]
      >`SELECT id::text AS id FROM mail_inboxes WHERE archived_at IS NULL`;
      return rows.map((r) => r.id);
    },

    async searchDirectory(pattern, limit) {
      const rows = await sql<{ name: string; email: string }[]>`
        SELECT COALESCE(NULLIF(btrim(name), ''), email) AS name, email
          FROM employees
         WHERE is_active AND deleted_at IS NULL
           AND (name ILIKE ${pattern} OR email ILIKE ${pattern})
         ORDER BY name, email
         LIMIT ${limit}`;
      return rows.map((r) => ({ name: r.name, address: r.email }));
    },

    async activeUser(userId) {
      if (!UUID.test(userId)) return null;
      const rows = await sql<
        { id: string; email: string; display_name: string; auth0_sub: string | null }[]
      >`
        SELECT id::text AS id, email, name AS display_name, auth0_id AS auth0_sub
          FROM employees
         WHERE id = ${userId}::text::uuid AND is_active AND deleted_at IS NULL`;
      const row = rows[0];
      return row
        ? { id: row.id, email: row.email, display_name: row.display_name, auth0_sub: row.auth0_sub }
        : null;
    },
  };
}

/**
 * Who an address delivers to: the active inbox with that address first; otherwise an alias whose target is active;
 * otherwise nothing, which rejects the mail. Addresses are lower-cased first.
 */
export async function resolveInboxIds(store: MailStore, address: string): Promise<InboxId[]> {
  const lower = address.trim().toLowerCase();
  if (lower === "") return [];
  const active = await store.activeInboxByAddress(lower);
  if (active) return [active];
  const viaAlias = await store.aliasInbox(lower);
  return viaAlias ? [viaAlias] : [];
}

/**
 * The Space MailHost. makeStore gives each call its own store (a request-scoped client); env is the Worker env, for
 * the MAIL_EVENTS notifications that onStored sends.
 */
export function spaceMailHost(opts: { env: MailBindings; makeStore: () => MailStore }): MailHost {
  return {
    resolveRecipient: (address) => resolveInboxIds(opts.makeStore(), address),
    sendAsAddresses: (inboxId) => opts.makeStore().sendAsRows(inboxId),
    async onStored(inboxId, message: StoredMessage) {
      const users = await opts.makeStore().recipientUserIds(inboxId);
      await notifyStored(mailEnv(opts.env), users, inboxId, message);
    },
    async audit(e) {
      await recordAudit({
        actorId: e.actorId,
        area: "mail",
        action: e.action,
        targetKind: e.targetKind,
        targetId: e.targetId,
        ...(e.inboxId === "" ? {} : { scope: e.inboxId }),
        detail: e.detail ?? {},
        ip: e.ip ?? null,
        userAgent: e.userAgent ?? null,
        requestId: e.requestId ?? null,
      });
    },
  };
}

/** The users who get live "changed" events for an inbox: the same recipients as onStored (createMailApi's `watchers`). */
export function inboxWatchers(makeStore: () => MailStore): (inboxId: InboxId) => Promise<string[]> {
  return (inboxId) => makeStore().recipientUserIds(inboxId);
}

/** The inboxes the scheduled send checks: every active inbox. Archived inboxes send nothing. */
export function activeInboxIds(makeStore: () => MailStore): Promise<InboxId[]> {
  return makeStore().activeInboxIds();
}

/** Most results one directory search returns. */
export const DIRECTORY_MAX = 20;
const DIRECTORY_DEFAULT = 10;

/**
 * The LIKE pattern for a directory query: contains the text, with % _ and \ escaped so they match literally. Postgres
 * uses backslash as the LIKE escape character by default, so the pattern needs no ESCAPE clause.
 */
export function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

/**
 * Searches active, non-deleted people by name or email, for address autocomplete. The query is trimmed, the limit is
 * clamped to 1..DIRECTORY_MAX, and only names and email addresses come back. An empty query returns nothing.
 */
export function searchDirectory(
  store: MailStore,
  query: string,
  limit?: number,
): Promise<Address[]> {
  const text = query.trim();
  if (text === "") return Promise.resolve([]);
  const requested = Number.isFinite(limit) ? Math.trunc(limit as number) : DIRECTORY_DEFAULT;
  const clamped = Math.min(Math.max(requested, 1), DIRECTORY_MAX);
  return store.searchDirectory(likePattern(text), clamped);
}

/** The createMailApi `directory` option: directory search for every inbox, with the store per call. */
export function inboxDirectory(
  makeStore: () => MailStore,
): (inboxId: InboxId, query: string, limit: number) => Promise<Address[]> {
  return (_inboxId, query, limit) => searchDirectory(makeStore(), query, limit);
}

type Vars = { caller: Caller; store: MailStore };
type VarContext = Context<{ Variables: Vars }>;

/** The per-request values the outer middleware set. The mail API hands its Hono context to these callbacks. */
const vars = (c: MailContext): VarContext => c as unknown as VarContext;
const callerOf = (c: MailContext): Caller => vars(c).get("caller");
const storeOf = (c: MailContext): MailStore => vars(c).get("store");

export interface MailRouteDeps {
  /** The Space session check. A Response is sent back as-is (401 or 500). */
  authenticate(c: Context): Promise<Caller | Response>;
  /** A store for one request. */
  store(): MailStore;
  host: MailHost;
  tickets: MailTickets;
  /** The web app origins allowed to open a ticket connection (the WEB_APP_ORIGINS allowlist). */
  allowedOrigins: string[];
}

/** A GET to the events socket, the only route a live ticket can open. */
function isEventsSocket(c: Context): boolean {
  return (
    c.req.method === "GET" &&
    /\/events\/?$/.test(new URL(c.req.url).pathname) &&
    c.req.header("Upgrade")?.toLowerCase() === "websocket"
  );
}

/**
 * The mail API with the Space session on every request. api.ts mounts it at /mail, so it serves /v1/mail/*.
 * The events socket also accepts a single-use ticket (POST /events/ticket, Bearer) for web clients, which cannot send a
 * header on a WebSocket. A ticket opens that socket and nothing else; the user must still be active when it is used.
 */
export function mailRoutes(deps: MailRouteDeps): Hono<{ Variables: Vars }> {
  const app = new Hono<{ Variables: Vars }>();

  app.use("*", async (c, next) => {
    const store = deps.store();
    const ticket = isEventsSocket(c) ? c.req.query("ticket") : undefined;
    if (ticket !== undefined) {
      // A ticket is for browsers: the Origin must be an allowed web origin. Native clients use Bearer and send no Origin.
      // Checked before the ticket is redeemed, so a refused origin does not use it up.
      const origin = c.req.header("Origin");
      if (origin === undefined || !isAllowedOrigin(origin, deps.allowedOrigins)) {
        return c.json(
          { error: "forbidden_origin", message: "This origin may not open a live connection." },
          403,
        );
      }
      const userId = await deps.tickets.redeem(ticket);
      const who = userId === null ? null : await store.activeUser(userId);
      if (who === null)
        return c.json({ error: "unauthorized", message: "Sign in to continue." }, 401);
      c.set("caller", who);
      c.set("store", store);
      return next();
    }
    const who = await deps.authenticate(c);
    if (who instanceof Response) return who;
    c.set("caller", who);
    c.set("store", store);
    return next();
  });

  app.post("/events/ticket", async (c) => {
    const ticket = await deps.tickets.issue(c.get("caller").id);
    const path = new URL(c.req.url).pathname.replace(/\/events\/ticket\/?$/, "/events");
    return c.json(
      { ticket, expires_in_s: TICKET_TTL_MS / 1000, path: `${path}?ticket=${ticket}` },
      200,
      {
        "Cache-Control": "no-store",
      },
    );
  });

  app.route(
    "/",
    createMailApi({
      host: deps.host,
      listInboxes: (c) => storeOf(c).listInboxes(callerOf(c).id),
      canAccess: (c, inboxId) => storeOf(c).canAccess(callerOf(c).id, inboxId),
      userKey: (c) => callerOf(c).id,
      watchers: inboxWatchers(() => deps.store()),
      directory: inboxDirectory(() => deps.store()),
    }),
  );

  return app;
}
