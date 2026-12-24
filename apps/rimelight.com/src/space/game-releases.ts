/**
 * Releases of game content (Space's PROJECT.md, "Grand Tale content platform", section 6): candidates, approval, the test
 * slot, going live, restoring an older version, and full exports. The Space app or `gtc` compiles a release and uploads its
 * packs. This side freezes the contents, confirms that they are what was compiled, and moves the channels.
 */
import { Hono } from "hono";
import { env as workerEnv } from "cloudflare:workers";
import {
  bodyProblem,
  HASH,
  identityOf,
  isReleaseClass,
  isSlot,
  nextVersion,
  packKey,
  releaseName,
  type ReleaseClass,
  type Right,
  type Slot,
} from "./game-content-logic.ts";
import {
  type Call,
  handle,
  invalid,
  jsonBody,
  keepCopy,
  need,
  needFiles,
  PAGE,
  refuse,
  seenBy,
  type Sql,
  UUID,
} from "./game-content.ts";
import { gameServers } from "./game-servers.ts";
import { lock, needCopied, showRelease, writePublic } from "./game-public.ts";

const RECORDS_MAX = 5000;
/** The longest time a server can be given to finish, in minutes. */
const FINISH_MAX = 24 * 60;

const REASON_MAX = 500;

/** The time, in milliseconds, at which servers have to be finished. */
const deadline = (minutes: unknown): number =>
  Number.isInteger(minutes) && Number(minutes) >= 0 && Number(minutes) <= FINISH_MAX
    ? Date.now() + Number(minutes) * 60_000
    : invalid(`minutes: must be a whole number up to ${FINISH_MAX}`);

const gameReleases = new Hono();

type Live = { id: number; version: string; position: number; typesHash: string };

async function liveRelease(tx: Sql, title: string): Promise<Live | null> {
  const rows =
    await tx`SELECT g.id::text AS id, g.version, g.position, g.types_hash FROM gc_channels h
    JOIN gc_releases g ON g.id = h.release_id WHERE h.title = ${title} AND h.channel = 'live'`;
  const row = rows[0];
  if (!row) return null;
  return {
    id: Number(row["id"]),
    version: String(row["version"]),
    position: Number(row["position"]),
    typesHash: String(row["types_hash"]),
  };
}

/** Tells the running game servers that a channel may hold another release. A failure only delays them until they restart. */
async function tellServers(title: string): Promise<void> {
  try {
    await gameServers(workerEnv.GAME_SERVERS, title).moved();
  } catch (err) {
    console.error("game servers not told", title, err);
  }
}

/** Puts a release in a channel. */
async function place(tx: Sql, call: Call, channel: "live" | Slot, id: number): Promise<void> {
  await tx`INSERT INTO gc_channels (title, channel, release_id) VALUES (${call.title}, ${channel}, ${id}::int)
    ON CONFLICT (title, channel) DO UPDATE SET release_id = EXCLUDED.release_id`;
  await tx`INSERT INTO gc_channel_history (title, channel, release_id, changed_by)
    VALUES (${call.title}, ${channel}, ${id}::int, ${call.userId}::text::uuid)`;
}

/** Takes a release out of the test slots. */
const leaveSlots = (tx: Sql, title: string, id: number) =>
  tx`DELETE FROM gc_channels WHERE title = ${title} AND channel IN ('hotfix', 'next') AND release_id = ${id}::int`;

/** Keeps the uploaded types as they are now, if they are the ones that were compiled. Returns their hash. */
async function freezeTypes(tx: Sql, title: string, compiled: unknown): Promise<string> {
  const sums =
    await tx`SELECT encode(sha256(convert_to(string_agg(id::text || ' ' || hash || E'\n', '' ORDER BY id),
      'UTF8')), 'hex') AS hash, '[' || string_agg(body, ',' ORDER BY id) || ']' AS body
    FROM gc_types WHERE title = ${title}`;
  const hash = sums[0]!["hash"] as string | null;
  if (hash === null || hash !== compiled) {
    return refuse(
      409,
      "stale",
      "The types changed since the release was compiled. Build it again.",
    );
  }
  await tx`INSERT INTO gc_type_sets (title, hash, body) VALUES (${title}, ${hash}, ${String(sums[0]!["body"])})
    ON CONFLICT DO NOTHING`;
  return hash;
}

/**
 * Carries the approval of an outdated candidate over to one with the same changes, made on top of a newer live version. The
 * releases in between must have left its records alone. Its place in a test slot carries over too, if they only fixed text.
 */
async function carryOver(tx: Sql, call: Call, live: Live | null, id: number): Promise<void> {
  if (!live) return;
  const rows =
    await tx`SELECT o.id::text AS id, o.approved_by::text AS approved_by, o.notes, h.channel,
      NOT EXISTS (SELECT 1 FROM gc_releases p WHERE p.title = o.title AND p.position > b.position
        AND p.class <> 'text') AS only_text
    FROM gc_releases o JOIN gc_releases n ON n.id = ${id}::int LEFT JOIN gc_releases b ON b.id = o.base_id
    LEFT JOIN gc_channels h ON h.release_id = o.id AND h.channel IN ('hotfix', 'next')
    WHERE o.title = ${call.title} AND o.status = 'approved' AND o.restores_id IS NULL AND o.id <> n.id
      AND b.position < ${live.position}::int AND o.class = n.class AND o.types_hash = n.types_hash
      AND NOT EXISTS (SELECT 1 FROM gc_releases p WHERE p.title = o.title AND p.position > b.position
        AND p.types_hash <> b.types_hash)
      AND NOT EXISTS (SELECT 1 FROM gc_release_items i JOIN gc_releases p ON p.id = i.release_id
        WHERE p.title = o.title AND p.position > b.position
          AND i.record_id IN (SELECT record_id FROM gc_release_items WHERE release_id = o.id))
      AND NOT EXISTS (SELECT 1 FROM
        (SELECT record_id, hash FROM gc_release_items WHERE release_id = o.id) x
        FULL JOIN (SELECT record_id, hash FROM gc_release_items WHERE release_id = n.id) y USING (record_id, hash)
        WHERE x IS NULL OR y IS NULL)
    ORDER BY o.id DESC LIMIT 1`;
  const old = rows[0];
  if (!old) return;
  await tx`UPDATE gc_releases SET status = 'approved', approved_by = ${String(old["approved_by"])}::text::uuid,
    approved_at = now(), notes = ${String(old["notes"])} WHERE id = ${id}::int`;
  await tx`UPDATE gc_releases SET status = 'dropped' WHERE id = ${Number(old["id"])}::int`;
  const slot = old["channel"];
  await leaveSlots(tx, call.title, Number(old["id"]));
  if (isSlot(slot) && old["only_text"] === true) await place(tx, call, slot, id);
}

type Compiled = {
  class: ReleaseClass;
  reasons: string;
  hashes: Record<(typeof HASHES)[number], string>;
  compiler: string;
  changes: { id: string; body: string }[];
};
const HASHES = [
  "content_hash",
  "server_fingerprint",
  "client_fingerprint",
  "server_pack",
  "client_pack",
  "rules_pack",
  "public_pack",
  "staff_pack",
  "web_pack",
] as const;

/** Reads what the compiler reported, and checks that its packs and images were uploaded. */
async function compiledIn(body: Record<string, unknown>): Promise<Compiled> {
  const { class: change, reasons, compiler } = body;
  if (!isReleaseClass(change)) return invalid("class: must be text, data or game");
  if (!Array.isArray(reasons) || !reasons.every((r) => typeof r === "string")) {
    return invalid("reasons: must be a list of sentences");
  }
  if (typeof compiler !== "string" || compiler.length > 40)
    return invalid("compiler: enter a version");
  const hashes = {} as Compiled["hashes"];
  for (const name of HASHES) {
    const value = body[name];
    if (typeof value !== "string" || !HASH.test(value)) return invalid(`${name}: not a valid hash`);
    hashes[name] = value;
  }
  const packs = HASHES.filter((name) => name.endsWith("_pack")).map((name) => hashes[name]);
  const parts = body["web_parts"];
  if (!Array.isArray(parts) || !parts.every((p) => typeof p === "string" && HASH.test(p))) {
    return invalid("web_parts: not a valid list");
  }
  await needFiles([...packs, ...(parts as string[])], body["images"]);
  const changes = body["public_changes"];
  const fits = (change: Record<string, unknown> | null): boolean =>
    typeof change?.["id"] === "string" &&
    UUID.test(change["id"]) &&
    typeof change["body"] === "string";
  if (!Array.isArray(changes) || changes.length > RECORDS_MAX || !changes.every(fits)) {
    return invalid("public_changes: not a valid list");
  }
  return {
    class: change,
    reasons: reasons.join("\n"),
    hashes,
    compiler,
    changes: changes as Compiled["changes"],
  };
}

type Item = { id: string; hash: string };

/** Reads the records a release changes. */
function itemsIn(value: unknown): Item[] {
  if (!Array.isArray(value) || value.length > RECORDS_MAX)
    return invalid("records: not a valid list");
  const seen = new Set<string>();
  return (value as Record<string, unknown>[]).map((entry) => {
    const { id, hash } = entry ?? {};
    if (typeof id !== "string" || !UUID.test(id) || seen.has(id))
      return invalid("records: not a valid id");
    if (typeof hash !== "string" || !HASH.test(hash)) return invalid("records: not a valid hash");
    seen.add(id);
    return { id, hash };
  });
}

const listSql = (tx: Sql, items: Item[]) =>
  tx`(SELECT (x->>'id')::uuid AS id, x->>'hash' AS hash FROM jsonb_array_elements(${JSON.stringify(items)}::text::jsonb) x)`;

/** Records a release whose revisions are already stored. The contents must be the ones that were compiled. */
async function insertRelease(
  tx: Sql,
  call: Call,
  live: Live | null,
  compiled: Compiled,
  items: Item[],
  options: { typesHash: string; major: boolean; restores: number | null },
): Promise<{ id: number; release: string }> {
  const list = listSql(tx, items);
  const sums = await tx`SELECT encode(sha256(convert_to(
      COALESCE(string_agg(n.id::text || ' ' || n.hash || E'\n', '' ORDER BY n.id), ''), 'UTF8')), 'hex') AS hash
    FROM (SELECT l.record_id AS id, l.hash FROM gc_live_items l
        WHERE l.title = ${call.title} AND NOT EXISTS (SELECT 1 FROM ${list} c WHERE c.id = l.record_id)
      UNION ALL SELECT c.id, c.hash FROM ${list} c) n`;
  if (sums[0]!["hash"] !== compiled.hashes.content_hash) {
    refuse(409, "stale", "The content changed since it was compiled. Build the release again.");
  }
  const { restores, major, typesHash } = options;
  // A restore keeps the current types, so it never needs a new build and always takes the next patch number.
  const version = nextVersion(
    live?.version ?? null,
    restores === null ? compiled.class : "data",
    major,
  );
  const h = compiled.hashes;
  const rows =
    await tx`INSERT INTO gc_releases (title, version, rc, status, class, reasons, base_id, restores_id, types_hash,
      content_hash, server_fingerprint, client_fingerprint, server_pack, client_pack, rules_pack, public_pack, staff_pack, web_pack, compiler, notes, created_by,
      approved_by, approved_at)
    VALUES (${call.title}, ${version},
      (SELECT COALESCE(MAX(rc), 0) + 1 FROM gc_releases WHERE title = ${call.title} AND version = ${version}),
      ${restores === null ? "candidate" : "approved"}, ${compiled.class}, ${compiled.reasons},
      ${live?.id ?? null}::int, ${restores}::int, ${typesHash}, ${h.content_hash}, ${h.server_fingerprint},
      ${h.client_fingerprint}, ${h.server_pack}, ${h.client_pack}, ${h.rules_pack}, ${h.public_pack}, ${h.staff_pack}, ${h.web_pack}, ${compiled.compiler},
      COALESCE((SELECT notes FROM gc_releases WHERE title = ${call.title} AND version = ${version} ORDER BY rc DESC LIMIT 1), '{}'),
      ${call.userId}::text::uuid, ${restores === null ? null : call.userId}::text::uuid,
      ${restores === null ? null : new Date().toISOString()}::text::timestamptz)
    RETURNING id::text AS id, rc`;
  const id = Number(rows[0]!["id"]);
  await tx`INSERT INTO gc_release_items (release_id, record_id, hash) SELECT ${id}::int, c.id, c.hash FROM ${list} c`;
  await tx`INSERT INTO gc_public_changes (release_id, record_id, body)
    SELECT ${id}::int, (x->>'id')::uuid, x->>'body'
    FROM jsonb_array_elements(${JSON.stringify(compiled.changes)}::text::jsonb) x`;
  return { id, release: `${version}-rc.${String(rows[0]!["rc"])}` };
}

/** Everything about one release, with the contents it changes and what they were before. */
async function detail(sql: Sql, title: string, id: number): Promise<Record<string, unknown>> {
  const rows = await sql`SELECT g.id::text AS id, g.base_id::text AS base_id, s.body AS types,
      b.position AS base_position, t.body AS base_types
    FROM gc_releases g JOIN gc_type_sets s ON s.title = g.title AND s.hash = g.types_hash
    LEFT JOIN gc_releases b ON b.id = g.base_id
    LEFT JOIN gc_type_sets t ON t.title = b.title AND t.hash = b.types_hash
    WHERE g.title = ${title} AND g.id = ${id}::int`;
  const row = rows[0];
  if (!row) return refuse(404, "not_found", "There is no such release.");
  const items = await sql`SELECT v.body, v.hash, w.body AS before FROM gc_release_items i
    JOIN gc_revisions v ON v.record_id = i.record_id AND v.hash = i.hash
    LEFT JOIN LATERAL (SELECT j.hash FROM gc_release_items j JOIN gc_releases p ON p.id = j.release_id
      WHERE j.record_id = i.record_id AND p.position <= ${row["base_position"] as number | null}::int
      ORDER BY p.position DESC LIMIT 1) o ON true
    LEFT JOIN gc_revisions w ON w.record_id = i.record_id AND w.hash = o.hash
    WHERE i.release_id = ${id}::int ORDER BY i.record_id`;
  return {
    types: JSON.parse(String(row["types"])) as unknown,
    base_types:
      row["base_types"] === null ? [] : (JSON.parse(String(row["base_types"])) as unknown),
    items: items.map((r) => ({ body: r["body"], hash: r["hash"], before: r["before"] })),
  };
}

const idIn = (value: string | undefined): number => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0
    ? id
    : refuse(404, "not_found", "There is no such release.");
};

/** GET releases: every release and candidate, newest first, and what the channels hold. */
gameReleases.get("/game-content/:title/releases", (c) =>
  handle(c, "read", async ({ sql, title, rights }) => {
    const rows =
      await sql`SELECT g.id::text AS id, g.version, g.rc, g.status, g.class, g.reasons, g.base_id::text AS base_id,
        r.version AS restores, g.position, g.server_fingerprint, g.client_fingerprint, g.compiler, g.notes, g.created_at,
        g.approved_at, g.live_at, g.revoked_at, g.revoke_reason,
        EXISTS (SELECT 1 FROM gc_blocks k WHERE k.release_id = g.id) AS blocked, a.name AS created_by, b.name AS approved_by, l.name AS live_by,
        (SELECT COUNT(*)::int FROM gc_release_items i WHERE i.release_id = g.id) AS records
      FROM gc_releases g LEFT JOIN gc_releases r ON r.id = g.restores_id
      LEFT JOIN employees a ON a.id = g.created_by LEFT JOIN employees b ON b.id = g.approved_by
      LEFT JOIN employees l ON l.id = g.live_by
      WHERE g.title = ${title} ORDER BY g.id DESC LIMIT ${PAGE}`;
    const channels =
      await sql`SELECT channel, release_id::text AS id FROM gc_channels WHERE title = ${title}`;
    const held = (name: string): number | null => {
      const row = channels.find((r) => r["channel"] === name);
      return row ? Number(row["id"]) : null;
    };
    const live = held("live");
    const backup =
      await sql`SELECT created_at FROM gc_backups WHERE title = ${title} ORDER BY created_at DESC LIMIT 1`;
    const opened =
      await sql`SELECT g.version FROM gc_public p JOIN gc_releases g ON g.id = p.release_id
      WHERE p.title = ${title}`;
    const dev =
      await sql`SELECT 'dev-' || d.id AS release, d.created_at, e.name AS created_by FROM gc_dev_builds d
      LEFT JOIN employees e ON e.id = d.created_by WHERE d.title = ${title} AND d.branch IS NULL
      ORDER BY d.id DESC LIMIT 1`;
    return {
      live,
      hotfix: held("hotfix"),
      next: held("next"),
      dev: dev[0] ?? null,
      can_build: rights.has("edit") && rights.has("all"),
      can_approve: rights.has("approve"),
      can_release: rights.has("release"),
      can_make: rights.has("release") && rights.has("all"),
      opened: opened[0]?.["version"] ?? null,
      last_backup: backup[0]?.["created_at"] ?? null,
      releases: rows.map((r) => {
        const base = r["base_id"] === null ? null : Number(r["base_id"]);
        return Object.assign({}, r, {
          id: Number(r["id"]),
          base_id: base,
          notes: JSON.parse(String(r["notes"])) as unknown,
          reasons: String(r["reasons"]).split("\n").filter(Boolean),
          // Live moved since it was made, so it can't go live any more.
          outdated: ["candidate", "approved"].includes(String(r["status"])) && base !== live,
        });
      }),
    };
  }),
);

/** GET releases/:id/contents?after=: every record of a release or candidate, by id. */
gameReleases.get("/game-content/:title/releases/:id/contents", (c) =>
  handle(c, "read", async (call) => {
    const { sql, title } = call;
    const id = idIn(c.req.param("id"));
    const after = c.req.query("after") ?? null;
    if (after !== null && !UUID.test(after)) invalid("after: not an id");
    // A release holds its own items over those of the live releases up to its base.
    const rows = await sql`SELECT x.id::text AS id, v.body, v.hash
      FROM (SELECT DISTINCT ON (i.record_id) i.record_id AS id, i.hash
        FROM gc_release_items i JOIN gc_releases p ON p.id = i.release_id
        JOIN gc_releases g ON g.id = ${id}::int AND g.title = ${title} LEFT JOIN gc_releases b ON b.id = g.base_id
        WHERE p.title = ${title} AND (p.id = g.id OR p.position <= b.position)
          AND (${after}::text IS NULL OR i.record_id > ${after}::text::uuid)
        ORDER BY i.record_id, (p.id = g.id) DESC, p.position DESC) x
      JOIN gc_revisions v ON v.record_id = x.id AND v.hash = x.hash
      ORDER BY x.id LIMIT ${PAGE + 1}`;
    const types = await sql`SELECT s.body FROM gc_releases g
      JOIN gc_type_sets s ON s.title = g.title AND s.hash = g.types_hash WHERE g.title = ${title} AND g.id = ${id}::int`;
    if (!types[0]) return refuse(404, "not_found", "There is no such release.");
    const [records, unseen]: [unknown[], unknown[]] = [[], []];
    for (const r of rows.slice(0, PAGE)) {
      const stored = { body: String(r["body"]), hash: String(r["hash"]) };
      const seen = await seenBy(call, String(r["id"]), stored);
      if (seen) records.push(seen);
      else unseen.push({ id: r["id"], live: r["hash"], draft: null });
    }
    return {
      types: JSON.parse(String(types[0]["body"])) as unknown,
      languages: [],
      records,
      unseen,
      next: rows.length > PAGE ? rows[PAGE - 1]!["id"] : null,
    };
  }),
);

/**
 * POST releases: a candidate from ready drafts, on top of the live version `base`. body { base, records: [{ id, hash }],
 * types_hash, major, class, reasons, compiler, and the hashes the compiler reported }. Without types_hash it keeps the live types. The records and types are frozen as they are now, if they are still the ones that
 * were compiled.
 */
gameReleases.post("/game-content/:title/releases", (c) =>
  handle(c, "release", async (call) => {
    need(call, "all");
    const { sql, title } = call;
    const body = await jsonBody(c);
    const items = itemsIn(body["records"]);
    const compiled = await compiledIn(body);
    const made = await sql.begin(async (begun) => {
      const tx = begun as unknown as Sql;
      await lock(tx, title);
      const live = await liveRelease(tx, title);
      if ((body["base"] ?? null) !== (live?.version ?? null)) {
        refuse(409, "stale", "Another release went live since. Build it again.");
      }
      const typesHash =
        body["types_hash"] === null && live
          ? live.typesHash
          : await freezeTypes(tx, title, body["types_hash"]);
      if (items.length === 0 && typesHash === live?.typesHash) {
        invalid("Nothing is ready to release.");
      }
      const drafts =
        await tx`SELECT d.needs_build FROM gc_drafts d JOIN gc_records r ON r.id = d.record_id
        JOIN ${listSql(tx, items)} c ON c.id = d.record_id AND c.hash = d.hash
        WHERE r.title = ${title} AND d.ready FOR UPDATE OF d`;
      if (drafts.length !== items.length) {
        refuse(409, "stale", "A draft changed since the release was compiled. Build it again.");
      }
      if (compiled.class !== "game" && drafts.some((d) => d["needs_build"] === true)) {
        invalid("class: a draft is marked as needing a new build");
      }
      await tx`INSERT INTO gc_revisions (record_id, hash, body, created_by)
        SELECT d.record_id, d.hash, d.body, d.updated_by FROM gc_drafts d
        JOIN ${listSql(tx, items)} c ON c.id = d.record_id ON CONFLICT DO NOTHING`;
      const next = await insertRelease(tx, call, live, compiled, items, {
        typesHash,
        major: body["major"] === true,
        restores: null,
      });
      await carryOver(tx, call, live, next.id);
      return next;
    });
    await tellServers(title);
    await keepCopy(title, `releases/${made.release}`, {
      ...made,
      ...compiled,
      ...(await detail(sql, title, made.id)),
    });
    return made;
  }),
);

/**
 * POST restores: brings back the contents of an older release under the current types. body { restores, records: [{ id, hash,
 * body }], class, reasons, compiler, and the hashes }. The records are those that differ from live. It needs no other
 * approval and no test, and goes live like any other release.
 */
gameReleases.post("/game-content/:title/restores", (c) =>
  handle(c, "release", async (call) => {
    need(call, "all");
    const { sql, title, userId } = call;
    const body = await jsonBody(c);
    const items = itemsIn(body["records"]);
    if (items.length === 0) invalid("That version has the same contents as live.");
    const from = idIn(String(body["restores"]));
    const bodies: (Item & { body: string })[] = [];
    for (const [i, item] of items.entries()) {
      const text = (body["records"] as Record<string, unknown>[])[i]!["body"];
      const problem = await bodyProblem(text, item.hash);
      if (problem !== null) return invalid(problem);
      bodies.push({ ...item, body: text as string });
    }
    const compiled = await compiledIn(body);
    const made = await sql.begin(async (begun) => {
      const tx = begun as unknown as Sql;
      await lock(tx, title);
      const live = await liveRelease(tx, title);
      const old = await tx`SELECT 1 FROM gc_releases WHERE title = ${title} AND id = ${from}::int
        AND status = 'live'`;
      if (!live || !old[0] || live.id === from) {
        return invalid("restores: choose a version that was live before");
      }
      const known =
        await tx`SELECT r.id::text AS id, r.type_id::text AS type, r.key, r.code FROM gc_records r
        JOIN gc_live_items l ON l.record_id = r.id JOIN ${listSql(tx, items)} c ON c.id = r.id WHERE r.title = ${title}`;
      const identities = new Map(known.map((r) => [String(r["id"]), r]));
      for (const item of bodies) {
        const claimed = identityOf(item.body);
        const row = identities.get(item.id);
        if (
          !claimed ||
          !row ||
          claimed.id !== item.id ||
          claimed.type !== row["type"] ||
          claimed.key !== row["key"] ||
          claimed.code !== row["code"]
        ) {
          return invalid("The contents belong to another record.");
        }
        await tx`INSERT INTO gc_revisions (record_id, hash, body, created_by)
          VALUES (${item.id}::text::uuid, ${item.hash}, ${item.body}, ${userId}::text::uuid) ON CONFLICT DO NOTHING`;
      }
      return insertRelease(tx, call, live, compiled, items, {
        typesHash: live.typesHash,
        major: false,
        restores: from,
      });
    });
    await keepCopy(title, `releases/${made.release}`, {
      ...made,
      ...compiled,
      ...(await detail(sql, title, made.id)),
    });
    return made;
  }),
);

type Row = {
  id: number;
  version: string;
  status: string;
  class: string;
  restores: boolean;
  web_pack: string;
  public_pack: string;
  /** The live release it was made on top of. */
  base_id: number | null;
  /** Whether its types differ from the live ones. */
  types: boolean;
};

const selectRow = async (tx: Sql, title: string, id: number, live: Live | null): Promise<Row[]> => {
  const rows =
    await tx`SELECT version, status, class, base_id::text AS base_id, restores_id IS NOT NULL AS restores,
      web_pack, public_pack, types_hash IS DISTINCT FROM ${live?.typesHash ?? null}::text AS types
    FROM gc_releases WHERE title = ${title} AND id = ${id}::int FOR UPDATE`;
  return rows.map((row) => ({
    ...(row as unknown as Row),
    id,
    base_id: row["base_id"] === null ? null : Number(row["base_id"]),
  }));
};

/** Runs a step on a candidate. Every step but dropping it needs it to be still on top of live. */
const step = (
  path: string,
  right: Right,
  run: (tx: Sql, call: Call, row: Row, body: Record<string, unknown>) => Promise<unknown>,
  after?: (call: Call) => Promise<void>,
) =>
  gameReleases.post(`/game-content/:title/releases/:id/${path}`, (c) =>
    handle(c, right, async (call) => {
      const id = idIn(c.req.param("id"));
      const body = await jsonBody(c);
      const answer = await call.sql.begin(async (begun) => {
        const tx = begun as unknown as Sql;
        await lock(tx, call.title);
        const live = await liveRelease(tx, call.title);
        const [row] = await selectRow(tx, call.title, id, live);
        if (!row) return refuse(404, "not_found", "There is no such release.");
        if (row.status === "live") refuse(409, "conflict", "It is already released.");
        if (row.status === "dropped") refuse(409, "conflict", "It was dropped.");
        // An outdated one can only be dropped.
        if (path !== "drop" && row.base_id !== (live?.id ?? null)) {
          refuse(409, "outdated", "Another release went live since. Build a new candidate.");
        }
        return run(tx, call, row, body);
      });
      await after?.(call);
      if (path !== "approve") await tellServers(call.title);
      return answer;
    }),
  );

/** POST releases/:id/approve. One that changes types also needs the right to change them. Nobody approves what they can't see. */
step("approve", "approve", async (tx, call, row) => {
  const { userId } = call;
  if (row.types) need(call, "types");
  if (row.status !== "candidate") refuse(409, "conflict", "It is already approved.");
  const items = await tx`SELECT i.record_id::text AS id, v.body, v.hash FROM gc_release_items i
    JOIN gc_revisions v ON v.record_id = i.record_id AND v.hash = i.hash WHERE i.release_id = ${row.id}::int`;
  for (const item of items) {
    const stored = { body: String(item["body"]), hash: String(item["hash"]) };
    if ((await seenBy(call, String(item["id"]), stored))?.body !== stored.body) {
      refuse(
        403,
        "hidden",
        "It changes something you can't see. Someone who sees everything must approve it.",
      );
    }
  }
  await tx`UPDATE gc_releases SET status = 'approved', approved_by = ${userId}::text::uuid, approved_at = now()
    WHERE id = ${row.id}::int`;
  return { status: "approved" };
});

/** POST releases/:id/test: body { slot }. Puts an approved candidate in a test slot, in place of what was there. */
step("test", "release", async (tx, call, row, { slot }) => {
  if (!isSlot(slot)) return invalid("slot: must be hotfix or next");
  if (row.status !== "approved") refuse(409, "not_approved", "Approve it first.");
  await leaveSlots(tx, call.title, row.id);
  await place(tx, call, slot, row.id);
  return { channel: slot };
});

/** POST releases/:id/drop: gives up a candidate, so its records can be renamed or discarded again. */
step("drop", "release", async (tx, { title }, row) => {
  if ((await openMaintenance(tx, title))?.releaseId === row.id) {
    refuse(409, "in_maintenance", "Cancel the maintenance first.");
  }
  await tx`UPDATE gc_releases SET status = 'dropped' WHERE id = ${row.id}::int`;
  await leaveSlots(tx, title, row.id);
  return { status: "dropped" };
});

/** Puts an approved release live, with everything that goes with it. */
async function goLive(tx: Sql, call: Call, row: Row): Promise<void> {
  const { title, userId } = call;
  await tx`UPDATE gc_releases SET status = 'live', live_by = ${userId}::text::uuid, live_at = now(),
    position = (SELECT COALESCE(MAX(position), 0) + 1 FROM gc_releases WHERE title = ${title})
  WHERE id = ${row.id}::int`;
  await tx`INSERT INTO gc_live_items (record_id, title, hash)
  SELECT record_id, ${title}, hash FROM gc_release_items WHERE release_id = ${row.id}::int
  ON CONFLICT (record_id) DO UPDATE SET hash = EXCLUDED.hash`;
  await tx`UPDATE gc_records SET first_live = ${row.version}
  WHERE first_live IS NULL AND id IN (SELECT record_id FROM gc_release_items WHERE release_id = ${row.id}::int)`;
  // A draft that is now live is closed. One edited since stays open, on top of the new live contents.
  await tx`UPDATE gc_drafts d SET body = NULL, hash = NULL, base_hash = NULL, ready = false, needs_build = false,
    revision = d.revision + 1
  FROM gc_release_items i WHERE i.release_id = ${row.id}::int AND i.record_id = d.record_id AND i.hash = d.hash`;
  if (row.restores) {
    // Someone has to choose between such a draft and what was brought back.
    await tx`UPDATE gc_drafts SET ready = false WHERE body IS NOT NULL
    AND record_id IN (SELECT record_id FROM gc_release_items WHERE release_id = ${row.id}::int)`;
  } else {
    await tx`UPDATE gc_drafts d SET base_hash = i.hash FROM gc_release_items i
    WHERE i.release_id = ${row.id}::int AND i.record_id = d.record_id AND d.body IS NOT NULL`;
  }
  await leaveSlots(tx, title, row.id);
  await place(tx, call, "live", row.id);
  await showRelease(tx, title, {
    id: row.id,
    version: row.version,
    webPack: row.web_pack,
    publicPack: row.public_pack,
  });
}

/** Refuses until an approved release was in a test slot. One that only fixes text, or brings back an older one, needs none. */
async function needTested(tx: Sql, title: string, row: Row): Promise<void> {
  if (row.status !== "approved") refuse(409, "not_approved", "Approve it first.");
  if (row.class === "text" || row.restores) return;
  const slot = await tx`SELECT 1 FROM gc_channels WHERE title = ${title}
    AND channel IN ('hotfix', 'next') AND release_id = ${row.id}::int`;
  if (!slot[0]) refuse(409, "not_tested", "Put it in a test slot first.");
}

/** A game update can't run on the servers of the version before it, so it goes live while no player is in. */
const needsMaintenance = (row: Row): boolean =>
  row.class === "game" && !row.restores && row.base_id !== null;

/**
 * POST releases/:id/live: body { version }, typed by the person as a confirmation. Nothing is compiled again. While the wiki is
 * open, the public files of the release have to be copied first. A game update goes through maintenance instead.
 */
step(
  "live",
  "release",
  async (tx, call, row, body) => {
    await needTested(tx, call.title, row);
    if (body["version"] !== row.version) invalid(`version: type ${row.version} to confirm`);
    if (needsMaintenance(row)) {
      refuse(409, "needs_maintenance", "It needs a new build, so start maintenance with it.");
    }
    if ((await openMaintenance(tx, call.title))?.releaseId) {
      refuse(409, "in_maintenance", "A game update is on its way. End the maintenance first.");
    }
    await goLive(tx, call, row);
    return { release: row.version };
  },
  ({ sql, title }) => writePublic(sql, title, false),
);

type Maintenance = { id: number; releaseId: number | null; switched: boolean; finishBy: number };

async function openMaintenance(tx: Sql, title: string): Promise<Maintenance | null> {
  const rows =
    await tx`SELECT now(), id::text AS id, release_id::text AS release, switched_at IS NOT NULL AS switched,
      (extract(epoch FROM finish_by) * 1000)::float8 AS finish_by
    FROM gc_maintenance WHERE title = ${title} AND ended_at IS NULL`;
  const row = rows[0];
  if (!row) return null;
  return {
    id: Number(row["id"]),
    releaseId: row["release"] === null ? null : Number(row["release"]),
    switched: row["switched"] === true,
    finishBy: Number(row["finish_by"]),
  };
}

/** Runs a step of the maintenance that is going on. */
const inMaintenance = (
  path: string,
  run: (tx: Sql, call: Call, now: Maintenance, body: Record<string, unknown>) => Promise<unknown>,
  after?: (call: Call) => Promise<void>,
) =>
  gameReleases.post(`/game-content/:title/maintenance/${path}`, (c) =>
    handle(c, "release", async (call) => {
      const body = await jsonBody(c);
      const answer = await call.sql.begin(async (begun) => {
        const tx = begun as unknown as Sql;
        await lock(tx, call.title);
        const now = await openMaintenance(tx, call.title);
        if (!now) return refuse(409, "no_maintenance", "The game isn't in maintenance.");
        return run(tx, call, now, body);
      });
      await after?.(call);
      await tellServers(call.title);
      return answer;
    }),
  );

/** Reads a release that is on top of live. */
async function candidateRow(tx: Sql, title: string, id: number): Promise<Row> {
  const live = await liveRelease(tx, title);
  const rows = await selectRow(tx, title, id, live);
  const row = rows[0];
  if (!row) return refuse(404, "not_found", "There is no such release.");
  if (row.status === "live") refuse(409, "conflict", "It is already released.");
  if (row.status === "dropped") refuse(409, "conflict", "It was dropped.");
  if (row.base_id !== (live?.id ?? null)) {
    refuse(409, "outdated", "Another release went live since. Build a new candidate.");
  }
  return row;
}

/**
 * POST maintenance: body { release, minutes }. Closes the live game: nobody new gets in, and its servers finish within that
 * time. `release` is the game update that goes live in it, or null to only close the game.
 */
gameReleases.post("/game-content/:title/maintenance", (c) =>
  handle(c, "release", async (call) => {
    const { sql, title, userId } = call;
    const body = await jsonBody(c);
    const by = deadline(body["minutes"]);
    const release = body["release"] === null ? null : idIn(body["release"] as string);
    await sql.begin(async (begun) => {
      const tx = begun as unknown as Sql;
      await lock(tx, title);
      if (await openMaintenance(tx, title)) {
        refuse(409, "in_maintenance", "The game is in maintenance already.");
      }
      if (release !== null) {
        const row = await candidateRow(tx, title, release);
        await needTested(tx, title, row);
        if (!needsMaintenance(row)) invalid("release: it can go live without maintenance");
        const build = await tx`SELECT 1 FROM gc_game_builds b JOIN gc_releases g
            ON g.server_fingerprint = b.server_fingerprint AND g.client_fingerprint = b.client_fingerprint
          WHERE b.title = ${title} AND g.id = ${release}::int AND split_part(b.release, '-', 1) = g.version`;
        if (!build[0])
          refuse(409, "no_build", "Register its build first, with gtc build register.");
        const open = await tx`SELECT 1 FROM gc_public WHERE title = ${title}`;
        if (open[0]) {
          await needCopied(tx, title, { webPack: row.web_pack, publicPack: row.public_pack });
        }
      }
      await tx`INSERT INTO gc_maintenance (title, release_id, finish_by, started_by)
        VALUES (${title}, ${release}::int, ${new Date(by).toISOString()}::text::timestamptz, ${userId}::text::uuid)`;
    });
    // If this fails, the servers still run. Someone can tell each of them to restart, and none of them starts again.
    await gameServers(workerEnv.GAME_SERVERS, title).finishAll("live", by);
    return { finish_by: by };
  }),
);

/**
 * POST maintenance/switch: body { version }, typed as a confirmation. New servers and staff play the release from now on, so
 * they can check it. For the wiki and everyone else, the version before is still the live one.
 */
inMaintenance("switch", async (tx, { title }, now, body) => {
  if (now.releaseId === null) {
    return refuse(409, "no_release", "This maintenance has no game update.");
  }
  if (now.switched) refuse(409, "conflict", "Its servers can start already.");
  const row = await candidateRow(tx, title, now.releaseId);
  if (body["version"] !== row.version) invalid(`version: type ${row.version} to confirm`);
  const running = (await gameServers(workerEnv.GAME_SERVERS, title).list()).filter(
    (s) => s.environment === "live" && !s.silent,
  );
  if (running.length > 0 && Date.now() < now.finishBy) {
    refuse(
      409,
      "still_running",
      `Servers that still run: ${running.length}. Wait until they stop.`,
    );
  }
  await tx`UPDATE gc_maintenance SET switched_at = now() WHERE id = ${now.id}::int`;
  return { release: row.version };
});

const endMaintenance = (tx: Sql, call: Call, id: number, outcome: "opened" | "cancelled") =>
  tx`UPDATE gc_maintenance SET ended_at = now(), ended_by = ${call.userId}::text::uuid, outcome = ${outcome}
    WHERE id = ${id}::int`;

/** POST maintenance/open: lets everyone in, and puts the game update live for everyone. */
inMaintenance(
  "open",
  async (tx, call, now) => {
    let release: string | null = null;
    if (now.releaseId !== null) {
      if (!now.switched) refuse(409, "not_switched", "Start its servers and check it first.");
      const row = await candidateRow(tx, call.title, now.releaseId);
      await goLive(tx, call, row);
      release = row.version;
    }
    await endMaintenance(tx, call, now.id, "opened");
    return { release };
  },
  ({ sql, title }) => writePublic(sql, title, false),
);

/**
 * POST maintenance/cancel: lets everyone in with the version from before. The game update is given up if servers played it.
 * Its live pointer never moved, so nothing has to be taken back.
 */
inMaintenance("cancel", async (tx, call, now) => {
  if (now.switched && now.releaseId !== null) {
    await tx`UPDATE gc_releases SET status = 'dropped' WHERE id = ${now.releaseId}::int`;
    await leaveSlots(tx, call.title, now.releaseId);
  }
  await endMaintenance(tx, call, now.id, "cancelled");
  if (now.switched) {
    await gameServers(workerEnv.GAME_SERVERS, call.title).finishAll("live", Date.now());
  }
  return { cancelled: true };
});

const reasonIn = (body: Record<string, unknown>): string => {
  const reason = typeof body["reason"] === "string" ? body["reason"].trim() : "";
  return reason.length > 0 && reason.length <= REASON_MAX
    ? reason
    : invalid(`reason: say why, in at most ${REASON_MAX} characters`);
};

/** Marks a release so that no server or player starts with it again. Returns every name a server may know it by. */
async function revoke(tx: Sql, call: Call, id: number, reason: string): Promise<string[]> {
  const rows = await tx`UPDATE gc_releases SET revoked_at = COALESCE(revoked_at, now()),
      revoked_by = COALESCE(revoked_by, ${call.userId}::text::uuid), revoke_reason = COALESCE(revoke_reason, ${reason})
    WHERE title = ${call.title} AND id = ${id}::int AND status = 'live' RETURNING version, rc`;
  const row = rows[0];
  if (!row) return refuse(409, "not_live", "Only a release that is or was live can be revoked.");
  return [String(row["version"]), `${String(row["version"])}-rc.${String(row["rc"])}`];
}

/**
 * POST releases/:id/revoke: body { minutes, reason }. No server or match starts with the release any more, and its servers
 * finish within that time. What they save until then still counts. Doing it again can only shorten the time.
 */
gameReleases.post("/game-content/:title/releases/:id/revoke", (c) =>
  handle(c, "release", async (call) => {
    const body = await jsonBody(c);
    const by = deadline(body["minutes"]);
    const names = await revoke(call.sql, call, idIn(c.req.param("id")), reasonIn(body));
    await gameServers(workerEnv.GAME_SERVERS, call.title).stopRelease(names, by);
    await tellServers(call.title);
    return { finish_by: by };
  }),
);

/**
 * POST blocks: body { release, reason } or { record, reason }, with the id of a release or the key of a record. The API refuses
 * what game servers send under that release, or what names that record. A blocked release is also revoked, and its servers stop.
 */
gameReleases.post("/game-content/:title/blocks", (c) =>
  handle(c, "release", async (call) => {
    const { sql, title, userId } = call;
    const body = await jsonBody(c);
    const reason = reasonIn(body);
    const whole = body["release"] === undefined ? null : idIn(body["release"] as string);
    const names = await sql.begin(async (begun) => {
      const tx = begun as unknown as Sql;
      await lock(tx, title);
      let record: string | null = null;
      if (whole === null) {
        const rows = await tx`SELECT id::text AS id FROM gc_records WHERE title = ${title}
          AND key = ${String(body["record"])} AND first_live IS NOT NULL`;
        if (!rows[0]) refuse(404, "not_found", "Nothing with that key is or was live.");
        record = String(rows[0]!["id"]);
      }
      const stopped = whole === null ? [] : await revoke(tx, call, whole, reason);
      // A record can be blocked again: that also covers the releases made since the first time.
      if (record !== null) {
        await tx`UPDATE gc_blocks SET lifted_at = now(), lifted_by = ${userId}::text::uuid
          WHERE title = ${title} AND record_id = ${record}::text::uuid AND lifted_at IS NULL`;
      }
      await tx`INSERT INTO gc_blocks (title, release_id, record_id, reason, created_by)
        SELECT ${title}, ${whole}::int, ${record}::text::uuid, ${reason}, ${userId}::text::uuid
        WHERE NOT EXISTS (SELECT 1 FROM gc_blocks WHERE title = ${title} AND release_id = ${whole}::int)`;
      return stopped;
    });
    if (names.length > 0) {
      await gameServers(workerEnv.GAME_SERVERS, title).stopRelease(names, Date.now());
      await tellServers(title);
    }
    return { blocked: true };
  }),
);

/** POST blocks/:id/lift: lets a blocked record be used again. A blocked release stays blocked; a restore brings it back. */
gameReleases.post("/game-content/:title/blocks/:id/lift", (c) =>
  handle(c, "release", async ({ sql, title, userId }) => {
    const rows = await sql`UPDATE gc_blocks SET lifted_at = now(), lifted_by = ${userId}::text::uuid
      WHERE title = ${title} AND id = ${idIn(c.req.param("id"))}::int AND record_id IS NOT NULL AND lifted_at IS NULL
      RETURNING 1`;
    if (!rows[0]) refuse(404, "not_found", "There is no such block.");
    return { lifted: true };
  }),
);

/** GET emergency: the maintenance that is going on, the blocks, and the release each running server plays. */
gameReleases.get("/game-content/:title/emergency", (c) =>
  handle(c, "read", async ({ sql, title, rights }) => {
    const maintenance =
      await sql`SELECT now(), m.release_id::int AS release, g.version, m.finish_by, m.started_at,
        m.switched_at, e.name AS started_by
      FROM gc_maintenance m LEFT JOIN gc_releases g ON g.id = m.release_id LEFT JOIN employees e ON e.id = m.started_by
      WHERE m.title = ${title} AND m.ended_at IS NULL`;
    const blocks =
      await sql`SELECT now(), k.id::int AS id, g.version AS release, r.key AS record, k.reason,
        k.created_at, e.name AS created_by
      FROM gc_blocks k LEFT JOIN gc_releases g ON g.id = k.release_id LEFT JOIN gc_records r ON r.id = k.record_id
      LEFT JOIN employees e ON e.id = k.created_by
      WHERE k.title = ${title} AND k.lifted_at IS NULL ORDER BY k.id DESC`;
    return {
      can_act: rights.has("release"),
      maintenance: maintenance[0] ?? null,
      blocks,
      servers: await gameServers(workerEnv.GAME_SERVERS, title).list(),
    };
  }),
);

/**
 * The tables of a full export. Tables that point to others come first, so nothing they point to is missing when someone saves
 * during the export. A restore reads them in the opposite order (scripts/restore-game-content.ts).
 */
const EXPORTS: Record<
  string,
  (sql: Sql, title: string, skip: number) => Promise<readonly unknown[]>
> = {
  gc_maintenance: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_maintenance t WHERE title = ${title} ORDER BY id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_blocks: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_blocks t WHERE title = ${title} ORDER BY id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_suggestions: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_suggestions t WHERE title = ${title} ORDER BY created_at, id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_redirects: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_redirects t WHERE title = ${title} ORDER BY address LIMIT ${PAGE} OFFSET ${skip}`,
  gc_public: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_public t WHERE title = ${title} LIMIT ${PAGE} OFFSET ${skip}`,
  gc_public_changes: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_public_changes t WHERE release_id IN (SELECT id FROM gc_releases WHERE title = ${title})
      ORDER BY release_id, record_id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_channels: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_channels t WHERE title = ${title} ORDER BY channel LIMIT ${PAGE} OFFSET ${skip}`,
  gc_channel_history: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_channel_history t WHERE title = ${title} ORDER BY id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_live_items: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_live_items t WHERE title = ${title} ORDER BY record_id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_release_items: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_release_items t WHERE release_id IN (SELECT id FROM gc_releases WHERE title = ${title})
      ORDER BY release_id, record_id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_releases: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_releases t WHERE title = ${title} ORDER BY id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_type_sets: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_type_sets t WHERE title = ${title} ORDER BY hash LIMIT ${PAGE} OFFSET ${skip}`,
  gc_revisions: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_revisions t WHERE record_id IN (SELECT id FROM gc_records WHERE title = ${title})
      ORDER BY created_at, record_id, hash LIMIT ${PAGE} OFFSET ${skip}`,
  gc_drafts: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_drafts t WHERE record_id IN (SELECT id FROM gc_records WHERE title = ${title})
      ORDER BY record_id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_records: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_records t WHERE title = ${title} ORDER BY created_at, id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_types: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_types t WHERE title = ${title} ORDER BY id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_game_builds: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_game_builds t WHERE title = ${title} ORDER BY id LIMIT ${PAGE} OFFSET ${skip}`,
  gc_dev_builds: (sql, title, skip) =>
    sql`SELECT to_jsonb(t) AS row FROM gc_dev_builds t WHERE title = ${title} ORDER BY id LIMIT ${PAGE} OFFSET ${skip}`,
};

/** GET backup: the tables of a full export, in the order to fetch them. */
gameReleases.get("/game-content/:title/backup", (c) =>
  handle(c, "release", async (call) => {
    need(call, "all");
    return { tables: Object.keys(EXPORTS) };
  }),
);

/** GET backup/:table?skip=: rows of a table, exactly as stored. */
gameReleases.get("/game-content/:title/backup/:table", (c) =>
  handle(c, "release", async (call) => {
    need(call, "all");
    const { sql, title } = call;
    const read = Object.hasOwn(EXPORTS, c.req.param("table") ?? "")
      ? EXPORTS[c.req.param("table") ?? ""]!
      : refuse(404, "not_found", "There is no such table.");
    const skip = Number(c.req.query("skip") ?? 0);
    if (!Number.isSafeInteger(skip) || skip < 0) invalid("skip: not a whole number");
    const rows = (await read(sql, title, skip)) as { row: unknown }[];
    return {
      rows: rows.map((r) => r.row),
      next: rows.length === PAGE ? skip + PAGE : null,
    };
  }),
);

/** POST backups: notes that a full export was saved. */
gameReleases.post("/game-content/:title/backups", (c) =>
  handle(c, "release", async ({ sql, title, userId }) => {
    const rows =
      await sql`INSERT INTO gc_backups (title, created_by) VALUES (${title}, ${userId}::text::uuid) RETURNING created_at`;
    return { at: rows[0]!["created_at"] };
  }),
);

/** GET servers: the running game servers and the release each one plays, and the newest registered builds. */
gameReleases.get("/game-content/:title/servers", (c) =>
  handle(c, "read", async ({ sql, title, rights }) => ({
    can_finish: rights.has("release"),
    servers: await gameServers(workerEnv.GAME_SERVERS, title).list(),
    builds: await sql`SELECT b.release, b.created_at, e.name AS created_by FROM gc_game_builds b
      LEFT JOIN employees e ON e.id = b.created_by WHERE b.title = ${title} ORDER BY b.id DESC LIMIT 20`,
  })),
);

/**
 * POST servers/:id/finish: body { minutes }. The server lets nobody else in, tells its players, and stops when it is empty or
 * the time is up. Whatever runs it starts it again, and it then picks the newest release.
 */
gameReleases.post("/game-content/:title/servers/:id/finish", (c) =>
  handle(c, "release", async ({ title }) => {
    const by = deadline((await jsonBody(c))["minutes"]);
    const known = await gameServers(workerEnv.GAME_SERVERS, title).finish(
      c.req.param("id") ?? "",
      by,
    );
    if (!known) refuse(404, "not_found", "That server isn't running any more.");
    return { finish_by: by };
  }),
);

/** POST builds: body { release, server_fingerprint, client_fingerprint }. Lets a build made with a release play on live. */
gameReleases.post("/game-content/:title/builds", (c) =>
  handle(c, "release", async ({ sql, title, userId }) => {
    const body = await jsonBody(c);
    const name = releaseName(String(body["release"]));
    if (name === null || "dev" in name) {
      return invalid("release: a build can only be registered with a release or a candidate");
    }
    const { server_fingerprint: server, client_fingerprint: client } = body;
    if (typeof server !== "string" || typeof client !== "string") {
      return invalid("fingerprint: missing");
    }
    const rows =
      await sql`SELECT server_fingerprint = ${server} AND client_fingerprint = ${client} AS fits FROM gc_releases
      WHERE title = ${title} AND version = ${name.version} AND status IN ('approved', 'live')
        AND (rc = ${name.rc}::int OR (${name.rc}::int IS NULL AND status = 'live'))`;
    if (!rows[0]) refuse(409, "not_approved", "Approve the release first.");
    if (rows[0]!["fits"] !== true) {
      refuse(409, "other_code", "The game's code was made for other types than the release.");
    }
    await sql`INSERT INTO gc_game_builds (title, release, server_fingerprint, client_fingerprint, created_by)
      VALUES (${title}, ${String(body["release"])}, ${server}, ${client}, ${userId}::text::uuid) ON CONFLICT DO NOTHING`;
    return { release: body["release"] };
  }),
);

/** GET packs/:hash: a stored pack. */
gameReleases.get("/game-content/:title/packs/:hash", (c) =>
  handle(c, "release", async (call) => {
    need(call, "all");
    const hash = c.req.param("hash") ?? "";
    const pack = HASH.test(hash) ? await workerEnv.SPACE_BLOB.get(packKey(hash)) : null;
    if (pack === null) return refuse(404, "not_found", "There is no such pack.");
    return { text: await pack.text() };
  }),
);

export default gameReleases;
