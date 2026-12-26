/**
 * What players publish from Rimelight Companion: Tale C decks and guides (both are "builds" here), votes, followers, authors and
 * reports, and the staff's side of it.
 *
 *   GET  /game/:title/builds                ?kind=&tale=&hero=&tag=&q=&author=&sort=&skip=   what everyone can see
 *   POST /game/:title/builds                publish one
 *   GET  /game/:title/builds/:address       ?language= adds the cards' names, for the website
 *   PUT, DELETE /game/:title/builds/:address    PUT with `seen`: the owner of a copy has looked at its original
 *   PUT, DELETE /game/:title/builds/:address/vote, /follow
 *   POST /game/:title/builds/:address/report
 *   GET, PUT /game/:title/pictures/:hash    a picture for a guide, named by the hash of its bytes
 *   GET  /game/:title/mine                  the player's own, what they follow, and whom
 *   GET  /game/:title/authors/:name
 *   PUT, DELETE /game/:title/authors/:name/follow, /block
 * Staff:
 *   GET  /game-content/:title/builds        ?view=&q=   view: reported, everyone, featured or removed
 *   GET  /game-content/:title/player-pictures/:hash
 *   POST /game-content/:title/builds/:address/decide    { action, reason, block }
 */
import { type Context, Hono } from "hono";
import { env as workerEnv } from "cloudflare:workers";
import { isTitleSlug } from "#api/titles.ts";
import { HASH, imageType } from "./game-content-logic.ts";
import { handle, invalid, isUnique, jsonBody, refuse, type Sql } from "./game-content.ts";
import { answer, asPlayer, type Player, playerOf } from "./player.ts";
import {
  ADDRESS,
  type Build,
  type Guide,
  type GuideBlock,
  isPlayerName,
  mentionsOf,
  newAddress,
  oneLine,
  plainGuide,
  readBuild,
  readGuide,
  REPORT_KINDS,
  TAGS,
  TOPICS,
} from "./player-builds-logic.ts";

const PAGE = 30;
const BUILDS_A_DAY = 30;
const REPORTS_A_DAY = 20;
const TEXT_MAX = 1000;
const PICTURE_MAX = 2 * 1024 * 1024;
const PICTURES_A_DAY = 100;

const titleOf = (c: Context): string => {
  const title = c.req.param("title") ?? "";
  return isTitleSlug(title) ? title : refuse(404, "not_found", "There is no such game.");
};
/** A deck as `original_seen` keeps it. */
const seen = (
  sql: Sql,
) => sql`jsonb_build_object('revision', o.revision, 'name', o.name, 'hero', o.body->'hero',
  'cards', o.body->'cards', 'notes', o.body->'notes')`;
const noBuild = () => refuse(404, "not_found", "There is no such build.");
const noAuthor = () => refuse(404, "not_found", "There is no such author.");

/** The columns of a build as the app reads it, with the author's public name and the counts. */
const columns = (sql: Sql, me: string | null) => sql`
  b.address, b.kind, b.name, b.body->>'hero' AS hero, b.body->'cards' AS cards,
  b.body->>'tale' AS tale, b.body->>'summary' AS summary, b.tags, b.version, b.visibility, b.revision,
  b.featured_at IS NOT NULL AS featured, b.removed_at IS NOT NULL AS removed,
  CASE WHEN b.owner_id = ${me}::text::uuid THEN b.removed_reason END AS removed_reason,
  b.created_at, b.updated_at, p.name AS author, o.address AS original,
  COALESCE(b.owner_id = ${me}::text::uuid, false) AS mine,
  (SELECT COUNT(*)::int FROM player_build_marks m WHERE m.build_id = b.id AND m.mark = 'vote') AS votes,
  (SELECT COUNT(*)::int FROM player_build_marks m WHERE m.build_id = b.id AND m.mark = 'follow') AS followers,
  ARRAY(SELECT m.mark FROM player_build_marks m WHERE m.build_id = b.id AND m.user_id = ${me}::text::uuid) AS marks`;
const source = (sql: Sql) => sql`
  player_builds b LEFT JOIN player_profiles p ON p.user_id = b.owner_id
  LEFT JOIN player_builds o ON o.id = b.original_id AND o.visibility <> 'me' AND o.removed_at IS NULL`;
/** Not removed, and not from an account that can't be used. A build whose author left has no owner, and stays. */
const standing = (sql: Sql) => sql`b.removed_at IS NULL AND NOT EXISTS (SELECT 1 FROM users u
  WHERE u.id = b.owner_id AND (u.banned OR u.deleted_at IS NOT NULL))`;

type Row = Record<string, unknown>;

/** The build with this address, if this player may see it. */
async function buildAt(sql: Sql, title: string, c: Context, me: string | null): Promise<Row> {
  const address = c.req.param("address") ?? "";
  if (!ADDRESS.test(address)) return noBuild();
  const rows =
    await sql`SELECT b.id::text AS id, b.owner_id::text AS owner_id, b.body->>'notes' AS notes, b.body->'blocks' AS blocks,
      CASE WHEN b.owner_id = ${me}::text::uuid THEN b.original_seen END AS original_seen, ${columns(sql, me)}
    FROM ${source(sql)}
    WHERE b.title = ${title} AND b.address = ${address}
      AND (b.owner_id = ${me}::text::uuid OR (b.visibility <> 'me' AND ${standing(sql)}))`;
  return rows[0] ?? noBuild();
}

const shown = ({ id: _id, owner_id: _owner, ...build }: Row): Row => build;

/** A player who may publish: with a public name, and not stopped by staff. */
function publisher(player: Player): void {
  if (player.name === null) refuse(409, "no_name", "Pick your public name first.");
  if (player.blocked) refuse(403, "blocked", "You can't publish any more.");
}

/** The ids of the game's things in a deck or a guide. */
const idsIn = (body: (Build | Guide)["body"]): string[] =>
  "blocks" in body
    ? mentionsOf(body.blocks)
    : [...Object.keys(body.cards), ...(body.hero ? [body.hero] : [])];

/** Checks what was sent against the game's own releases and pages, and a guide's decks and pictures. */
async function checked(sql: Sql, title: string, kind: unknown, body: Row): Promise<Build | Guide> {
  if (kind !== "deck" && kind !== "guide") return invalid("kind: unknown");
  const build = kind === "deck" ? readBuild(body) : readGuide(body);
  if (typeof build === "string") return invalid(build);
  const ids = idsIn(build.body);
  const known = await sql`SELECT
      EXISTS (SELECT 1 FROM gc_releases g JOIN gc_public p ON p.title = g.title JOIN gc_releases o ON o.id = p.release_id
        WHERE g.title = ${title} AND g.version = ${build.version} AND g.position >= o.position) AS version,
      (SELECT COUNT(*)::int FROM jsonb_array_elements_text(${JSON.stringify(ids)}::text::jsonb) x(id)
        WHERE NOT EXISTS (SELECT 1 FROM gc_public_files f WHERE f.title = ${title} AND f.record_id = x.id::uuid)) AS missing`;
  if (known[0]!["version"] !== true) return invalid("version: not a release of the game");
  if (Number(known[0]!["missing"]) > 0) return invalid("cards: not in the game");
  if ("blocks" in build.body) {
    const blocks = JSON.stringify(build.body.blocks);
    const lost =
      await sql`SELECT x.b->>'type' AS type FROM jsonb_array_elements(${blocks}::text::jsonb) x(b)
      WHERE (x.b->>'type' = 'picture' AND NOT EXISTS (SELECT 1 FROM player_pictures p WHERE p.hash = x.b->>'picture'))
        OR (x.b->>'type' = 'deck' AND NOT EXISTS (SELECT 1 FROM player_builds b WHERE b.title = ${title}
          AND b.kind = 'deck' AND b.address = x.b->>'address' AND b.visibility <> 'me' AND b.removed_at IS NULL))
      LIMIT 1`;
    if (lost[0]) return refuse(409, `missing_${String(lost[0]["type"])}`, "Part of it isn't here.");
  }
  return build;
}

const builds = new Hono();

/* ---------- Everyone ---------- */

const SORTS = ["new", "votes", "followers"];

builds.get("/game/:title/builds", (c) =>
  answer(async (sql) => {
    const title = titleOf(c);
    const me = (await playerOf(c, sql))?.id ?? null;
    const asked = (name: string) => c.req.query(name) || null;
    const sort = asked("sort") ?? "new";
    if (!SORTS.includes(sort)) return invalid("sort: unknown");
    const skip = Math.min(Math.max(Math.trunc(Number(asked("skip") ?? 0)) || 0, 0), 3000);
    const words = asked("q") ? oneLine(asked("q")!).slice(0, 60) : null;
    const topics = asked("kind") === "guide";
    const pattern = words === null ? null : `%${words.replace(/[\\%_]/g, "\\$&")}%`;
    const rows = await sql`SELECT * FROM (
        SELECT ${columns(sql, me)} FROM ${source(sql)}
        WHERE b.title = ${title} AND b.visibility = 'everyone' AND ${standing(sql)}
          AND (${asked("kind")}::text IS NULL OR b.kind = ${asked("kind")})
          AND (${asked("tale")}::text IS NULL OR b.body->>'tale' = ${asked("tale")})
          AND (${asked("hero")}::text IS NULL OR b.body->>'hero' = ${asked("hero")})
          AND (${asked("tag")}::text IS NULL OR ${asked("tag")} = ANY (b.tags))
          AND (${asked("author")}::text IS NULL OR lower(p.name) = lower(${asked("author")}))
          AND (${pattern}::text IS NULL OR b.name ILIKE ${pattern} OR p.name ILIKE ${pattern}
            OR b.body->>'summary' ILIKE ${pattern})
          AND NOT EXISTS (SELECT 1 FROM player_author_marks a
            WHERE a.user_id = ${me}::text::uuid AND a.author_id = b.owner_id AND a.mark = 'block')
      ) x
      ORDER BY x.featured DESC,
        CASE ${sort} WHEN 'votes' THEN x.votes WHEN 'followers' THEN x.followers ELSE 0 END DESC,
        x.updated_at DESC, x.address
      LIMIT ${PAGE + 1} OFFSET ${skip}`;
    return { builds: rows.slice(0, PAGE), more: rows.length > PAGE, tags: topics ? TOPICS : TAGS };
  }),
);

builds.get("/game/:title/builds/:address", (c) =>
  answer(async (sql) => {
    const title = titleOf(c);
    const build = await buildAt(sql, title, c, (await playerOf(c, sql))?.id ?? null);
    const language = c.req.query("language");
    if (!language) return shown(build);
    const ids =
      build["kind"] === "guide"
        ? mentionsOf(build["blocks"] as GuideBlock[])
        : [...Object.keys(build["cards"] as Row), ...(build["hero"] ? [build["hero"]] : [])];
    // In English where the wiki doesn't have the language that was asked for.
    const pages =
      await sql`SELECT DISTINCT ON (f.record_id) f.record_id::text AS id, f.name, f.address, f.label
      FROM jsonb_array_elements_text(${JSON.stringify(ids)}::text::jsonb) x(id)
      JOIN gc_public_files f ON f.title = ${title} AND f.record_id = x.id::uuid AND f.live
        AND f.language IN (${language}, 'en')
      ORDER BY f.record_id, f.language = ${language} DESC`;
    return { ...shown(build), pages };
  }),
);

builds.get("/game/:title/authors/:name", (c) =>
  answer(async (sql) => {
    titleOf(c);
    const name = c.req.param("name") ?? "";
    const me = (await playerOf(c, sql))?.id ?? null;
    const rows = await sql`SELECT p.name, p.about, p.created_at,
        (SELECT COUNT(*)::int FROM player_author_marks a WHERE a.author_id = p.user_id AND a.mark = 'follow') AS followers,
        (SELECT a.mark FROM player_author_marks a WHERE a.author_id = p.user_id AND a.user_id = ${me}::text::uuid) AS mark,
        COALESCE(p.user_id = ${me}::text::uuid, false) AS mine
      FROM player_profiles p JOIN users u ON u.id = p.user_id
      WHERE lower(p.name) = lower(${name}) AND NOT u.banned AND u.deleted_at IS NULL`;
    return rows[0] ?? noAuthor();
  }),
);

/* ---------- The signed-in player ---------- */

builds.get("/game/:title/mine", (c) =>
  asPlayer(c, async (sql, me) => {
    const title = titleOf(c);
    const own =
      await sql`SELECT b.body->>'notes' AS notes, ${columns(sql, me.id)} FROM ${source(sql)}
      WHERE b.title = ${title} AND b.owner_id = ${me.id}::text::uuid ORDER BY b.updated_at DESC LIMIT 500`;
    const following = await sql`SELECT ${columns(sql, me.id)} FROM ${source(sql)}
      WHERE b.title = ${title} AND b.visibility <> 'me' AND ${standing(sql)}
        AND (EXISTS (SELECT 1 FROM player_build_marks m
            WHERE m.build_id = b.id AND m.mark = 'follow' AND m.user_id = ${me.id}::text::uuid)
          OR (b.visibility = 'everyone' AND EXISTS (SELECT 1 FROM player_author_marks a
            WHERE a.author_id = b.owner_id AND a.mark = 'follow' AND a.user_id = ${me.id}::text::uuid)))
      ORDER BY b.updated_at DESC LIMIT 200`;
    const authors = await sql`SELECT p.name, a.mark FROM player_author_marks a
      JOIN player_profiles p ON p.user_id = a.author_id
      WHERE a.user_id = ${me.id}::text::uuid ORDER BY lower(p.name) LIMIT 500`;
    return { builds: own, following, authors };
  }),
);

builds.post("/game/:title/builds", (c) =>
  asPlayer(c, async (sql, me) => {
    const title = titleOf(c);
    publisher(me);
    const body = await jsonBody(c);
    const build = await checked(sql, title, body["kind"], body);
    const today = await sql`SELECT COUNT(*)::int AS count FROM player_builds
      WHERE owner_id = ${me.id}::text::uuid AND created_at > now() - interval '1 day'`;
    if (Number(today[0]!["count"]) >= BUILDS_A_DAY) {
      return refuse(429, "too_many", "That's enough for today. Come back tomorrow.");
    }
    const original =
      body["kind"] === "deck" && typeof body["original"] === "string" ? body["original"] : null;
    for (let attempt = 0; ; attempt++) {
      const address = newAddress((count) => crypto.getRandomValues(new Uint8Array(count)));
      try {
        await sql`INSERT INTO player_builds (title, kind, address, owner_id, name, body, tags, version, visibility, original_id, original_seen)
          VALUES (${title}, ${String(body["kind"])}, ${address}, ${me.id}::text::uuid, ${build.name},
            ${JSON.stringify(build.body)}::text::jsonb,
            ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(build.tags)}::text::jsonb)),
            ${build.version}, ${build.visibility},
            (SELECT id FROM player_builds WHERE title = ${title} AND address = ${original}
              AND (visibility <> 'me' AND removed_at IS NULL)),
            (SELECT ${seen(sql)} FROM player_builds o WHERE o.title = ${title} AND o.address = ${original}
              AND (o.visibility <> 'me' AND o.removed_at IS NULL)))`;
        return { address, revision: 1 };
      } catch (err) {
        if (attempt >= 3 || !isUnique(err, "player_builds_address_key")) throw err;
      }
    }
  }),
);

/** The player's own build, which staff hasn't removed. */
async function own(sql: Sql, title: string, c: Context, me: Player): Promise<Row> {
  const build = await buildAt(sql, title, c, me.id);
  if (build["mine"] !== true) return refuse(403, "forbidden", "This isn't yours.");
  return build;
}

builds.put("/game/:title/builds/:address", (c) =>
  asPlayer(c, async (sql, me) => {
    const title = titleOf(c);
    publisher(me);
    const was = await own(sql, title, c, me);
    if (was["removed"] === true) return refuse(403, "removed", "Staff removed this one.");
    const body = await jsonBody(c);
    const build = await checked(sql, title, was["kind"], body);
    const rows = await sql`UPDATE player_builds SET name = ${build.name},
        body = ${JSON.stringify(build.body)}::text::jsonb,
        tags = ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(build.tags)}::text::jsonb)),
        version = ${build.version}, visibility = ${build.visibility}, revision = revision + 1, updated_at = now(),
        original_seen = COALESCE((SELECT ${seen(sql)} FROM player_builds o WHERE ${body["seen"] === true}
          AND o.id = player_builds.original_id AND o.visibility <> 'me' AND o.removed_at IS NULL), original_seen)
      WHERE id = ${String(was["id"])}::text::uuid AND removed_at IS NULL RETURNING address, revision`;
    return rows[0] ?? refuse(403, "removed", "Staff removed this one.");
  }),
);

builds.delete("/game/:title/builds/:address", (c) =>
  asPlayer(c, async (sql, me) => {
    const was = await own(sql, titleOf(c), c, me);
    await sql`DELETE FROM player_builds WHERE id = ${String(was["id"])}::text::uuid`;
    return { ok: true };
  }),
);

for (const mark of ["vote", "follow"]) {
  const path = `/game/:title/builds/:address/${mark}`;
  builds.put(path, (c) =>
    asPlayer(c, async (sql, me) => {
      const build = await buildAt(sql, titleOf(c), c, me.id);
      if (build["mine"] === true) return refuse(409, "own", "This one is yours.");
      await sql`INSERT INTO player_build_marks (build_id, mark, user_id)
        VALUES (${String(build["id"])}::text::uuid, ${mark}, ${me.id}::text::uuid) ON CONFLICT DO NOTHING`;
      return { ok: true };
    }),
  );
  builds.delete(path, (c) =>
    asPlayer(c, async (sql, me) => {
      await sql`DELETE FROM player_build_marks m USING player_builds b
        WHERE b.id = m.build_id AND b.title = ${titleOf(c)} AND b.address = ${c.req.param("address") ?? ""}
          AND m.mark = ${mark} AND m.user_id = ${me.id}::text::uuid`;
      return { ok: true };
    }),
  );
}

builds.post("/game/:title/builds/:address/report", (c) =>
  asPlayer(c, async (sql, me) => {
    const build = await buildAt(sql, titleOf(c), c, me.id);
    if (build["mine"] === true) return refuse(409, "own", "This one is yours.");
    const { kind, text } = await jsonBody(c);
    if (!(REPORT_KINDS as readonly unknown[]).includes(kind)) return invalid("kind: unknown");
    if (typeof text !== "string" || text.length > TEXT_MAX) {
      return invalid(`text: at most ${TEXT_MAX} characters`);
    }
    const today = await sql`SELECT COUNT(*)::int AS count FROM player_reports
      WHERE user_id = ${me.id}::text::uuid AND created_at > now() - interval '1 day'`;
    if (Number(today[0]!["count"]) >= REPORTS_A_DAY) {
      return refuse(429, "too_many", "That's enough for today. Come back tomorrow.");
    }
    await sql`INSERT INTO player_reports (build_id, user_id, kind, text)
      VALUES (${String(build["id"])}::text::uuid, ${me.id}::text::uuid, ${String(kind)}, ${text.trim()})
      ON CONFLICT DO NOTHING`;
    return { ok: true };
  }),
);

/* ---------- Pictures ---------- */

const pictureKey = (hash: string): string => `player-pictures/${hash}`;
const uses = (sql: Sql, hash: string | null) => sql`b.kind = 'guide' AND b.body->'blocks' @>
  jsonb_build_array(jsonb_build_object('type', 'picture', 'picture', ${hash === null ? sql`p.hash` : sql`${hash}::text`}))`;

async function pictureAt(hash: string): Promise<Response> {
  const picture = await workerEnv.SPACE_BLOB.get(pictureKey(hash));
  if (picture === null) return refuse(404, "not_found", "There is no such picture.");
  return new Response(picture.body, {
    headers: {
      "Content-Type": picture.httpMetadata?.contentType ?? "application/octet-stream",
      // Not for long: staff can remove the guide it is in.
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** Deletes pictures that no guide has used for two days. */
async function sweep(sql: Sql): Promise<void> {
  const gone =
    await sql`DELETE FROM player_pictures WHERE hash IN (SELECT p.hash FROM player_pictures p
    WHERE p.sent_at < now() - interval '2 days' AND NOT EXISTS (SELECT 1 FROM player_builds b WHERE ${uses(sql, null)})
    LIMIT 50) RETURNING hash`;
  if (gone.length > 0) {
    await workerEnv.SPACE_BLOB.delete(gone.map((row) => pictureKey(String(row["hash"]))));
  }
}

builds.put("/game/:title/pictures/:hash", (c) =>
  asPlayer(c, async (sql, me) => {
    titleOf(c);
    publisher(me);
    const hash = c.req.param("hash");
    if (!HASH.test(hash)) return invalid("hash: not one");
    const tooLarge = () => refuse(413, "too_large", "A picture is at most 2 MB.");
    if (Number(c.req.header("Content-Length") ?? 0) > PICTURE_MAX) tooLarge();
    const bytes = await c.req.arrayBuffer();
    if (bytes.byteLength > PICTURE_MAX) tooLarge();
    const type = imageType(new Uint8Array(bytes));
    if (type === null) return invalid("picture: a PNG, JPEG or WebP");
    const today = await sql`SELECT COUNT(*)::int AS count FROM player_pictures
      WHERE user_id = ${me.id}::text::uuid AND sent_at > now() - interval '1 day' AND hash <> ${hash}`;
    if (Number(today[0]!["count"]) >= PICTURES_A_DAY) {
      return refuse(429, "too_many", "That's enough for today. Come back tomorrow.");
    }
    try {
      await workerEnv.SPACE_BLOB.put(pictureKey(hash), bytes, {
        sha256: hash,
        httpMetadata: { contentType: type },
      });
    } catch (err) {
      console.error("player picture refused", hash, err);
      return invalid("picture: it doesn't match its hash");
    }
    await sql`INSERT INTO player_pictures (hash, user_id, type) VALUES (${hash}, ${me.id}::text::uuid, ${type})
      ON CONFLICT (hash) DO UPDATE SET user_id = excluded.user_id, sent_at = now()`;
    await sweep(sql);
    return { ok: true };
  }),
);

/** A picture is there for whoever may see a guide that has it. */
builds.get("/game/:title/pictures/:hash", (c) =>
  answer(async (sql) => {
    const title = titleOf(c);
    const hash = c.req.param("hash");
    const me = (await playerOf(c, sql))?.id ?? null;
    const found = HASH.test(hash)
      ? await sql`SELECT 1 FROM player_builds b WHERE b.title = ${title} AND ${uses(sql, hash)}
          AND (b.owner_id = ${me}::text::uuid OR (b.visibility <> 'me' AND ${standing(sql)})) LIMIT 1`
      : [];
    if (found.length === 0) return refuse(404, "not_found", "There is no such picture.");
    return pictureAt(hash);
  }),
);

/** The account behind a public name. */
async function authorAt(sql: Sql, c: Context, me: Player): Promise<string> {
  const name = c.req.param("name") ?? "";
  const rows = isPlayerName(name)
    ? await sql`SELECT user_id::text AS id FROM player_profiles WHERE lower(name) = lower(${name})`
    : [];
  const id = rows[0] ? String(rows[0]["id"]) : noAuthor();
  return id === me.id ? refuse(409, "own", "This is you.") : id;
}

for (const mark of ["follow", "block"]) {
  const path = `/game/:title/authors/:name/${mark}`;
  builds.put(path, (c) =>
    asPlayer(c, async (sql, me) => {
      titleOf(c);
      const author = await authorAt(sql, c, me);
      await sql`INSERT INTO player_author_marks (user_id, author_id, mark)
        VALUES (${me.id}::text::uuid, ${author}::text::uuid, ${mark})
        ON CONFLICT (user_id, author_id) DO UPDATE SET mark = excluded.mark`;
      return { ok: true };
    }),
  );
  builds.delete(path, (c) =>
    asPlayer(c, async (sql, me) => {
      titleOf(c);
      const author = await authorAt(sql, c, me);
      await sql`DELETE FROM player_author_marks
        WHERE user_id = ${me.id}::text::uuid AND author_id = ${author}::text::uuid AND mark = ${mark}`;
      return { ok: true };
    }),
  );
}

/* ---------- Staff ---------- */

/** What a moderator reads and looks at. */
function textOf(body: Row): { notes: string; pictures: string[] } {
  if (!Array.isArray(body["blocks"]))
    return { notes: (body["notes"] as string | undefined) ?? "", pictures: [] };
  const blocks = body["blocks"] as GuideBlock[];
  const pictures = blocks.flatMap((block) => (block.type === "picture" ? [block.picture] : []));
  return { notes: plainGuide(body["summary"] as string, blocks), pictures };
}

builds.get("/game-content/:title/player-pictures/:hash", (c) =>
  handle(c, "moderate", async () => {
    const hash = c.req.param("hash");
    return HASH.test(hash)
      ? pictureAt(hash)
      : refuse(404, "not_found", "There is no such picture.");
  }),
);

const VIEWS = ["reported", "everyone", "featured", "removed"];

/**
 * The builds for the moderators. `reported` has those with reports that nobody has decided, the most reported first. A search
 * finds a name, an author or an address.
 */
builds.get("/game-content/:title/builds", (c) =>
  handle(c, "moderate", async ({ sql, title }) => {
    const view = c.req.query("view") ?? "reported";
    if (!VIEWS.includes(view)) return invalid("view: unknown");
    const words = oneLine(c.req.query("q") ?? "").slice(0, 60);
    const pattern = `%${words.replace(/[\\%_]/g, "\\$&")}%`;
    const rows =
      await sql`SELECT b.address, b.kind, b.name, b.body, b.version, b.visibility, b.updated_at,
        b.featured_at IS NOT NULL AS featured, b.removed_reason, p.name AS author, p.about,
        p.blocked_at IS NOT NULL AS blocked, r.reports
      FROM player_builds b LEFT JOIN player_profiles p ON p.user_id = b.owner_id
      CROSS JOIN LATERAL (SELECT COUNT(*)::int AS count, MIN(r.created_at) AS since,
          COALESCE(jsonb_agg(jsonb_build_object('kind', r.kind, 'text', r.text) ORDER BY r.created_at), '[]') AS reports
        FROM player_reports r WHERE r.build_id = b.id AND r.decided_at IS NULL) r
      WHERE b.title = ${title}
        AND CASE ${view}
          WHEN 'reported' THEN r.count > 0
          WHEN 'featured' THEN b.featured_at IS NOT NULL
          WHEN 'removed' THEN b.removed_at IS NOT NULL
          ELSE b.visibility = 'everyone' AND b.removed_at IS NULL END
        AND (${words} = '' OR b.name ILIKE ${pattern} OR p.name ILIKE ${pattern} OR b.address = lower(${words})
          OR b.body->>'summary' ILIKE ${pattern})
      ORDER BY CASE WHEN ${view} = 'reported' THEN r.count END DESC,
        CASE WHEN ${view} = 'reported' THEN r.since END, b.updated_at DESC
      LIMIT 200`;
    const counts =
      await sql`SELECT COUNT(DISTINCT r.build_id)::int AS reported FROM player_reports r
      JOIN player_builds b ON b.id = r.build_id WHERE b.title = ${title} AND r.decided_at IS NULL`;
    return {
      reported: counts[0]!["reported"],
      builds: rows.map(({ about, blocked, body, ...build }) => ({
        ...build,
        ...textOf(body as Row),
        about: about ?? "",
        blocked: blocked === true,
      })),
    };
  }),
);

const ACTIONS = ["keep", "remove", "restore", "feature", "unfeature"];

/**
 * POST decide: keep and remove close the open reports. Removing needs a reason, which the author reads, and `block` also stops
 * the author from publishing. The audit log has who did it (the middleware on /game-content).
 */
builds.post("/game-content/:title/builds/:address/decide", (c) =>
  handle(c, "moderate", async ({ sql, title, userId }) => {
    const { action, reason, block } = await jsonBody(c);
    if (typeof action !== "string" || !ACTIONS.includes(action)) return invalid("action: unknown");
    const why = typeof reason === "string" ? reason.trim() : "";
    if (action === "remove" && (why === "" || why.length > TEXT_MAX)) {
      return invalid("reason: say why, for the author");
    }
    return sql.begin(async (tx) => {
      const rows = await tx`SELECT id::text AS id, owner_id::text AS owner FROM player_builds
        WHERE title = ${title} AND address = ${c.req.param("address") ?? ""} FOR UPDATE`;
      const id = rows[0] ? String(rows[0]["id"]) : noBuild();
      if (action === "remove") {
        await tx`UPDATE player_builds SET removed_at = now(), removed_reason = ${why}, featured_at = NULL
          WHERE id = ${id}::text::uuid`;
        if (block === true) {
          await tx`UPDATE player_profiles SET blocked_at = COALESCE(blocked_at, now())
            WHERE user_id = ${rows[0]!["owner"] as string | null}::text::uuid`;
        }
      } else if (action === "restore") {
        await tx`UPDATE player_builds SET removed_at = NULL, removed_reason = NULL WHERE id = ${id}::text::uuid`;
        await tx`UPDATE player_profiles SET blocked_at = NULL
          WHERE user_id = ${rows[0]!["owner"] as string | null}::text::uuid`;
      } else if (action !== "keep") {
        await tx`UPDATE player_builds SET featured_at = CASE WHEN ${action} = 'feature' THEN now() END
          WHERE id = ${id}::text::uuid AND removed_at IS NULL`;
      }
      if (action === "keep" || action === "remove") {
        await tx`UPDATE player_reports SET decided_at = now(), decided_by = ${userId}::text::uuid, decision = ${action}
          WHERE build_id = ${id}::text::uuid AND decided_at IS NULL`;
      }
      return { ok: true };
    });
  }),
);

export default builds;
