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
import { getSql } from "#db/index.ts";
import { recordAudit } from "./audit.ts";
import {
  ORG_DRIVE_ID,
  applyDriveMedia,
  canonicalDriveId,
  collectDriveUris,
  diffDriveRefs,
  driveRefViolation,
  parseDriveRef,
  parseDriveUri,
  publicDrivePath,
  transferAllowed,
  type DriveMediaState,
  type DriveScope,
} from "./drive-logic.ts";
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
    // The drive host gets no request context, so ip, userAgent and requestId are not recorded for these events.
    await recordAudit({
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

/** The org drive's Durable Object. */
function orgStub(env: DriveEnv): OrgStub {
  return env.DRIVE_DO.get(env.DRIVE_DO.idFromName(ORG_DRIVE_ID));
}

/** A drive call's result as its value, or a thrown error carrying the drive's message. */
export function okOrThrow<R extends { ok: boolean }>(res: R): Extract<R, { ok: true }> {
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

/** Drives this isolate has already initialised (init is idempotent; a miss only costs one call). */
const readyDrives = new Set<string>();

/**
 * The DriveDO of one drive for server-side work (attachments, migrations), initialised with the Space limits the first
 * time this isolate sees it. The caller does its own access checks: the drive's permissions are not consulted here.
 */
export async function readyDrive(driveId: DriveId): Promise<OrgStub> {
  const stub = driveStub(driveEnv(), driveId);
  if (!readyDrives.has(driveId)) {
    okOrThrow(await stub.init(driveId, DRIVE_LIMITS.trashRetentionDays));
    readyDrives.add(driveId);
  }
  return stub;
}

export type { OrgStub as DriveStub };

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
