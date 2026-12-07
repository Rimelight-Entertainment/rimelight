import { describe, expect, it, vi } from "vite-plus/test";
import type { Caller } from "../src/space/session";
import {
  DIRECTORY_MAX,
  type InboxSummary,
  inboxDirectory,
  inboxWatchers,
  likePattern,
  mailRoutes,
  type MailStore,
  resolveInboxIds,
  searchDirectory,
  spaceMailHost,
} from "../src/space/mail";
import { mailTickets } from "../src/space/mail-tickets";

// The mail module reaches the mail package events and outbound modules, which load the Worker runtime. The routing and
// access logic tested here needs neither, so those modules are replaced with stubs.
vi.mock("@rimelight/mail/events", () => ({ notifyStored: async () => {} }));
vi.mock("../src/space/audit", () => ({ recordAudit: async () => {} }));
vi.mock("@rimelight/mail/outbound", () => ({
  sendingEnabled: () => false,
  sendMail: async () => {
    throw new Error("sending_unavailable");
  },
  recordSent: async () => {
    throw new Error("sending_unavailable");
  },
}));

/* ---------- an in-memory store with the same rules as the SQL in sqlStore ---------- */

type Inbox = {
  id: string;
  address: string;
  name: string;
  kind: "user" | "shared";
  userId?: string;
  archived?: boolean;
};
type Person = { id: string; teamId: string | null; active: boolean; admin: boolean };

type World = {
  inboxes: Inbox[];
  aliases: { address: string; inboxId: string }[];
  people: Person[];
  /** The people the directory can find, with their names and email addresses. */
  directory: { name: string; email: string; active: boolean }[];
};

/** Postgres LIKE with the backslash escape (ILIKE when `insensitive`). The test uses it to check the escaped patterns. */
function likeMatch(pattern: string, value: string, insensitive = true): boolean {
  const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let re = "^";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i] as string;
    if (ch === "\\" && i + 1 < pattern.length) {
      i += 1;
      re += escapeRe(pattern[i] as string);
    } else if (ch === "%") re += ".*";
    else if (ch === "_") re += ".";
    else re += escapeRe(ch);
  }
  return new RegExp(`${re}$`, insensitive ? "is" : "s").test(value);
}

function memoryStore(world: World): MailStore {
  const active = (i: Inbox) => !i.archived;
  const person = (id: string) => world.people.find((p) => p.id === id && p.active);
  const memberOfTeamFor = (inbox: Inbox, userId: string) => {
    const p = person(userId);
    return Boolean(
      p && p.teamId && inbox.kind === "shared" && p.teamId === "team-1" && inbox.id === "shared-1",
    );
  };
  return {
    async activeInboxByAddress(address) {
      return world.inboxes.find((i) => i.address === address && active(i))?.id ?? null;
    },
    async aliasInbox(address) {
      const alias = world.aliases.find((a) => a.address === address);
      if (!alias) return null;
      const target = world.inboxes.find((i) => i.id === alias.inboxId);
      return target && active(target) ? target.id : null;
    },
    async sendAsRows(inboxId) {
      const inbox = world.inboxes.find((i) => i.id === inboxId);
      if (!inbox || !active(inbox)) return [];
      return [
        { address: inbox.address, name: inbox.name },
        ...world.aliases.filter((a) => a.inboxId === inboxId).map((a) => ({ address: a.address })),
      ];
    },
    async recipientUserIds(inboxId) {
      const inbox = world.inboxes.find((i) => i.id === inboxId);
      if (!inbox || !active(inbox)) return [];
      if (inbox.kind === "user") return person(inbox.userId ?? "") ? [inbox.userId as string] : [];
      return world.people.filter((p) => p.active && p.teamId === "team-1").map((p) => p.id);
    },
    async canAccess(userId, inboxId) {
      const inbox = world.inboxes.find((i) => i.id === inboxId);
      if (!inbox || !active(inbox)) return false;
      if (inbox.kind === "user") return inbox.userId === userId;
      return memberOfTeamFor(inbox, userId);
    },
    async listInboxes(userId): Promise<InboxSummary[]> {
      return world.inboxes
        .filter(
          (i) =>
            active(i) && (i.kind === "user" ? i.userId === userId : memberOfTeamFor(i, userId)),
        )
        .map((i) => ({ id: i.id, address: { name: i.name, address: i.address }, kind: i.kind }));
    },
    async activeInboxIds() {
      return world.inboxes.filter(active).map((i) => i.id);
    },
    async searchDirectory(pattern, limit) {
      return world.directory
        .filter((d) => d.active && (likeMatch(pattern, d.name) || likeMatch(pattern, d.email)))
        .sort((a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email))
        .slice(0, limit)
        .map((d) => ({ name: d.name, address: d.email }));
    },
    async activeUser(userId) {
      const p = person(userId);
      return p
        ? { id: p.id, email: `${p.id}@rimelight.com`, display_name: p.id, auth0_sub: null }
        : null;
    },
  };
}

const ANN = "11111111-1111-4111-8111-111111111111";
const BEN = "22222222-2222-4222-8222-222222222222";
const CAT = "33333333-3333-4333-8333-333333333333";
const ADMIN = "44444444-4444-4444-8444-444444444444";

const world = (): World => ({
  inboxes: [
    {
      id: "00000000-0000-4000-8000-000000000001",
      address: "ann@rimelight.com",
      name: "Ann",
      kind: "user",
      userId: ANN,
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      address: "ben@rimelight.com",
      name: "Ben",
      kind: "user",
      userId: BEN,
    },
    { id: "shared-1", address: "team@rimelight.com", name: "Team", kind: "shared" },
  ],
  aliases: [],
  directory: [
    { name: "Ann Lee", email: "ann@rimelight.com", active: true },
    { name: "Ben Ortiz", email: "ben@rimelight.com", active: true },
    { name: "Dana Ex", email: "dana@rimelight.com", active: false },
    { name: "100% Cat", email: "cat_100@rimelight.com", active: true },
  ],
  people: [
    { id: ANN, teamId: "team-1", active: true, admin: false },
    { id: BEN, teamId: "team-1", active: true, admin: false },
    { id: CAT, teamId: "team-2", active: true, admin: false },
    { id: ADMIN, teamId: null, active: true, admin: true },
  ],
});

/** Archives one inbox of the world. */
function archive(w: World, id: string): void {
  const inbox = w.inboxes.find((i) => i.id === id);
  if (inbox) inbox.archived = true;
}

const SHARED = "shared-1";
const BEN_INBOX = "00000000-0000-4000-8000-000000000002";
const ANN_INBOX = "00000000-0000-4000-8000-000000000001";

/* ---------- resolution order ---------- */

describe("resolveInboxIds", () => {
  it("delivers to the active inbox with the address, ignoring case", async () => {
    const store = memoryStore(world());
    expect(await resolveInboxIds(store, "ANN@Rimelight.com")).toEqual([ANN_INBOX]);
  });

  it("delivers an alias to its active target", async () => {
    const w = world();
    w.aliases.push({ address: "hello@rimelight.com", inboxId: ANN_INBOX });
    expect(await resolveInboxIds(memoryStore(w), "hello@rimelight.com")).toEqual([ANN_INBOX]);
  });

  it("rejects an alias whose target inbox is archived", async () => {
    const w = world();
    archive(w, ANN_INBOX);
    w.aliases.push({ address: "hello@rimelight.com", inboxId: ANN_INBOX });
    expect(await resolveInboxIds(memoryStore(w), "hello@rimelight.com")).toEqual([]);
  });

  it("rejects an unknown address", async () => {
    expect(await resolveInboxIds(memoryStore(world()), "nobody@rimelight.com")).toEqual([]);
  });

  it("does not deliver to an archived inbox, and falls back to an alias with the same address (offboarding)", async () => {
    const w = world();
    archive(w, ANN_INBOX);
    w.aliases.push({ address: "ann@rimelight.com", inboxId: BEN_INBOX });
    expect(await resolveInboxIds(memoryStore(w), "ann@rimelight.com")).toEqual([BEN_INBOX]);
  });

  it("prefers an active inbox over an alias with the same address", async () => {
    const w = world();
    w.aliases.push({ address: "ann@rimelight.com", inboxId: BEN_INBOX });
    expect(await resolveInboxIds(memoryStore(w), "ann@rimelight.com")).toEqual([ANN_INBOX]);
  });
});

/* ---------- send-as, notifications and the scheduled list ---------- */

describe("spaceMailHost", () => {
  it("sendAsAddresses is the inbox's own address plus its aliases, and nothing when archived", async () => {
    const w = world();
    w.aliases.push({ address: "hello@rimelight.com", inboxId: ANN_INBOX });
    const host = spaceMailHost({ env: {} as never, makeStore: () => memoryStore(w) });
    expect((await host.sendAsAddresses(ANN_INBOX)).map((a) => a.address)).toEqual([
      "ann@rimelight.com",
      "hello@rimelight.com",
    ]);
    archive(w, ANN_INBOX);
    expect(await host.sendAsAddresses(ANN_INBOX)).toEqual([]);
  });

  it("recipients of a shared inbox are the active members of its teams", async () => {
    const ids = await inboxWatchers(() => memoryStore(world()))(SHARED);
    expect(ids.sort()).toEqual([ANN, BEN].sort());
  });

  it("scheduled send checks only active inboxes", async () => {
    const w = world();
    archive(w, BEN_INBOX);
    const ids = await memoryStore(w).activeInboxIds();
    expect(ids).not.toContain(BEN_INBOX);
  });
});

/* ---------- the mounted API: session on every request, and access ---------- */

/** The Space session stand-in: a bearer token is the user id. A missing or unknown token is a 401, as the real check. */
async function authenticate(c: {
  req: { header(name: string): string | undefined };
}): Promise<Caller | Response> {
  const header = c.req.header("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const known = [ANN, BEN, CAT, ADMIN].includes(token);
  if (!known) return Response.json({ error: "unauthorized" }, { status: 401 });
  return { id: token, email: `${token}@rimelight.com`, display_name: token, auth0_sub: null };
}

/**
 * A fake SQL handle that runs the same five statements live-ticket.ts sends to the Durable Object. The clock is
 * injected, so expiry can be tested.
 */
function fakeTicketSql() {
  let rows: { ticket: string; data: string; expires_at: number }[] = [];
  return {
    rows: () => rows,
    exec(query: string, ...b: unknown[]) {
      let out: Record<string, unknown>[] = [];
      if (query.startsWith("CREATE TABLE")) {
        // nothing to create
      } else if (query.startsWith("DELETE FROM tickets WHERE expires_at <")) {
        rows = rows.filter((r) => !(r.expires_at < (b[0] as number)));
      } else if (query.startsWith("INSERT INTO tickets")) {
        rows.push({ ticket: b[0] as string, data: b[1] as string, expires_at: b[2] as number });
      } else if (query.startsWith("SELECT data, expires_at FROM tickets")) {
        out = rows
          .filter((r) => r.ticket === b[0])
          .map((r) => ({ data: r.data, expires_at: r.expires_at }));
      } else if (query.startsWith("DELETE FROM tickets WHERE ticket =")) {
        rows = rows.filter((r) => r.ticket !== b[0]);
      } else {
        throw new Error(`unexpected statement: ${query}`);
      }
      return { toArray: () => out };
    },
  };
}

/** The mail ticket service over a fake handle, with the clock in `clock.now`. */
function ticketRig(clock: { now: number }) {
  const sql = fakeTicketSql();
  const svc = mailTickets(sql, () => clock.now);
  const tickets = {
    issue: async (userId: string) => svc.issue(userId),
    redeem: async (ticket: string) => svc.redeem(ticket),
  };
  return { sql, tickets };
}

/** The web app origin the ticket connections are allowed from (the WEB_APP_ORIGINS allowlist in these tests). */
const ALLOWED_ORIGIN = "https://space.rimelight.com";

function app(w: World, tickets = ticketRig({ now: 0 }).tickets) {
  const host = spaceMailHost({ env: {} as never, makeStore: () => memoryStore(w) });
  return mailRoutes({
    authenticate,
    store: () => memoryStore(w),
    host,
    tickets,
    allowedOrigins: [ALLOWED_ORIGIN],
  });
}

/** Bindings the routes use: the INBOX stub (signature route) and the MAIL_EVENTS stub (events socket, answers 200). */
const env = {
  INBOX: { idFromName: (name: string) => name, get: () => ({ getSignature: async () => null }) },
  MAIL_EVENTS: {
    idFromName: (name: string) => name,
    get: () => ({ fetch: async () => new Response("events", { status: 200 }) }),
  },
} as never;

const auth = (userId: string) => ({ headers: { Authorization: `Bearer ${userId}` } });

/**
 * A WebSocket upgrade request for the events route. happy-dom's Request drops the Upgrade header, so the request is built
 * by hand; Hono reads only url, method and headers from it.
 */
const socketRequest = (path: string, origin: string | null = ALLOWED_ORIGIN) =>
  ({
    url: `http://localhost${path}`,
    method: "GET",
    headers: new Headers({ Upgrade: "websocket", ...(origin === null ? {} : { Origin: origin }) }),
  }) as unknown as Request;

describe("mail routes: session and access", () => {
  it("rejects an unauthenticated request with 401", async () => {
    const res = await app(world()).request(`/inboxes/${ANN_INBOX}/signature`, {}, env);
    expect(res.status).toBe(401);
  });

  it("rejects an unauthenticated WebSocket upgrade with 401", async () => {
    const res = await app(world()).request("/events", { headers: { Upgrade: "websocket" } }, env);
    expect(res.status).toBe(401);
  });

  it("lets the owner reach their own inbox", async () => {
    const res = await app(world()).request(`/inboxes/${ANN_INBOX}/signature`, auth(ANN), env);
    expect(res.status).toBe(200);
  });

  it("lets a team member reach a shared inbox of their team", async () => {
    const res = await app(world()).request(`/inboxes/${SHARED}/signature`, auth(BEN), env);
    expect(res.status).toBe(200);
  });

  it("refuses a non-member of the team (403)", async () => {
    const res = await app(world()).request(`/inboxes/${SHARED}/signature`, auth(CAT), env);
    expect(res.status).toBe(403);
  });

  it("refuses an admin who is not a member (403): admin gives no access to other people's mail", async () => {
    const res = await app(world()).request(`/inboxes/${ANN_INBOX}/signature`, auth(ADMIN), env);
    expect(res.status).toBe(403);
  });

  it("refuses another person's user inbox (403)", async () => {
    const res = await app(world()).request(`/inboxes/${ANN_INBOX}/signature`, auth(BEN), env);
    expect(res.status).toBe(403);
  });

  it("lists the caller's own inbox and their teams' shared inboxes only", async () => {
    const res = await app(world()).request("/inboxes", auth(BEN), env);
    const body = (await res.json()) as { inboxes: { id: string }[] };
    expect(body.inboxes.map((i) => i.id).sort()).toEqual([BEN_INBOX, SHARED].sort());
  });
});

/* ---------- address autocomplete (directory) ---------- */

describe("directory search", () => {
  it("finds active people by name or email, ignoring case", async () => {
    const store = memoryStore(world());
    const byName = await searchDirectory(store, "ANN");
    expect(byName.map((a) => a.address)).toEqual(["ann@rimelight.com"]);
    const byEmail = await searchDirectory(store, "ben@");
    expect(byEmail.map((a) => a.address)).toEqual(["ben@rimelight.com"]);
  });

  it("does not return inactive people", async () => {
    const res = await searchDirectory(memoryStore(world()), "dana");
    expect(res).toEqual([]);
  });

  it("returns only a name and an email address per person", async () => {
    const [first] = await searchDirectory(memoryStore(world()), "ann");
    expect(Object.keys(first ?? {}).sort()).toEqual(["address", "name"]);
  });

  it("returns nothing for an empty query", async () => {
    expect(await searchDirectory(memoryStore(world()), "   ")).toEqual([]);
  });

  it("escapes % and _ so they match literally, not as wildcards", async () => {
    const store = memoryStore(world());
    // "%" alone would match everyone; escaped, it matches only a literal percent sign.
    expect(await searchDirectory(store, "%")).toEqual([
      { name: "100% Cat", address: "cat_100@rimelight.com" },
    ]);
    // "_" alone would match any one character; escaped, it matches only a literal underscore.
    expect((await searchDirectory(store, "_")).map((a) => a.address)).toEqual([
      "cat_100@rimelight.com",
    ]);
    expect(await searchDirectory(store, "a_")).toEqual([]);
  });

  it("the escaped pattern matches exactly the text it was given", () => {
    const text = "50%_off\\now";
    expect(likeMatch(likePattern("50%"), "50% off")).toBe(true);
    expect(likeMatch(likePattern("50%"), "5000 off")).toBe(false);
    expect(likeMatch(likePattern("a_b"), "a_b")).toBe(true);
    expect(likeMatch(likePattern("a_b"), "axb")).toBe(false);
    expect(likeMatch(likePattern(text), `x ${text} y`)).toBe(true);
    expect(likeMatch(likePattern(text), "50 off now")).toBe(false);
  });

  it("caps the number of results at DIRECTORY_MAX", async () => {
    const w = world();
    for (let i = 0; i < 30; i += 1) {
      w.directory.push({
        name: `Person ${String(i).padStart(2, "0")}`,
        email: `p${i}@rimelight.com`,
        active: true,
      });
    }
    const res = await searchDirectory(memoryStore(w), "person", 500);
    expect(res).toHaveLength(DIRECTORY_MAX);
  });

  it("clamps a limit below 1 to 1, and a missing limit to the default", async () => {
    const w = world();
    expect(await searchDirectory(memoryStore(w), "a", 0)).toHaveLength(1);
    expect((await searchDirectory(memoryStore(w), "a")).length).toBeLessThanOrEqual(10);
  });

  it("the directory option helper passes the query through the same rules", async () => {
    const search = inboxDirectory(() => memoryStore(world()));
    const res = await search("00000000-0000-4000-8000-000000000001", "lee", 5);
    expect(res.map((a) => a.address)).toEqual(["ann@rimelight.com"]);
  });
});

/* ---------- live tickets for the events socket ---------- */

const EVENTS = "/events";

describe("live tickets for the events socket", () => {
  it("issues a ticket to a signed-in user, in the shape the web client uses", async () => {
    const rig = ticketRig({ now: 1_000 });
    const res = await app(world(), rig.tickets).request(
      "/events/ticket",
      { method: "POST", ...auth(ANN) },
      env,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ticket: string; expires_in_s: number; path: string };
    expect(body.ticket).toMatch(/^[0-9a-f]{64}$/);
    expect(body.expires_in_s).toBe(60);
    expect(body.path).toBe(`/events?ticket=${body.ticket}`);
  });

  it("refuses to issue a ticket without a session (401)", async () => {
    const res = await app(world()).request("/events/ticket", { method: "POST" }, env);
    expect(res.status).toBe(401);
  });

  it("opens the socket with a valid ticket, and the ticket works once", async () => {
    const clock = { now: 1_000 };
    const rig = ticketRig(clock);
    const a = app(world(), rig.tickets);
    const issued = (await (
      await a.request("/events/ticket", { method: "POST", ...auth(ANN) }, env)
    ).json()) as {
      ticket: string;
    };
    const first = await a.fetch(socketRequest(`${EVENTS}?ticket=${issued.ticket}`), env);
    expect(first.status).toBe(200);
    const reused = await a.fetch(socketRequest(`${EVENTS}?ticket=${issued.ticket}`), env);
    expect(reused.status).toBe(401);
  });

  it("refuses an expired ticket (401)", async () => {
    const clock = { now: 1_000 };
    const rig = ticketRig(clock);
    const a = app(world(), rig.tickets);
    const issued = (await (
      await a.request("/events/ticket", { method: "POST", ...auth(ANN) }, env)
    ).json()) as {
      ticket: string;
    };
    clock.now += 60_001;
    const res = await a.fetch(socketRequest(`${EVENTS}?ticket=${issued.ticket}`), env);
    expect(res.status).toBe(401);
  });

  it("refuses a ticket that is not a mail ticket, such as a canvas ticket (401)", async () => {
    const clock = { now: 1_000 };
    const rig = ticketRig(clock);
    rig.sql.exec(
      "INSERT INTO tickets (ticket, data, expires_at) VALUES (?, ?, ?)",
      "canvasticket",
      JSON.stringify({ canvas_id: "c-1", user_id: ANN, name: "Ann", access: "edit" }),
      clock.now + 60_000,
    );
    const res = await app(world(), rig.tickets).fetch(
      socketRequest(`${EVENTS}?ticket=canvasticket`),
      env,
    );
    expect(res.status).toBe(401);
  });

  it("refuses a ticket once its user has been deactivated (401)", async () => {
    const clock = { now: 1_000 };
    const rig = ticketRig(clock);
    const w = world();
    const a = app(w, rig.tickets);
    const issued = (await (
      await a.request("/events/ticket", { method: "POST", ...auth(BEN) }, env)
    ).json()) as {
      ticket: string;
    };
    const ben = w.people.find((p) => p.id === BEN);
    if (ben) ben.active = false;
    const res = await a.fetch(socketRequest(`${EVENTS}?ticket=${issued.ticket}`), env);
    expect(res.status).toBe(401);
  });

  it("a ticket does not open any other mail route (401)", async () => {
    const clock = { now: 1_000 };
    const rig = ticketRig(clock);
    const a = app(world(), rig.tickets);
    const issued = (await (
      await a.request("/events/ticket", { method: "POST", ...auth(ANN) }, env)
    ).json()) as {
      ticket: string;
    };
    const res = await a.request(`/inboxes?ticket=${issued.ticket}`, {}, env);
    expect(res.status).toBe(401);
  });
});

describe("migration: backfill is safe with case-only duplicates and when repeated", () => {
  it("keeps one inbox per lower-cased address and adds nothing on a repeat run", async () => {
    const { readFileSync } = await import("node:fs");
    const { dirname, resolve } = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const here = dirname(fileURLToPath(import.meta.url));
    const sql = readFileSync(
      resolve(here, "../drizzle/20261128120000_space_mail/migration.sql"),
      "utf8",
    );
    const backfill = sql.slice(sql.lastIndexOf("INSERT INTO mail_inboxes"));
    expect(backfill).toContain("DISTINCT ON (lower(e.email))");
    expect(backfill).toContain("ON CONFLICT DO NOTHING");
  });
});

describe("ticket connections: Origin", () => {
  it("refuses a ticket connection from an origin that is not allowed (403), and does not use the ticket", async () => {
    const clock = { now: 1_000 };
    const rig = ticketRig(clock);
    const a = app(world(), rig.tickets);
    const issued = (await (
      await a.request("/events/ticket", { method: "POST", ...auth(ANN) }, env)
    ).json()) as {
      ticket: string;
    };
    const refused = await a.fetch(
      socketRequest(`${EVENTS}?ticket=${issued.ticket}`, "https://evil.example"),
      env,
    );
    expect(refused.status).toBe(403);
    // The same ticket still works from the allowed origin: a refused origin did not use it up.
    const ok = await a.fetch(socketRequest(`${EVENTS}?ticket=${issued.ticket}`), env);
    expect(ok.status).toBe(200);
  });

  it("refuses a ticket connection that sends no Origin (403): tickets are for browsers", async () => {
    const clock = { now: 1_000 };
    const rig = ticketRig(clock);
    const a = app(world(), rig.tickets);
    const issued = (await (
      await a.request("/events/ticket", { method: "POST", ...auth(ANN) }, env)
    ).json()) as {
      ticket: string;
    };
    const res = await a.fetch(socketRequest(`${EVENTS}?ticket=${issued.ticket}`, null), env);
    expect(res.status).toBe(403);
  });

  it("native clients connect with Bearer and send no Origin", async () => {
    const withBearer = await app(world()).fetch(
      {
        url: `http://localhost${EVENTS}`,
        method: "GET",
        headers: new Headers({ Upgrade: "websocket", Authorization: `Bearer ${ANN}` }),
      } as unknown as Request,
      env,
    );
    expect(withBearer.status).toBe(200);
  });
});
