/**
 * Runs the website on this computer with its own database and storage, so nothing reaches the live ones. Signs in as a local
 * admin: the session is in .cache/local-copy/session, for GTC_TOKEN and Space's RIMELIGHT_SESSION.
 *
 * Usage: pnpm local [--reset]. --reset starts again with an empty database, which is needed after a schema change.
 */
import { execSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import postgres from "postgres";

const FOLDER = join(import.meta.dirname, "..", ".cache", "local-copy");
const DATABASE = join(FOLDER, "database");
const DATABASE_PORT = 5434;
const DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${DATABASE_PORT}/postgres?sslmode=disable`;
/** The game's test environment: the same tables, for player state only. */
const TEST_DATABASE_URL = DATABASE_URL.replace("/postgres?", "/game_test?");
const PORT = process.env["PORT"] ?? "4330";

/** Space's tables are in no schema file. Its repository creates the first of them, and this one's migrations the rest. */
const SPACE_MIGRATIONS = join(
  import.meta.dirname,
  "../../../../rimelight-native/apps/rimelight-space/crates/db/migrations",
);
const SPACE_FILES = [
  "0001_auth",
  "0003_people",
  "0005_org_roles",
  "0006_projects",
  "0007_issue_extras",
  "0008_seats",
  "0009_project_images",
];
/** The first and last of Space's migrations kept here. */
const FIRST_KEPT = "20261117120000";
const LAST_KEPT = "20261207120000";
/** The content migration narrows the roles to its own; the game's roles come after it. */
const ROLES = `
ALTER TABLE user_roles DROP CONSTRAINT user_roles_role_check;
ALTER TABLE user_roles ADD CONSTRAINT user_roles_role_check
  CHECK (role IN ('admin', 'hr', 'content_editor', 'game_editor', 'game_schema_editor', 'game_reviewer', 'release_manager', 'game_see_all'));`;

function spaceSql(): string[] {
  const drizzle = join(import.meta.dirname, "..", "drizzle");
  const kept = readdirSync(drizzle)
    .filter((name) => name.slice(0, 14) >= FIRST_KEPT && name.slice(0, 14) <= LAST_KEPT)
    .sort();
  return [
    ...SPACE_FILES.map((name) => join(SPACE_MIGRATIONS, `${name}.sql`)),
    ...kept.map((name) => join(drizzle, name, "migration.sql")),
  ].map((file) => readFileSync(file, "utf8"));
}

function schemaSql(): string {
  const text = execSync("pnpm exec drizzle-kit export", {
    cwd: join(import.meta.dirname, ".."),
    encoding: "utf8",
    env: { ...process.env, DATABASE_URL: "postgres://unused" },
  });
  return text.replace(/^(No config path|Reading config file).*$/gm, "");
}

async function create(sql: postgres.Sql): Promise<void> {
  const schema = schemaSql();
  await sql.unsafe("CREATE DATABASE game_test");
  const test = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => undefined });
  await test.unsafe(schema);
  await test.end();
  await sql.unsafe(schema);
  for (const text of spaceSql()) await sql.unsafe(text);
  await sql.unsafe(ROLES);
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest();
  const [admin] = await sql<{ id: string }[]>`INSERT INTO employees (email, name, is_admin)
    VALUES ('local@example.com', 'Local admin', true) RETURNING id`;
  await sql`INSERT INTO user_roles (user_id, role) VALUES (${admin!.id}, 'admin')`;
  await sql`INSERT INTO sessions (id, user_id, token_hash, expires_at)
    VALUES (gen_random_uuid(), ${admin!.id}, ${hash}, now() + interval '1 year')`;
  writeFileSync(join(FOLDER, "session"), token);
}

/** Whether the database already runs, left over from a local copy that was closed abruptly. */
async function isRunning(): Promise<boolean> {
  const sql = postgres(DATABASE_URL, { max: 1, connect_timeout: 2 });
  try {
    await sql`SELECT 1`;
    return true;
  } catch {
    return false;
  } finally {
    await sql.end({ timeout: 1 });
  }
}

const server = new EmbeddedPostgres({
  databaseDir: DATABASE,
  port: DATABASE_PORT,
  user: "postgres",
  password: "postgres",
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
  onLog: () => undefined,
});
const wasRunning = await isRunning();
if (wasRunning && process.argv.includes("--reset")) {
  throw new Error("The local database is still running. Close it before starting again.");
}
if (process.argv.includes("--reset")) rmSync(FOLDER, { recursive: true, force: true });
mkdirSync(FOLDER, { recursive: true });
// The session is written last, so a database without one was never finished.
const finished = existsSync(join(FOLDER, "session"));
if (!finished) rmSync(DATABASE, { recursive: true, force: true });
if (!finished) await server.initialise();
if (!wasRunning) await server.start();
if (!finished) {
  const sql = postgres(DATABASE_URL, { max: 1, onnotice: () => undefined });
  await create(sql);
  await sql.end();
}
console.log(`Local copy: http://localhost:${PORT}, database on port ${DATABASE_PORT}`);

const site = spawn(`pnpm exec vp build && pnpm exec vp preview --port ${PORT} --strictPort`, {
  cwd: join(import.meta.dirname, ".."),
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    LOCAL_COPY: "true",
    TEST_DATABASE_URL,
    CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: DATABASE_URL,
  },
});
const stop = async (): Promise<never> => {
  if (!wasRunning) await server.stop();
  process.exit(0);
};
site.on("exit", stop);
process.on("SIGINT", () => site.kill());
process.on("SIGTERM", () => site.kill());
