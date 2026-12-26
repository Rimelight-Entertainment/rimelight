/**
 * The public side of game content (Space's PROJECT.md, "Grand Tale content platform", P5): the wiki's files, its release
 * history, its search, and what players suggest.
 *
 * Page views never read the database. Going live copies the new files to the public bucket and then writes three small ones
 * from what the database says: `live.json`, `releases.json`, and the patch notes of the release. Without `live.json` the wiki
 * is closed, and every public route answers 404.
 *
 *   GET  /game/:title                        the live version, its languages and its types
 *   GET  /game/:title/wiki/:list             the pages of one type; ?language=
 *   GET  /game/:title/wiki/:list/:page       a page with its history, or { moved } for an old address
 *   GET  /game/:title/releases[/:version]    the releases since the wiki opened, and the patch notes of one
 *   GET  /game/:title/search?q=&language=
 *   GET  /game/:title/images/:hash
 *   GET  /game/:title/pack                   everything public, for the companion app
 *   GET, POST /game/:title/suggestions       what the signed-in player suggested
 */
import { type Context, Hono } from "hono";
import { env as workerEnv } from "cloudflare:workers";
import { provisionUser } from "#api/routes/v1/provision.ts";
import { isTitleSlug } from "#api/titles.ts";
import { ambientEnv, getAuth0Config } from "#auth/auth0";
import { getSession } from "#auth/session";
import { getDb, getSql } from "#db/index.ts";
import {
  HASH,
  IMAGES,
  imageType,
  notesIn,
  packKey,
  type ReleaseNotes,
  searchable,
  searchQuery,
  sha256Hex,
  SUGGESTION_STEPS,
} from "./game-content-logic.ts";
import {
  type Call,
  handle,
  invalid,
  jsonBody,
  PAGE,
  Refusal,
  refuse,
  type Sql,
  UUID,
} from "./game-content.ts";
import { playerOf } from "./player.ts";

/** How many files one request copies. */
const COPIES = 40;
const SUGGESTIONS_A_DAY = 10;
const TEXT_MAX = 2000;

const root = (title: string): string => `game-content/${title}`;
const fileKey = (title: string, hash: string): string => `${root(title)}/files/${hash}.json`;
const imageKey = (title: string, hash: string): string => `${root(title)}/images/${hash}`;
const liveKey = (title: string): string => `${root(title)}/live.json`;
const releasesKey = (title: string): string => `${root(title)}/releases.json`;
const notesKey = (title: string, version: string): string =>
  `${root(title)}/releases/${version}.json`;

/** The compiler's list of the website's files. */
type WebList = {
  languages: string[];
  index: Record<string, string>;
  parts: { hash: string; files: Record<string, string> }[];
  images: string[];
};
type WebPart = {
  files: Record<
    string,
    {
      path: string;
      text: string;
      search?: { id: string; name: string; label: string; intro: string; words: string };
    }
  >;
};

type LiveFile = {
  version: string;
  date: string;
  languages: string[];
  index: Record<string, string>;
  pack: string;
  redirects: Record<string, string>;
};
type ReleaseLine = {
  version: string;
  date: string;
  /** The first release anyone could read. It has no list of changes. */
  first: boolean;
  text: Record<string, string>;
  records: string[];
};

/** One release change at a time per game. */
export const lock = (tx: Sql, title: string) =>
  tx`SELECT pg_advisory_xact_lock(hashtext(${`gc_releases:${title}`}))`;

async function privatePack<T>(hash: string): Promise<T> {
  const pack = await workerEnv.SPACE_BLOB.get(packKey(hash));
  if (pack === null) return refuse(409, "missing_pack", "Upload the packs first.");
  return pack.json<T>();
}

/** Every public file a release has, by hash. */
async function filesOf(webPack: string, publicPack: string) {
  const list = await privatePack<WebList>(webPack);
  const files = list.parts.flatMap((part) => Object.values(part.files));
  return { list, hashes: [...new Set([...files, ...list.images, publicPack])] };
}

/** Which of these files aren't in the public bucket yet. */
async function missingOf(sql: Sql, title: string, hashes: string[]): Promise<Set<string>> {
  const rows =
    await sql`SELECT x.hash FROM jsonb_array_elements_text(${JSON.stringify(hashes)}::text::jsonb) x(hash)
    WHERE NOT EXISTS (SELECT 1 FROM gc_public_files f WHERE f.title = ${title} AND f.hash = x.hash)`;
  return new Set(rows.map((r) => String(r["hash"])));
}

/** Copies some of the missing files of a release to the public bucket. Returns how many are left. */
export async function copyFiles(
  sql: Sql,
  title: string,
  release: { webPack: string; publicPack: string },
): Promise<number> {
  const { list, hashes } = await filesOf(release.webPack, release.publicPack);
  const missing = await missingOf(sql, title, hashes);
  if (missing.size === 0) return 0;
  const rows: Record<string, unknown>[] = [];
  const json = { httpMetadata: { contentType: "application/json" } };
  if (missing.has(release.publicPack)) {
    const pack = await workerEnv.SPACE_BLOB.get(packKey(release.publicPack));
    if (pack === null) return refuse(409, "missing_pack", "Upload the packs first.");
    await workerEnv.BLOB.put(fileKey(title, release.publicPack), pack.body, json);
    rows.push({ hash: release.publicPack });
  }
  for (const hash of list.images.filter((i) => missing.has(i)).slice(0, COPIES)) {
    const image = await workerEnv.SPACE_BLOB.get(IMAGES + hash);
    if (image === null) return refuse(409, "missing_image", "An image isn't uploaded.");
    const bytes = new Uint8Array(await image.arrayBuffer());
    const contentType = imageType(bytes);
    if (contentType === null) return refuse(409, "missing_image", "An image can't be read.");
    await workerEnv.BLOB.put(imageKey(title, hash), bytes, { httpMetadata: { contentType } });
    rows.push({ hash });
  }
  const part = list.parts.find((p) => Object.values(p.files).some((hash) => missing.has(hash)));
  if (part && rows.length < COPIES) {
    const { files } = await privatePack<WebPart>(part.hash);
    const some = Object.entries(files)
      .filter(([hash]) => missing.has(hash))
      .slice(0, COPIES - rows.length);
    for (const [hash, file] of some) {
      const bytes = new TextEncoder().encode(file.text);
      if ((await sha256Hex(bytes)) !== hash) return invalid("A file isn't what its hash says.");
      await workerEnv.BLOB.put(fileKey(title, hash), bytes, json);
      const slash = file.path.indexOf("/");
      const search = file.search && {
        record_id: file.search.id,
        language: file.path.slice(0, slash),
        address: file.path.slice(slash + 1),
        name: file.search.name,
        label: file.search.label,
        intro: file.search.intro,
        search_name: searchable(file.search.name),
        search_text: searchable(file.search.words),
      };
      rows.push({ hash, ...search });
    }
  }
  await sql`INSERT INTO gc_public_files
      (title, hash, record_id, language, address, name, label, intro, search_name, search_text)
    SELECT ${title}, x.* FROM jsonb_to_recordset(${JSON.stringify(rows)}::text::jsonb) x(hash text, record_id uuid,
      language text, address text, name text, label text, intro text, search_name text, search_text text)
    ON CONFLICT DO NOTHING`;
  return missing.size - rows.length;
}

/** Refuses until every public file of a release was copied. Returns their hashes. */
export async function needCopied(
  tx: Sql,
  title: string,
  release: { webPack: string; publicPack: string },
): Promise<string[]> {
  const { hashes } = await filesOf(release.webPack, release.publicPack);
  if ((await missingOf(tx, title, hashes)).size > 0) {
    refuse(409, "missing_files", "Copy its public files first.");
  }
  return hashes;
}

/** Makes the search find the pages of a release, and leads the addresses it changed to the new ones. */
async function pointTo(
  tx: Sql,
  title: string,
  release: { webPack: string; publicPack: string },
): Promise<void> {
  const hashes = await needCopied(tx, title, release);
  const list = tx`(SELECT jsonb_array_elements_text(${JSON.stringify(hashes)}::text::jsonb))`;
  await tx`INSERT INTO gc_redirects (title, address, record_id)
    SELECT DISTINCT title, address, record_id FROM gc_public_files
    WHERE title = ${title} AND live AND record_id IS NOT NULL AND hash NOT IN ${list}
    ON CONFLICT (title, address) DO UPDATE SET record_id = EXCLUDED.record_id`;
  await tx`UPDATE gc_public_files SET live = hash IN ${list}
    WHERE title = ${title} AND record_id IS NOT NULL AND live <> (hash IN ${list})`;
  await tx`DELETE FROM gc_redirects r USING gc_public_files f
    WHERE r.title = ${title} AND f.title = r.title AND f.live AND f.address = r.address`;
}

/** The part of going live that players of an open wiki see. */
export async function showRelease(
  tx: Sql,
  title: string,
  release: { id: number; version: string; webPack: string; publicPack: string },
): Promise<void> {
  await tx`UPDATE gc_suggestions SET status = 'released', released_in = ${release.version}
    WHERE title = ${title} AND status = 'accepted'
      AND draft_id IN (SELECT record_id FROM gc_release_items WHERE release_id = ${release.id}::int)
      AND NOT EXISTS (SELECT 1 FROM gc_drafts d WHERE d.record_id = draft_id AND d.body IS NOT NULL)`;
  const open = await tx`SELECT 1 FROM gc_public WHERE title = ${title}`;
  if (open[0]) await pointTo(tx, title, release);
}

/**
 * Writes what page views read, from the database. `every` also writes the patch notes of older releases again. Safe to run
 * again after it failed. Does nothing while the wiki is closed.
 */
export async function writePublic(sql: Sql, title: string, every: boolean): Promise<void> {
  const put = (key: string, value: unknown) =>
    workerEnv.BLOB.put(key, JSON.stringify(value), {
      httpMetadata: { contentType: "application/json" },
    });
  const rows =
    await sql`SELECT g.id::text AS id, g.version, g.live_at, g.notes, g.web_pack, g.public_pack,
      g.id = p.release_id AS first
    FROM gc_public p JOIN gc_releases o ON o.id = p.release_id
    JOIN gc_releases g ON g.title = p.title AND g.position >= o.position
    WHERE p.title = ${title} ORDER BY g.position DESC`;
  const newest = rows[0];
  if (!newest) return;
  const changed =
    await sql`SELECT c.release_id::text AS release, c.record_id::text AS id FROM gc_public_changes c
    JOIN gc_releases g ON g.id = c.release_id WHERE g.title = ${title} AND g.position IS NOT NULL ORDER BY c.record_id`;
  const records = new Map<string, string[]>();
  for (const row of changed) {
    const release = String(row["release"]);
    records.set(release, [...(records.get(release) ?? []), String(row["id"])]);
  }
  const releases = rows.map((row) => {
    const notes = JSON.parse(String(row["notes"])) as ReleaseNotes;
    const first = row["first"] === true;
    const line: ReleaseLine = {
      version: String(row["version"]),
      date: new Date(String(row["live_at"])).toISOString(),
      first,
      text: notes.text ?? {},
      records: first ? [] : (records.get(String(row["id"])) ?? []),
    };
    return { id: String(row["id"]), left: new Set(notes.leave_out ?? []), line };
  });
  for (const { id, left, line } of every ? releases : releases.slice(0, 1)) {
    const bodies = line.first
      ? []
      : await sql`SELECT record_id::text AS id, body FROM gc_public_changes WHERE release_id = ${id}::int`;
    const changes = bodies
      .filter((r) => !left.has(String(r["id"])))
      .map((r) => ({ id: r["id"], ...(JSON.parse(String(r["body"])) as object) }));
    const { version, date, first, text } = line;
    await put(notesKey(title, version), { version, date, first, text, changes });
  }
  const redirects = await sql`SELECT r.address, f.address AS now FROM gc_redirects r
    JOIN gc_public_files f ON f.title = r.title AND f.record_id = r.record_id AND f.live AND f.language = 'en'
    WHERE r.title = ${title}`;
  const list = await privatePack<WebList>(String(newest["web_pack"]));
  await put(
    releasesKey(title),
    releases.map((r) => r.line),
  );
  const live: LiveFile = {
    version: releases[0]!.line.version,
    date: releases[0]!.line.date,
    languages: list.languages,
    index: list.index,
    pack: String(newest["public_pack"]),
    redirects: Object.fromEntries(redirects.map((r) => [String(r["address"]), String(r["now"])])),
  };
  await put(liveKey(title), live);
}

const gamePublic = new Hono();

/* ---------- Staff ---------- */

type Packs = { webPack: string; publicPack: string };

const packsOf = async (sql: Sql, title: string, id: string): Promise<Packs> => {
  const rows = /^[1-9]\d{0,8}$/.test(id)
    ? await sql`SELECT web_pack, public_pack FROM gc_releases WHERE title = ${title} AND id = ${id}::text::int`
    : [];
  const row = rows[0];
  if (!row) return refuse(404, "not_found", "There is no such release.");
  return { webPack: String(row["web_pack"]), publicPack: String(row["public_pack"]) };
};

/** POST releases/:id/files: copies some of its public files. Call it again until none are `left`, then the release can go live. */
gamePublic.post("/game-content/:title/releases/:id/files", (c) =>
  handle(c, "release", async ({ sql, title }) => ({
    left: await copyFiles(sql, title, await packsOf(sql, title, c.req.param("id") ?? "")),
  })),
);

/** PUT releases/:id/notes: body { text: { <language> }, leave_out: [<record>] }. Only until it is approved. */
gamePublic.put("/game-content/:title/releases/:id/notes", (c) =>
  handle(c, "read", async ({ sql, title, rights }) => {
    if (!rights.has("release") && !rights.has("approve")) {
      return refuse(403, "forbidden", "You don't have permission to do this.");
    }
    const id = c.req.param("id") ?? "";
    await packsOf(sql, title, id);
    const notes = notesIn(await jsonBody(c));
    if (typeof notes === "string") return invalid(notes);
    const done =
      await sql`UPDATE gc_releases SET notes = ${JSON.stringify(notes)} WHERE title = ${title} AND id = ${id}::text::int
        AND status = 'candidate' RETURNING 1`;
    if (!done[0]) refuse(409, "conflict", "The patch notes were approved with the release.");
    return notes;
  }),
);

/**
 * POST public: body { version }, typed as a confirmation. Opens the wiki with the live release. When it is open already, it
 * writes everything it shows again, which is also the last step after restoring a backup.
 */
gamePublic.post("/game-content/:title/public", (c) =>
  handle(c, "release", async (call: Call) => {
    const { sql, title, userId } = call;
    const body = await jsonBody(c);
    await sql.begin(async (begun) => {
      const tx = begun as unknown as Sql;
      await lock(tx, title);
      const rows =
        await tx`SELECT g.id::text AS id, g.version, g.web_pack, g.public_pack FROM gc_channels h
        JOIN gc_releases g ON g.id = h.release_id WHERE h.title = ${title} AND h.channel = 'live'`;
      const live = rows[0];
      if (!live) return refuse(409, "conflict", "Nothing is live yet.");
      if (body["version"] !== live["version"]) {
        invalid(`version: type ${String(live["version"])} to confirm`);
      }
      const packs = { webPack: String(live["web_pack"]), publicPack: String(live["public_pack"]) };
      await pointTo(tx, title, packs);
      return tx`INSERT INTO gc_public (title, release_id, opened_by)
        VALUES (${title}, ${Number(live["id"])}::int, ${userId}::text::uuid) ON CONFLICT DO NOTHING`;
    });
    await writePublic(sql, title, true);
    return { opened: true };
  }),
);

/** DELETE public: closes the wiki. Opening it again starts a new history. */
gamePublic.delete("/game-content/:title/public", (c) =>
  handle(c, "release", async ({ sql, title }) => {
    await workerEnv.BLOB.delete([liveKey(title), releasesKey(title)]);
    await sql`DELETE FROM gc_public WHERE title = ${title}`;
    return { opened: false };
  }),
);

/** GET suggestions?status=&skip=: what players suggest, oldest first. */
gamePublic.get("/game-content/:title/suggestions", (c) =>
  handle(c, "read", async ({ sql, title, rights }) => {
    const status = c.req.query("status") ?? "new";
    const skip = Number(c.req.query("skip") ?? 0);
    if (!Number.isSafeInteger(skip) || skip < 0) return invalid("skip: not a whole number");
    const rows = await sql`SELECT s.id::text AS id, s.record_id::text AS record, r.key,
        COALESCE((SELECT f.name FROM gc_public_files f WHERE f.title = s.title AND f.record_id = s.record_id AND f.live
          AND f.language = 'en' LIMIT 1), r.key) AS name,
        s.version, s.language, s.part, s.seen, s.text, s.status, s.reason, s.released_in, s.created_at,
        d.key AS draft, u.name AS player, e.name AS decided_by
      FROM gc_suggestions s JOIN gc_records r ON r.id = s.record_id LEFT JOIN gc_records d ON d.id = s.draft_id
      LEFT JOIN users u ON u.id = s.user_id AND u.deleted_at IS NULL LEFT JOIN employees e ON e.id = s.decided_by
      WHERE s.title = ${title} AND s.status = ${status} ORDER BY s.created_at, s.id LIMIT ${PAGE} OFFSET ${skip}`;
    const counts =
      await sql`SELECT status, COUNT(*)::int AS count FROM gc_suggestions WHERE title = ${title} GROUP BY status`;
    return {
      can_decide: rights.has("edit"),
      counts: Object.fromEntries(counts.map((r) => [String(r["status"]), r["count"]])),
      suggestions: rows,
      next: rows.length === PAGE ? skip + PAGE : null,
    };
  }),
);

/**
 * POST suggestions/:id: body { status, reason, draft }. A declined one needs a reason, which the player reads. An accepted one
 * needs the key of the record whose draft has the fix, and is released with that draft.
 */
gamePublic.post("/game-content/:title/suggestions/:id", (c) =>
  handle(c, "edit", async ({ sql, title, userId }) => {
    const id = c.req.param("id") ?? "";
    const { status, reason, draft } = await jsonBody(c);
    const rows = UUID.test(id)
      ? await sql`SELECT status FROM gc_suggestions WHERE title = ${title} AND id = ${id}::text::uuid`
      : [];
    if (!rows[0]) return refuse(404, "not_found", "There is no such suggestion.");
    const was = String(rows[0]["status"]);
    if (typeof status !== "string" || !SUGGESTION_STEPS[was]?.includes(status)) {
      return refuse(409, "conflict", "That can't follow what it is now. Load the list again.");
    }
    const why = typeof reason === "string" ? reason.trim() : "";
    if (status === "declined" && (why === "" || why.length > TEXT_MAX)) {
      return invalid("reason: say why, for the player");
    }
    let record: string | null = null;
    if (status === "accepted") {
      const found =
        await sql`SELECT r.id::text AS id FROM gc_records r JOIN gc_drafts d ON d.record_id = r.id
        WHERE r.title = ${title} AND r.key = ${String(draft)} AND d.body IS NOT NULL`;
      if (!found[0]) return refuse(409, "no_draft", "Make the change in a draft first.");
      record = String(found[0]["id"]);
    }
    const done =
      await sql`UPDATE gc_suggestions SET status = ${status}, reason = ${status === "declined" ? why : null},
        draft_id = ${record}::text::uuid, decided_by = ${userId}::text::uuid, decided_at = now()
      WHERE id = ${id}::text::uuid AND status = ${was} RETURNING 1`;
    if (!done[0]) return refuse(409, "conflict", "Someone else just decided. Load the list again.");
    return { status };
  }),
);

/* ---------- Everyone ---------- */

const NO_STORE = { "Cache-Control": "no-store" };
const notFound = (): Response =>
  Response.json(
    { error: "not_found", message: "There is no such page." },
    { status: 404, headers: NO_STORE },
  );
/** Pages may lag behind a release by a minute. */
const shown = (value: unknown): Response =>
  Response.json(value, { headers: { "Cache-Control": "public, max-age=60" } });

async function readPublic<T>(key: string): Promise<T | null> {
  const object = await workerEnv.BLOB.get(key);
  return object === null ? null : object.json<T>();
}

/** What is live, or null while the wiki is closed. */
const liveOf = async (title: string): Promise<LiveFile | null> =>
  isTitleSlug(title) ? readPublic<LiveFile>(liveKey(title)) : null;

type WikiIndex = { types: { address: string; file: string }[] };
type WikiList = { records: { address: string; file: string }[] };

/** The index, a list or a page in the language that was asked for, or in English. */
async function wikiFile(
  title: string,
  live: LiveFile,
  asked: string | undefined,
  list?: string,
  page?: string,
): Promise<unknown> {
  const language = asked && Object.hasOwn(live.index, asked) ? asked : "en";
  const index = await readPublic<WikiIndex>(fileKey(title, live.index[language]!));
  if (list === undefined || !index) return index;
  const type = index.types.find((t) => t.address === list);
  if (!type) return null;
  const records = await readPublic<WikiList>(fileKey(title, type.file));
  if (page === undefined || !records) return records;
  const row = records.records.find((r) => r.address === `${list}/${page}`);
  return row ? readPublic(fileKey(title, row.file)) : null;
}

gamePublic.get("/game/:title", async (c) => {
  const title = c.req.param("title") ?? "";
  const live = await liveOf(title);
  if (!live) return notFound();
  const index = (await wikiFile(title, live, c.req.query("language"))) as object | null;
  const { version, date, languages } = live;
  return index ? shown({ version, date, languages, ...index }) : notFound();
});

gamePublic.get("/game/:title/wiki/:list", async (c) => {
  const title = c.req.param("title") ?? "";
  const live = await liveOf(title);
  if (!live) return notFound();
  const list = await wikiFile(title, live, c.req.query("language"), c.req.param("list"));
  return list ? shown(list) : notFound();
});

gamePublic.get("/game/:title/wiki/:list/:page", async (c) => {
  const title = c.req.param("title") ?? "";
  const live = await liveOf(title);
  if (!live) return notFound();
  const [list, name] = [c.req.param("list") ?? "", c.req.param("page") ?? ""];
  const page = (await wikiFile(title, live, c.req.query("language"), list, name)) as {
    id: string;
  } | null;
  if (!page) {
    const address = `${list}/${name}`;
    const moved = Object.hasOwn(live.redirects, address) ? live.redirects[address] : undefined;
    return moved === undefined ? notFound() : shown({ moved });
  }
  const releases = (await readPublic<ReleaseLine[]>(releasesKey(title))) ?? [];
  const history = releases
    .filter((r) => r.records.includes(page.id))
    .map(({ version, date }) => ({ version, date }));
  return shown({ version: live.version, page, history });
});

gamePublic.get("/game/:title/releases", async (c) => {
  const title = c.req.param("title") ?? "";
  const releases = (await liveOf(title)) && (await readPublic<ReleaseLine[]>(releasesKey(title)));
  if (!releases) return notFound();
  return shown({
    releases: releases.map(({ records, ...line }) => ({ ...line, records: records.length })),
  });
});

gamePublic.get("/game/:title/releases/:version", async (c) => {
  const [title, version] = [c.req.param("title") ?? "", c.req.param("version") ?? ""];
  const known = (await liveOf(title)) && (await readPublic<ReleaseLine[]>(releasesKey(title)));
  if (!known?.some((r) => r.version === version)) return notFound();
  const notes = await readPublic(notesKey(title, version));
  return notes ? shown(notes) : notFound();
});

gamePublic.get("/game/:title/search", async (c) => {
  const title = c.req.param("title") ?? "";
  const live = await liveOf(title);
  if (!live) return notFound();
  const query = searchQuery(c.req.query("q") ?? "");
  if (query === null) return shown({ results: [] });
  const asked = c.req.query("language") ?? "en";
  const language = live.languages.includes(asked) ? asked : "en";
  const sql = getSql();
  try {
    const results = await sql`SELECT name, label, address, intro
      FROM gc_public_files, to_tsquery('simple', ${query}) q
      WHERE title = ${title} AND language = ${language} AND live AND search @@ q
      ORDER BY ts_rank(search, q) DESC, name LIMIT 50`;
    return shown({ results });
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
});

/** Files named by their hash never change. */
const FOREVER = "public, max-age=31536000, immutable";

gamePublic.get("/game/:title/images/:hash", async (c) => {
  const [title, hash] = [c.req.param("title") ?? "", c.req.param("hash") ?? ""];
  if (!HASH.test(hash) || !(await liveOf(title))) return notFound();
  const image = await workerEnv.BLOB.get(imageKey(title, hash));
  if (image === null) return notFound();
  return new Response(image.body, {
    headers: {
      "Content-Type": image.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": FOREVER,
      "X-Content-Type-Options": "nosniff",
    },
  });
});

gamePublic.get("/game/:title/pack", async (c) => {
  const title = c.req.param("title") ?? "";
  const live = await liveOf(title);
  if (!live) return notFound();
  const etag = `"${live.pack}"`;
  const headers = {
    ETag: etag,
    "Cache-Control": "public, max-age=60",
    "Content-Type": "application/json",
    "X-Game-Version": live.version,
  };
  if (c.req.header("If-None-Match") === etag) return new Response(null, { status: 304, headers });
  const pack = await workerEnv.BLOB.get(fileKey(title, live.pack));
  return pack === null ? notFound() : new Response(pack.body, { headers });
});

/** Runs a handler for the player: by the companion's token, or the website's cookie. The website shows its own words for each error code. */
async function asPlayer(
  c: Context,
  run: (sql: Sql, title: string, userId: string) => Promise<unknown>,
): Promise<Response> {
  const title = c.req.param("title") ?? "";
  const sql = getSql();
  try {
    if (!(await liveOf(title))) return notFound();
    if (c.req.header("Authorization")) {
      const player = await playerOf(c, sql);
      if (!player) return refuse(401, "unauthorized", "Sign in to continue.");
      return Response.json(await run(sql, title, player.id), { headers: NO_STORE });
    }
    const session = await getSession(c.req.raw, getAuth0Config(ambientEnv())).catch(() => null);
    if (!session?.email) return refuse(401, "unauthorized", "Sign in to continue.");
    const db = getDb();
    const user = await provisionUser(db, { sub: session.userId, email: session.email }).finally(
      () => db.$client.end({ timeout: 5 }).catch(() => undefined),
    );
    if (user.banned || user.deletedAt) {
      return refuse(403, "forbidden", "This account can't suggest changes.");
    }
    return Response.json(await run(sql, title, user.id), { headers: NO_STORE });
  } catch (err) {
    if (err instanceof Refusal) {
      return Response.json(
        { error: err.code, message: err.message },
        { status: err.status, headers: NO_STORE },
      );
    }
    console.error("game suggestion failed", err);
    return Response.json(
      { error: "server_error", message: "Something went wrong. Try again in a moment." },
      { status: 500, headers: NO_STORE },
    );
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

gamePublic.get("/game/:title/suggestions", (c) =>
  asPlayer(c, async (sql, title, userId) => ({
    suggestions:
      await sql`SELECT s.id::text AS id, f.name, f.address, s.part, s.text, s.status, s.reason, s.released_in,
        s.created_at
      FROM gc_suggestions s LEFT JOIN gc_public_files f ON f.title = s.title AND f.record_id = s.record_id AND f.live
        AND f.language = 'en'
      WHERE s.title = ${title} AND s.user_id = ${userId}::text::uuid ORDER BY s.created_at DESC LIMIT 100`,
  })),
);

/** POST suggestions: body { record, version, language, part, seen, text }. */
gamePublic.post("/game/:title/suggestions", (c) =>
  asPlayer(c, async (sql, title, userId) => {
    // Another site must not be able to send this with the cookie.
    if (!c.req.header("Authorization") && c.req.header("Origin") !== new URL(c.req.url).origin) {
      return refuse(403, "forbidden", "Send it from the wiki.");
    }
    const body = await jsonBody(c);
    const words = (name: string): string | null => {
      const value = body[name];
      return typeof value === "string" && value.trim() !== ""
        ? value.trim().slice(0, TEXT_MAX)
        : null;
    };
    const { record } = body;
    const [text, version, language] = [words("text"), words("version"), words("language")];
    if (text === null) return invalid("text: say what is wrong");
    if (typeof record !== "string" || !UUID.test(record)) return invalid("record: not an id");
    const known = await sql`SELECT
        EXISTS (SELECT 1 FROM gc_public_files WHERE title = ${title} AND record_id = ${record}::text::uuid AND live) AS page,
        EXISTS (SELECT 1 FROM gc_releases g JOIN gc_public p ON p.title = g.title JOIN gc_releases o ON o.id = p.release_id
          WHERE g.title = ${title} AND g.version = ${version} AND g.position >= o.position) AS version,
        (SELECT COUNT(*)::int FROM gc_suggestions
          WHERE user_id = ${userId}::text::uuid AND created_at > now() - interval '1 day') AS today`;
    if (known[0]!["page"] !== true) return refuse(404, "not_found", "There is no such page.");
    if (
      known[0]!["version"] !== true ||
      language === null ||
      !/^[a-z]{2}(-[A-Z]{2})?$/.test(language)
    ) {
      return invalid("version: load the page again");
    }
    if (Number(known[0]!["today"]) >= SUGGESTIONS_A_DAY) {
      return refuse(429, "too_many", "That's enough for today. Come back tomorrow.");
    }
    const rows =
      await sql`INSERT INTO gc_suggestions (title, user_id, record_id, version, language, part, seen, text)
      VALUES (${title}, ${userId}::text::uuid, ${record}::text::uuid, ${version}, ${language}, ${words("part")},
        ${words("seen")}, ${text}) RETURNING id::text AS id`;
    return { id: rows[0]!["id"] };
  }),
);

export default gamePublic;
