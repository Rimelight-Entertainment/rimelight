/**
 * Rimelight Space's drive: the DriveHost the shared module (@rimelight/drive) asks for identity, permissions, tags,
 * transfers, audit and limits, and the routes api.ts mounts at /v1/drive (driveRoutes) and /v1/drive-public
 * (publicDriveApi, no session). Every /v1/drive request passes the Space session first (driveSession).
 *
 * Drives (DriveId "<kind>:<subject>"):
 * - user:<employee>: the owner's own drive. Only the owner (the owner role) has access; nobody else does.
 * - project:<project>: a member gets the role an assignment gives them on that drive, else the role their project role
 *   maps to (admin -> manager, member -> editor, viewer -> viewer). A non-member gets nothing.
 * - org:org: everyone signed in is a viewer; an assignment on the org drive replaces that for one person.
 * A global admin (user_roles.role = 'admin') has every permission on every drive.
 *
 * Access is decided in SQL on every request. The client's drive ids are only used after canonicalDriveId().
 */
import { Hono, type Context, type MiddlewareHandler } from "hono";
import {
  ALL_PERMISSIONS,
  DEFAULT_ROLES,
  formatDriveId,
  parseDriveId,
  resolvePermissions,
  type AuditEvent as DriveAuditEvent,
  type DriveEnv,
  type DriveHost,
  type DriveId,
  type DrivePermission,
  type DriveRole,
} from "@rimelight/drive";
import { driveApi } from "@rimelight/drive/api";
import type { DriveDO } from "@rimelight/drive/do";
import { env as workerEnv } from "cloudflare:workers";
import { LoroDoc } from "#loro";
import { getSql } from "#db/index.ts";
import { recordAudit } from "./audit.ts";
import {
  ORG_DRIVE_ID,
  applyDriveMedia,
  canonicalDriveId,
  collectDriveUris,
  diffDriveRefs,
  driveRefViolation,
  driveUriFor,
  englishText,
  parseDriveRef,
  parseDriveUri,
  publicDrivePath,
  transferAllowed,
  type DriveMediaState,
  type DriveScope,
} from "./drive-logic.ts";
import { rewriteLegacyMedia, type LegacyMediaRefs } from "./content/content-media-logic.ts";
import { configure, exportPage, replaceContent } from "./content/collab/index.ts";
import { DRIVE_LIMITS } from "./limits.ts";
import { caller, isResponse, type Caller } from "./session.ts";

type Vars = { caller: Caller };
type VarContext = Context<{ Variables: Vars }>;

/** The per-request caller the session middleware set. The drive module hands its Hono context to the host. */
const varsOf = (c: Context): VarContext => c as unknown as VarContext;
const callerOf = (c: Context): Caller => varsOf(c).get("caller");

/** The Postgres client (type only). */
type Sql = ReturnType<typeof getSql>;

/** Sets the caller for /v1/drive/* requests, or sends the 401/500 the Space session check gives. */
export const driveSession: MiddlewareHandler = async (c, next) => {
  const who = await caller(c);
  if (isResponse(who)) return who;
  varsOf(c).set("caller", who);
  return next();
};

/** Whether the person holds the global admin role. */
async function isGlobalAdmin(sql: Sql, userId: string): Promise<boolean> {
  const rows = await sql<{ ok: boolean }[]>`
    SELECT EXISTS (
      SELECT 1 FROM user_roles r WHERE r.user_id = ${userId}::text::uuid AND r.role = 'admin'
    ) AS ok`;
  return rows[0]?.ok === true;
}

/** The permissions of this person's assignment on the drive, or null when they have none. */
async function assignedPermissions(
  sql: Sql,
  driveId: DriveId,
  userId: string,
): Promise<DrivePermission[] | null> {
  const rows = await sql<{ permissions: string[] }[]>`
    SELECT r.permissions
      FROM drive_role_assignments a
      JOIN drive_roles r ON r.id = a.role_id
     WHERE a.drive_id = ${driveId}::text AND a.employee_id = ${userId}::text::uuid`;
  const row = rows[0];
  if (row === undefined) return null;
  return row.permissions.filter(isDrivePermission);
}

const isDrivePermission = (name: string): name is DrivePermission =>
  (ALL_PERMISSIONS as ReadonlySet<string>).has(name);

/** The project role of a member of a live project, or null for a non-member or a deleted project. */
async function projectRoleOf(sql: Sql, projectId: string, userId: string): Promise<string | null> {
  const rows = await sql<{ role: string }[]>`
    SELECT m.role
      FROM projects p
      JOIN project_members m ON m.project_id = p.id
                            AND m.user_id = ${userId}::text::uuid AND m.deleted_at IS NULL
     WHERE p.id = ${projectId}::text::uuid AND p.deleted_at IS NULL`;
  return rows[0]?.role ?? null;
}

/** The default role a project role gives on its project drive. */
const PROJECT_ROLE_DRIVE_ROLE: Readonly<Record<string, DriveRole>> = {
  admin: "manager",
  member: "editor",
  viewer: "viewer",
};

/** The effective permissions of one person on one drive, from what the SQL read found. Pure. */
function effectivePermissions(input: {
  kind: "user" | "project" | "org";
  subject: string;
  actorId: string;
  projectRole: string | null;
  assigned: readonly DrivePermission[] | null;
}): Set<DrivePermission> {
  const { kind, subject, actorId, projectRole, assigned } = input;
  if (kind === "user") {
    return subject === actorId ? resolvePermissions([DEFAULT_ROLES.owner]) : new Set();
  }
  if (kind === "org") {
    return resolvePermissions([assigned ?? DEFAULT_ROLES.viewer]);
  }
  if (projectRole === null) return new Set();
  const driveRole = PROJECT_ROLE_DRIVE_ROLE[projectRole];
  if (driveRole === undefined) return new Set();
  return resolvePermissions([assigned ?? DEFAULT_ROLES[driveRole]]);
}

/** The DriveHost for Rimelight Space. */
export const spaceDriveHost: DriveHost = {
  actorId: (c) => callerOf(c).id,

  async permissions(c, driveId) {
    const who = callerOf(c);
    const canonical = canonicalDriveId(driveId);
    const parsed = parseDriveId(driveId);
    if (canonical === null || parsed === null || canonical !== driveId) return new Set();

    const sql = getSql();
    if (await isGlobalAdmin(sql, who.id)) return new Set(ALL_PERMISSIONS);

    const assigned = await assignedPermissions(sql, driveId, who.id);
    const projectRole =
      parsed.kind === "project" ? await projectRoleOf(sql, parsed.subject, who.id) : null;
    return effectivePermissions({
      kind: parsed.kind,
      subject: parsed.subject,
      actorId: who.id,
      projectRole,
      assigned,
    });
  },

  async listDrives(c) {
    const who = callerOf(c);
    const sql = getSql();
    const rows = await sql<{ id: string; name: string }[]>`
      SELECT p.id::text AS id, p.name AS name
        FROM projects p
        JOIN project_members m ON m.project_id = p.id
                              AND m.user_id = ${who.id}::text::uuid AND m.deleted_at IS NULL
       WHERE p.deleted_at IS NULL
       ORDER BY p.key`;
    return [
      { id: formatDriveId("user", who.id), title: "My drive" },
      ...rows.map((r) => ({ id: formatDriveId("project", r.id), title: r.name })),
      { id: formatDriveId("org", "org"), title: "Rimelight" },
    ];
  },

  async validTags() {
    const sql = getSql();
    const rows = await sql<{ name: string }[]>`SELECT name FROM drive_tags ORDER BY sort, name`;
    return rows.map((r) => r.name);
  },

  canTransfer(from, to, mode) {
    const source = parseDriveId(from);
    const target = parseDriveId(to);
    if (source === null || target === null) return false;
    return transferAllowed(source.kind, target.kind, mode);
  },

  async audit(e: DriveAuditEvent) {
    await recordAudit(getSql(), {
      actorId: e.actorId,
      area: "drive",
      action: e.action,
      targetKind: e.targetKind,
      targetId: e.targetId,
      scope: e.driveId,
      detail: e.detail ?? {},
    });
  },

  limits: DRIVE_LIMITS,
};

// ---- org drive: references in CMS content ----------------------------------------------------------------------------
//
// CMS content names org drive files by drive://org:org/<fileId>. The public site resolves each one to the drive's
// public route (only when the file is public), and every save registers the references on the file (refs), so a
// referenced file cannot be deleted without ?force=1.

type OrgStub = DurableObjectStub<DriveDO>;

/** The Worker's bindings typed as the drive module needs them (the generated Env does not type the DO). */
export function driveEnv(): DriveEnv {
  return workerEnv as unknown as DriveEnv;
}

/** The R2 bucket the old media library and the drive share (BLOB). */
export function driveBlob(): R2Bucket {
  return (workerEnv as unknown as { BLOB: R2Bucket }).BLOB;
}

/** The org drive's Durable Object. */
function orgStub(env: DriveEnv): OrgStub {
  return env.DRIVE_DO.get(env.DRIVE_DO.idFromName(ORG_DRIVE_ID));
}

/** The org drive's upload limits, as the drive object's upload calls take them. */
const ORG_UPLOAD_LIMITS = {
  quotaBytes: DRIVE_LIMITS.quotaBytes("org"),
  maxFileBytes: DRIVE_LIMITS.maxFileBytes,
  partBytes: DRIVE_LIMITS.partBytes,
};

/** A drive call's result as its value, or a thrown error carrying the drive's message. */
function okOrThrow<R extends { ok: boolean }>(res: R): Extract<R, { ok: true }> {
  if (res.ok) return res as Extract<R, { ok: true }>;
  const failure = res as unknown as { error: string; message?: string };
  throw new Error(failure.message ?? failure.error);
}

/** The public state of one org file as the drive's getFile reports it. */
function mediaStateOf(got: Awaited<ReturnType<OrgStub["getFile"]>>): DriveMediaState {
  if (!got.ok) return { state: "missing" };
  const file = got.file;
  if (file.trashedAt !== null) return { state: "missing" };
  if (file.public && file.uploadState === "ready") {
    return {
      state: "public",
      url: publicDrivePath(file.id, file.name),
      name: file.name,
      mime: file.mime,
      width: file.width,
      height: file.height,
    };
  }
  return { state: "private", name: file.name };
}

/**
 * The public state of each drive reference, one getFile per distinct file (the calls run together). A string that is
 * not a drive reference, or a file that is gone, reads as missing.
 */
export async function resolveDriveMedia(
  env: DriveEnv,
  uris: readonly string[],
): Promise<Map<string, DriveMediaState>> {
  const fileOf = new Map<string, string>();
  for (const uri of uris) {
    const parsed = parseDriveUri(uri);
    if (parsed !== null) fileOf.set(uri, parsed.fileId);
  }
  const stub = orgStub(env);
  const stateOf = new Map<string, DriveMediaState>();
  await Promise.all(
    [...new Set(fileOf.values())].map(async (fileId) => {
      stateOf.set(fileId, mediaStateOf(await stub.getFile(fileId)));
    }),
  );
  const out = new Map<string, DriveMediaState>();
  for (const uri of uris) {
    const fileId = fileOf.get(uri);
    out.set(uri, (fileId === undefined ? undefined : stateOf.get(fileId)) ?? { state: "missing" });
  }
  return out;
}

/**
 * The public view of entries (blocks and properties): every drive reference in them is resolved in one batch, then
 * replaced by its URL, or left out when the file is not public.
 */
export async function publicEntryMedia<
  T extends { blocks: unknown[]; properties: Record<string, unknown> },
>(env: DriveEnv, entries: readonly T[]): Promise<T[]> {
  const uris = collectDriveUris(
    entries.map((e) => ({ blocks: e.blocks, properties: e.properties })),
  );
  if (uris.length === 0) return [...entries];
  const states = await resolveDriveMedia(env, uris);
  return entries.map((e) => ({ ...e, ...applyDriveMedia(e, states) }) as T);
}

/** The DriveDO of one drive, named by its drive id (the same name the drive routes use). */
function driveStub(env: DriveEnv, driveId: DriveId): OrgStub {
  return env.DRIVE_DO.get(env.DRIVE_DO.idFromName(driveId));
}

/**
 * Registers the drive references of one piece of content, on the drive each reference names: the references in
 * newUris are upserted under the source (title kept current) and those only in oldUris are unregistered. Returns the
 * references whose file is not on its drive. Pass newUris [] to forget a deleted source's references.
 */
export async function syncDriveRefs(
  env: DriveEnv,
  sourceKind: string,
  sourceId: string,
  sourceTitle: string,
  oldUris: readonly string[],
  newUris: readonly string[],
): Promise<{ missing: string[] }> {
  const { upsert, remove } = diffDriveRefs(oldUris, newUris);
  const missing: string[] = [];
  await Promise.all([
    ...upsert.map(async (uri) => {
      const ref = parseDriveRef(uri);
      if (ref === null) return;
      const res = await driveStub(env, ref.driveId).addRef(ref.fileId, {
        sourceKind,
        sourceId,
        sourceTitle,
      });
      if (!res.ok) missing.push(uri);
    }),
    ...remove.map((uri) => {
      const ref = parseDriveRef(uri);
      if (ref === null) return;
      return driveStub(env, ref.driveId).removeRef(ref.fileId, { sourceKind, sourceId });
    }),
  ]);
  return { missing };
}

/**
 * The save-time check: a 400 `drive_ref_scope` naming the first reference in `value` the scope may not use, or null
 * when the save may go ahead. Called before anything is written.
 */
export function refusedDriveRef(scope: DriveScope, value: unknown): Response | null {
  const uri = driveRefViolation(scope, collectDriveUris(value));
  return uri === null ? null : Response.json({ error: "drive_ref_scope", uri }, { status: 400 });
}

// ---- one-shot migration of the old CMS media library -------------------------------------------------------------------

type LegacyAsset = {
  id: string;
  storage_key: string;
  filename: string;
  mime_type: string;
  size: number;
  width: number | null;
  height: number | null;
  folder_id: string | null;
};

export type MediaMigrationFailure = { id: string; filename: string; message: string };
export type MediaMigrationResult = {
  moved: number;
  remaining: number;
  failures: MediaMigrationFailure[];
};

/** The org drive folder with this name at the root, created when missing (folders are keyed by name here). */
async function ensureRootFolder(
  stub: OrgStub,
  name: string,
  actorId: string,
  cache: Map<string, string>,
): Promise<string> {
  const known = cache.get(name);
  if (known !== undefined) return known;
  const listing = okOrThrow(await stub.list(null, false));
  const existing = listing.folders.find((f) => f.name === name);
  const id = existing
    ? existing.id
    : okOrThrow(await stub.createFolder(null, name, actorId)).folder.id;
  cache.set(name, id);
  return id;
}

/**
 * Copies one legacy object into the org drive and makes it public. A file of the same name and size already in the
 * target folder is reused, so a retry after a failure does not copy twice. Returns the drive file id.
 */
async function copyLegacyAsset(
  stub: OrgStub,
  blob: R2Bucket,
  actorId: string,
  asset: LegacyAsset,
  folders: Map<string, string>,
): Promise<string> {
  const folderId =
    asset.folder_id === null
      ? null
      : await ensureRootFolder(stub, asset.folder_id, actorId, folders);
  const listing = okOrThrow(await stub.list(folderId, false));
  const same = listing.files.find(
    (f) =>
      f.name === asset.filename &&
      f.size === asset.size &&
      f.uploadState === "ready" &&
      f.trashedAt === null,
  );
  if (same !== undefined) {
    okOrThrow(await stub.updateFile(same.id, { public: true }));
    return same.id;
  }

  let reservation = await stub.beginUpload(
    { folderId, name: asset.filename, size: asset.size, mime: asset.mime_type },
    actorId,
    ORG_UPLOAD_LIMITS,
  );
  if (!reservation.ok && reservation.error === "name_taken") {
    reservation = await stub.beginUpload(
      { folderId, name: reservation.suggestion, size: asset.size, mime: asset.mime_type },
      actorId,
      ORG_UPLOAD_LIMITS,
    );
  }
  const started = okOrThrow(reservation);
  const fileId = started.file.id;
  try {
    const object = await blob.get(asset.storage_key);
    if (object === null) throw new Error("The stored file is missing from storage.");
    const bytes = await object.arrayBuffer();
    if (bytes.byteLength !== asset.size) {
      throw new Error(
        `The stored file is ${bytes.byteLength} bytes but the row says ${asset.size}.`,
      );
    }
    if (started.uploadId === null) {
      okOrThrow(await stub.putSingle(fileId, bytes, bytes.byteLength));
    } else {
      for (let n = 1; n <= started.totalParts; n += 1) {
        const start = (n - 1) * started.partBytes;
        const end = Math.min(start + started.partBytes, bytes.byteLength);
        okOrThrow(await stub.uploadPart(fileId, n, bytes.slice(start, end), end - start));
      }
    }
    okOrThrow(await stub.completeUpload(fileId, { width: asset.width, height: asset.height }));
    okOrThrow(await stub.updateFile(fileId, { public: true }));
  } catch (err) {
    // A pending upload is abandoned so the name is free for the retry; a ready file is kept (it is reused on retry).
    await stub.abortUpload(fileId).catch(() => undefined);
    throw err;
  }
  return fileId;
}

/** Rewrites one legacy reference inside a stored Loro document; null when the document has none. */
function rewriteLoroBytes(bytes: Uint8Array, refs: LegacyMediaRefs): Uint8Array | null {
  const doc = new LoroDoc();
  configure(doc);
  doc.import(bytes);
  const page = exportPage(doc);
  const r = rewriteLegacyMedia(page.content, refs);
  if (!r.changed) return null;
  replaceContent(doc, r.value as Parameters<typeof replaceContent>[1]);
  return doc.export({ mode: "snapshot" });
}

const likeOf = (s: string) => `%${s}%`;

/**
 * Points every stored reference to one legacy asset at its drive file: published pages (and their refs), page
 * versions, page templates, and the Loro documents of pages and drafts. Runs before the asset's row is deleted.
 */
async function rewriteLegacyRefs(
  sql: Sql,
  env: DriveEnv,
  asset: LegacyAsset,
  refs: LegacyMediaRefs,
): Promise<void> {
  const patterns = [likeOf(asset.storage_key), likeOf(asset.id)];

  const pages = await sql<{ id: string; title: unknown; content: unknown }[]>`
    SELECT id::text AS id, title, content FROM pages
     WHERE content::text LIKE ${patterns[0]!} OR content::text LIKE ${patterns[1]!}`;
  for (const page of pages) {
    const r = rewriteLegacyMedia(page.content, refs);
    if (!r.changed) continue;
    await sql`UPDATE pages SET content = ${JSON.stringify(r.value)}::jsonb WHERE id = ${page.id}::text::uuid`;
    await syncDriveRefs(
      env,
      "content-page",
      page.id,
      englishText(page.title),
      [],
      collectDriveUris(r.value),
    );
  }

  const versions = await sql<{ id: string; content: unknown }[]>`
    SELECT id::text AS id, content FROM page_versions
     WHERE content::text LIKE ${patterns[0]!} OR content::text LIKE ${patterns[1]!}`;
  for (const version of versions) {
    const r = rewriteLegacyMedia(version.content, refs);
    if (!r.changed) continue;
    await sql`UPDATE page_versions SET content = ${JSON.stringify(r.value)}::jsonb WHERE id = ${version.id}::text::uuid`;
  }

  const templates = await sql<{ id: string; initial_blocks: unknown }[]>`
    SELECT id::text AS id, initial_blocks FROM page_templates
     WHERE initial_blocks::text LIKE ${patterns[0]!} OR initial_blocks::text LIKE ${patterns[1]!}`;
  for (const template of templates) {
    const r = rewriteLegacyMedia(template.initial_blocks, refs);
    if (!r.changed) continue;
    await sql`UPDATE page_templates SET initial_blocks = ${JSON.stringify(r.value)}::jsonb WHERE id = ${template.id}::text::uuid`;
  }

  // The Loro documents are binary, so each one is decoded and checked (the stored sets are small).
  const docs = await sql<{ id: string; loro: Uint8Array }[]>`
    SELECT page_id::text AS id, loro FROM content_docs WHERE loro IS NOT NULL`;
  for (const doc of docs) {
    const next = rewriteLoroBytes(doc.loro, refs);
    if (next !== null)
      await sql`UPDATE content_docs SET loro = ${next} WHERE page_id = ${doc.id}::text::uuid`;
  }
  const drafts = await sql<{ id: string; loro: Uint8Array }[]>`
    SELECT id::text AS id, loro FROM content_drafts WHERE loro IS NOT NULL`;
  for (const draft of drafts) {
    const next = rewriteLoroBytes(draft.loro, refs);
    if (next !== null)
      await sql`UPDATE content_drafts SET loro = ${next} WHERE id = ${draft.id}::text::uuid`;
  }
}

/**
 * Moves up to `limit` legacy media files into the org drive. Each one is copied, made public, has every stored
 * reference rewritten to its drive URI, and only then has its row and object deleted. A file that fails is left in
 * place and reported; the rest of the batch still runs. Safe to repeat: `remaining` counts what is left, and a retry
 * reuses a copy already made.
 */
export async function migrateMediaBatch(input: {
  sql: Sql;
  env: DriveEnv;
  blob: R2Bucket;
  actorId: string;
  limit: number;
}): Promise<MediaMigrationResult> {
  const { sql, env, blob, actorId, limit } = input;
  const stub = orgStub(env);
  okOrThrow(await stub.init(ORG_DRIVE_ID, DRIVE_LIMITS.trashRetentionDays));

  const folders = new Map<string, string>();
  const failures: MediaMigrationFailure[] = [];
  const failed: string[] = [];
  let moved = 0;
  for (let attempt = 0; attempt < limit; attempt += 1) {
    const rows = await sql<LegacyAsset[]>`
      SELECT id::text AS id, storage_key, filename, mime_type, size::int AS size, width, height, folder_id
        FROM media_assets
       WHERE id::text <> ALL(${failed}::text[])
       ORDER BY created_at, id
       LIMIT 1`;
    const asset = rows[0];
    if (asset === undefined) break;
    try {
      const fileId = await copyLegacyAsset(stub, blob, actorId, asset, folders);
      const refs: LegacyMediaRefs = {
        byId: new Map([[asset.id, driveUriFor(fileId)]]),
        byKey: new Map([[asset.storage_key, driveUriFor(fileId)]]),
      };
      await rewriteLegacyRefs(sql, env, asset, refs);
      await sql`DELETE FROM media_assets WHERE id::text = ${asset.id}`;
      await blob.delete(asset.storage_key).catch((err) => {
        console.error("space drive migrate-media: old object not deleted", asset.storage_key, err);
      });
      moved += 1;
    } catch (err) {
      failed.push(asset.id);
      const message = err instanceof Error ? err.message : String(err);
      failures.push({ id: asset.id, filename: asset.filename, message });
      console.error("space drive migrate-media failed", asset.id, err);
    }
  }

  const left = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM media_assets`;
  return { moved, remaining: left[0]?.n ?? 0, failures };
}

/** The drive routes for /v1/drive: the session check, then the drive module's API. */
export function driveRoutes(): Hono<{ Bindings: DriveEnv }> {
  const app = new Hono<{ Bindings: DriveEnv }>();
  app.use("*", driveSession);
  // The state of CMS drive references (drive://org:org/<fileId>), for the editor: ?uri= repeated, at most 200.
  app.get("/media-status", async (c) => {
    const uris = c.req.queries("uri") ?? [];
    if (uris.length > 200)
      return c.json({ error: "invalid", message: "At most 200 references." }, 400);
    const states = await resolveDriveMedia(c.env, uris);
    return c.json({ media: Object.fromEntries(states) }, 200, { "Cache-Control": "no-store" });
  });
  // What drive references point at, for clients: ?uri= repeated, at most 100. A file the caller cannot view (no
  // drive.view on its drive) reads as missing, the same as one that is gone or in the trash.
  app.get("/resolve", async (c) => {
    const uris = c.req.queries("uri") ?? [];
    if (uris.length > 100)
      return c.json({ error: "invalid", message: "At most 100 references." }, 400);
    const viewable = new Map<DriveId, Promise<boolean>>();
    const canView = (driveId: DriveId): Promise<boolean> => {
      let known = viewable.get(driveId);
      if (known === undefined) {
        known = spaceDriveHost.permissions(c, driveId).then((perms) => perms.has("drive.view"));
        viewable.set(driveId, known);
      }
      return known;
    };
    const items = await Promise.all(
      uris.map(async (uri) => {
        const ref = parseDriveRef(uri);
        if (ref === null || !(await canView(ref.driveId))) return { uri, missing: true as const };
        const got = await driveStub(c.env, ref.driveId).getFile(ref.fileId);
        if (!got.ok || got.file.trashedAt !== null) return { uri, missing: true as const };
        const f = got.file;
        return {
          uri,
          driveId: ref.driveId,
          file: {
            id: f.id,
            name: f.name,
            mime: f.mime,
            size: f.size,
            hasThumb: f.hasThumb,
            public: f.public,
          },
        };
      }),
    );
    return c.json({ items }, 200, { "Cache-Control": "no-store" });
  });
  app.route("/", driveApi({ host: spaceDriveHost }));
  return app;
}
