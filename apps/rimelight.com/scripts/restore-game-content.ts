/**
 * Puts a full export made with `gtc backup` into an empty database: every table of it, then the packs through the site's API.
 * It refuses a database that already has content for the game.
 *
 * Usage: DATABASE_URL=<connection string> GTC_SERVER=<site> GTC_TOKEN=<Space session>
 *   vpx ./scripts/restore-game-content.ts <title-slug> <folder>
 */
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import postgres from "postgres";

const [title, folder] = process.argv.slice(2);
const {
  DATABASE_URL: url,
  GTC_SERVER: site = "https://rimelight.com",
  GTC_TOKEN: token,
} = process.env;
if (!title || !folder) {
  throw new Error("Usage: vpx ./scripts/restore-game-content.ts <title-slug> <folder>");
}
if (!url || !token) throw new Error("Set DATABASE_URL and GTC_TOKEN.");

/** Each table after the ones it points to. */
const TABLES = [
  "gc_types",
  "gc_records",
  "gc_drafts",
  "gc_revisions",
  "gc_type_sets",
  "gc_releases",
  "gc_release_items",
  "gc_live_items",
  "gc_channels",
  "gc_channel_history",
  "gc_dev_builds",
];
const COUNTED = ["gc_releases", "gc_channel_history", "gc_dev_builds"];
const BATCH = 200;

const sql = postgres(url, { prepare: false, max: 1, onnotice: () => undefined });
try {
  await sql.begin(async (tx) => {
    const found =
      await tx`SELECT 1 FROM gc_records WHERE title = ${title} UNION ALL SELECT 1 FROM gc_types WHERE title = ${title} LIMIT 1`;
    if (found[0]) throw new Error("This database already has content for the game.");
    for (const table of TABLES) {
      const rows = JSON.parse(readFileSync(join(folder, `${table}.json`), "utf8")) as unknown[];
      for (let i = 0; i < rows.length; i += BATCH) {
        const part = JSON.stringify(rows.slice(i, i + BATCH));
        await tx`INSERT INTO ${tx(table)}
          SELECT * FROM jsonb_populate_recordset(NULL::${tx(table)}, ${part}::text::jsonb)`;
      }
      console.log(`${table}: ${rows.length} rows`);
    }
    for (const table of COUNTED) {
      await tx`SELECT setval(pg_get_serial_sequence(${table}, 'id'),
        (SELECT COALESCE(MAX(id), 0) + 1 FROM ${tx(table)}), false)`;
    }
  });
} finally {
  await sql.end();
}

const packs = readdirSync(join(folder, "packs"));
for (const file of packs) {
  const hash = basename(file, ".json");
  const answer = await fetch(`${site}/v1/game-content/${title}/packs/${hash}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: readFileSync(join(folder, "packs", file)),
  });
  if (!answer.ok) throw new Error(`pack ${hash}: ${answer.status} ${await answer.text()}`);
}
console.log(`packs: ${packs.length}`);
