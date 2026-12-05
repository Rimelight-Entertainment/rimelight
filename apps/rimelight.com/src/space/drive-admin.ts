/**
 * Rimelight Space drive ADMIN routes: custom drive roles, the role an employee holds on one drive, the tags a file
 * may carry, and the one-shot move of the old CMS media library into the org drive. Every route needs the `admin`
 * role (the gate in people-admin.ts). Mounted under /v1 by api.ts.
 *
 * Tables (migration 20261204130000_space_drive): drive_roles (the four built-in roles are seeded and cannot be
 * renamed, re-permissioned or deleted), drive_role_assignments (one role per employee per drive) and drive_tags.
 * Validation is pure and lives in drive-logic.ts; the permissions allowed are DRIVE_PERMISSIONS.
 *
 * Every change is audited (recordAudit, area `drive-admin`).
 */
import { Hono, type Context } from "hono";
import { getSql } from "#db/index.ts";
import { ADMIN_DENIED, ROLE_ADMIN, gate } from "./people-admin.ts";
import { recordAudit } from "./audit.ts";
import { driveBlob, driveEnv, migrateMediaBatch } from "./drive.ts";
import { isResponse } from "./session.ts";
import {
  type Sql,
  apiError,
  badRequest,
  json,
  notFound,
  readBody,
  serverError,
} from "./canvas-access.ts";
import {
  assignmentOf,
  canonicalUuid,
  driveParam,
  employeeParam,
  permissionsOf,
  roleNameOf,
  rolePatchOf,
  tagOf,
  tagPatchOf,
} from "./drive-logic.ts";

type RoleRow = { id: string; name: string; permissions: string[]; built_in: boolean };
type TagRow = { id: string; name: string; color: string | null; sort: number };

const roleOut = (r: RoleRow) => ({
  id: r.id,
  name: r.name,
  permissions: r.permissions,
  built_in: r.built_in,
});
const tagOut = (t: TagRow) => ({ id: t.id, name: t.name, color: t.color, sort: t.sort });

const UNIQUE_VIOLATION = "23505";
const isUniqueViolation = (err: unknown): boolean =>
  (err as { code?: unknown } | null)?.code === UNIQUE_VIOLATION;

const BUILT_IN_REFUSAL = "Built-in roles cannot be changed or deleted.";
const NO_ROLE = "There is no such role.";
const NO_TAG = "There is no such tag.";
const NAME_TAKEN = "name_taken";

const AUDIT_AREA = "drive-admin";

/**
 * Runs one admin route: the admin gate first, then `run` with the SQL client and the acting employee's id. A database
 * failure is logged and becomes a 500; validation and missing rows are answered by `run` itself.
 */
async function adminRoute(
  c: Context,
  name: string,
  run: (sql: Sql, actorId: string) => Promise<Response>,
): Promise<Response> {
  const who = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
  if (isResponse(who)) return who;
  try {
    return await run(getSql(), who.id);
  } catch (err) {
    console.error(`space ${name} failed`, err);
    return serverError();
  }
}

const driveAdmin = new Hono();

// ---- roles ----------------------------------------------------------------------------------------------------------

driveAdmin.get("/admin/drive/roles", (c) =>
  adminRoute(c, "GET /admin/drive/roles", async (sql) => {
    const rows = await sql<RoleRow[]>`
      SELECT id::text AS id, name, permissions, built_in
        FROM drive_roles
       ORDER BY built_in DESC, name`;
    return json({ roles: rows.map(roleOut) });
  }),
);

driveAdmin.post("/admin/drive/roles", (c) =>
  adminRoute(c, "POST /admin/drive/roles", async (sql, actorId) => {
    const body = await readBody(c);
    if (body === null) return badRequest("The body must be a JSON object.");
    const name = roleNameOf(body["name"]);
    if (!name.ok) return badRequest(name.message);
    const perms = permissionsOf(body["permissions"]);
    if (!perms.ok) return badRequest(perms.message);
    try {
      const rows = await sql<RoleRow[]>`
        INSERT INTO drive_roles (name, permissions, built_in)
        VALUES (${name.value}::text, ${perms.value}::text[], false)
        RETURNING id::text AS id, name, permissions, built_in`;
      const role = rows[0] as RoleRow;
      await recordAudit(sql, {
        actorId,
        area: AUDIT_AREA,
        action: "role.create",
        targetKind: "drive_role",
        targetId: role.id,
        detail: { name: role.name, permissions: role.permissions },
      });
      return json({ role: roleOut(role) }, 201);
    } catch (err) {
      if (isUniqueViolation(err))
        return apiError(409, NAME_TAKEN, "A role with that name already exists.");
      throw err;
    }
  }),
);

driveAdmin.patch("/admin/drive/roles/:id", (c) =>
  adminRoute(c, "PATCH /admin/drive/roles/:id", async (sql, actorId) => {
    const id = canonicalUuid(c.req.param("id"));
    if (id === null) return notFound(NO_ROLE);
    const body = await readBody(c);
    if (body === null) return badRequest("The body must be a JSON object.");
    const patch = rolePatchOf(body);
    if (!patch.ok) return badRequest(patch.message);

    const found = await sql<RoleRow[]>`
      SELECT id::text AS id, name, permissions, built_in FROM drive_roles WHERE id = ${id}::text::uuid`;
    const current = found[0];
    if (current === undefined) return notFound(NO_ROLE);
    if (current.built_in) return apiError(409, "built_in", BUILT_IN_REFUSAL);

    try {
      const rows = await sql<RoleRow[]>`
        UPDATE drive_roles
           SET name = ${patch.value.name ?? current.name}::text,
               permissions = ${patch.value.permissions ?? current.permissions}::text[]
         WHERE id = ${id}::text::uuid
        RETURNING id::text AS id, name, permissions, built_in`;
      const role = rows[0] as RoleRow;
      await recordAudit(sql, {
        actorId,
        area: AUDIT_AREA,
        action: "role.update",
        targetKind: "drive_role",
        targetId: role.id,
        detail: {
          before: { name: current.name, permissions: current.permissions },
          after: { name: role.name, permissions: role.permissions },
        },
      });
      return json({ role: roleOut(role) });
    } catch (err) {
      if (isUniqueViolation(err))
        return apiError(409, NAME_TAKEN, "A role with that name already exists.");
      throw err;
    }
  }),
);

driveAdmin.delete("/admin/drive/roles/:id", (c) =>
  adminRoute(c, "DELETE /admin/drive/roles/:id", async (sql, actorId) => {
    const id = canonicalUuid(c.req.param("id"));
    if (id === null) return notFound(NO_ROLE);
    const found = await sql<{ built_in: boolean; name: string }[]>`
      SELECT built_in, name FROM drive_roles WHERE id = ${id}::text::uuid`;
    const current = found[0];
    if (current === undefined) return notFound(NO_ROLE);
    if (current.built_in) return apiError(409, "built_in", BUILT_IN_REFUSAL);

    const inUse = await sql<{ n: number }[]>`
      SELECT count(*)::int AS n FROM drive_role_assignments WHERE role_id = ${id}::text::uuid`;
    const n = inUse[0]?.n ?? 0;
    if (n > 0) {
      return apiError(
        409,
        "in_use",
        `${n} assignment${n === 1 ? " uses" : "s use"} this role. Move them to another role first.`,
      );
    }
    await sql`DELETE FROM drive_roles WHERE id = ${id}::text::uuid`;
    await recordAudit(sql, {
      actorId,
      area: AUDIT_AREA,
      action: "role.delete",
      targetKind: "drive_role",
      targetId: id,
      detail: { name: current.name },
    });
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }),
);

// ---- assignments ----------------------------------------------------------------------------------------------------

driveAdmin.get("/admin/drive/assignments", (c) =>
  adminRoute(c, "GET /admin/drive/assignments", async (sql) => {
    const parsed = driveParam(c.req.query("drive"));
    if (!parsed.ok) return badRequest(parsed.message);
    const rows = await sql<
      {
        employee_id: string;
        employee_name: string | null;
        email: string;
        role_id: string;
        role_name: string;
      }[]
    >`
      SELECT a.employee_id::text AS employee_id, e.name AS employee_name, e.email,
             r.id::text AS role_id, r.name AS role_name
        FROM drive_role_assignments a
        JOIN employees e ON e.id = a.employee_id
        JOIN drive_roles r ON r.id = a.role_id
       WHERE a.drive_id = ${parsed.value}::text
       ORDER BY e.name, e.email`;
    return json({
      assignments: rows.map((r) => ({
        employee: { id: r.employee_id, name: r.employee_name, email: r.email },
        role: { id: r.role_id, name: r.role_name },
      })),
    });
  }),
);

driveAdmin.put("/admin/drive/assignments", (c) =>
  adminRoute(c, "PUT /admin/drive/assignments", async (sql, actorId) => {
    const drive = driveParam(c.req.query("drive"));
    if (!drive.ok) return badRequest(drive.message);
    const body = await readBody(c);
    if (body === null) return badRequest("The body must be a JSON object.");
    const a = assignmentOf(body);
    if (!a.ok) return badRequest(a.message);

    const role = await sql`SELECT 1 FROM drive_roles WHERE id = ${a.value.roleId}::text::uuid`;
    if (role.length === 0) return notFound(NO_ROLE);
    const employee = await sql`
      SELECT 1 FROM employees WHERE id = ${a.value.employeeId}::text::uuid AND deleted_at IS NULL`;
    if (employee.length === 0) return notFound("There is no such employee.");

    await sql`
      INSERT INTO drive_role_assignments (drive_id, employee_id, role_id)
      VALUES (${drive.value}::text, ${a.value.employeeId}::text::uuid, ${a.value.roleId}::text::uuid)
      ON CONFLICT (drive_id, employee_id) DO UPDATE SET role_id = EXCLUDED.role_id`;
    await recordAudit(sql, {
      actorId,
      area: AUDIT_AREA,
      action: "assignment.put",
      targetKind: "drive_assignment",
      targetId: a.value.employeeId,
      scope: drive.value,
      detail: { role_id: a.value.roleId },
    });
    return json({
      assignment: { drive: drive.value, employee_id: a.value.employeeId, role_id: a.value.roleId },
    });
  }),
);

driveAdmin.delete("/admin/drive/assignments", (c) =>
  adminRoute(c, "DELETE /admin/drive/assignments", async (sql, actorId) => {
    const drive = driveParam(c.req.query("drive"));
    if (!drive.ok) return badRequest(drive.message);
    const employee = employeeParam(c.req.query("employee"));
    if (!employee.ok) return badRequest(employee.message);
    const gone = await sql<{ role_id: string }[]>`
      DELETE FROM drive_role_assignments
       WHERE drive_id = ${drive.value}::text AND employee_id = ${employee.value}::text::uuid
      RETURNING role_id::text AS role_id`;
    if (gone.length === 0) return notFound("That person has no role on this drive.");
    await recordAudit(sql, {
      actorId,
      area: AUDIT_AREA,
      action: "assignment.delete",
      targetKind: "drive_assignment",
      targetId: employee.value,
      scope: drive.value,
      detail: { role_id: gone[0]?.role_id ?? null },
    });
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }),
);

// ---- tags -----------------------------------------------------------------------------------------------------------

driveAdmin.get("/admin/drive/tags", (c) =>
  adminRoute(c, "GET /admin/drive/tags", async (sql) => {
    const rows = await sql<TagRow[]>`
      SELECT id::text AS id, name, color, sort FROM drive_tags ORDER BY sort, name`;
    return json({ tags: rows.map(tagOut) });
  }),
);

driveAdmin.post("/admin/drive/tags", (c) =>
  adminRoute(c, "POST /admin/drive/tags", async (sql, actorId) => {
    const body = await readBody(c);
    if (body === null) return badRequest("The body must be a JSON object.");
    const tag = tagOf(body);
    if (!tag.ok) return badRequest(tag.message);
    try {
      const rows = await sql<TagRow[]>`
        INSERT INTO drive_tags (name, color, sort)
        VALUES (${tag.value.name}::text, ${tag.value.color}::text, ${tag.value.sort}::int)
        RETURNING id::text AS id, name, color, sort`;
      const created = rows[0] as TagRow;
      await recordAudit(sql, {
        actorId,
        area: AUDIT_AREA,
        action: "tag.create",
        targetKind: "drive_tag",
        targetId: created.id,
        detail: { name: created.name, color: created.color, sort: created.sort },
      });
      return json({ tag: tagOut(created) }, 201);
    } catch (err) {
      if (isUniqueViolation(err))
        return apiError(409, NAME_TAKEN, "A tag with that name already exists.");
      throw err;
    }
  }),
);

driveAdmin.patch("/admin/drive/tags/:id", (c) =>
  adminRoute(c, "PATCH /admin/drive/tags/:id", async (sql, actorId) => {
    const id = canonicalUuid(c.req.param("id"));
    if (id === null) return notFound(NO_TAG);
    const body = await readBody(c);
    if (body === null) return badRequest("The body must be a JSON object.");
    const patch = tagPatchOf(body);
    if (!patch.ok) return badRequest(patch.message);

    const found = await sql<TagRow[]>`
      SELECT id::text AS id, name, color, sort FROM drive_tags WHERE id = ${id}::text::uuid`;
    const current = found[0];
    if (current === undefined) return notFound(NO_TAG);
    const next = {
      name: patch.value.name ?? current.name,
      color: patch.value.color !== undefined ? patch.value.color : current.color,
      sort: patch.value.sort ?? current.sort,
    };
    try {
      const rows = await sql<TagRow[]>`
        UPDATE drive_tags
           SET name = ${next.name}::text, color = ${next.color}::text, sort = ${next.sort}::int
         WHERE id = ${id}::text::uuid
        RETURNING id::text AS id, name, color, sort`;
      const updated = rows[0] as TagRow;
      await recordAudit(sql, {
        actorId,
        area: AUDIT_AREA,
        action: "tag.update",
        targetKind: "drive_tag",
        targetId: updated.id,
        detail: {
          before: { name: current.name, color: current.color, sort: current.sort },
          after: { name: updated.name, color: updated.color, sort: updated.sort },
        },
      });
      return json({ tag: tagOut(updated) });
    } catch (err) {
      if (isUniqueViolation(err))
        return apiError(409, NAME_TAKEN, "A tag with that name already exists.");
      throw err;
    }
  }),
);

driveAdmin.delete("/admin/drive/tags/:id", (c) =>
  adminRoute(c, "DELETE /admin/drive/tags/:id", async (sql, actorId) => {
    const id = canonicalUuid(c.req.param("id"));
    if (id === null) return notFound(NO_TAG);
    const gone = await sql<{ name: string }[]>`
      DELETE FROM drive_tags WHERE id = ${id}::text::uuid RETURNING name`;
    if (gone.length === 0) return notFound(NO_TAG);
    await recordAudit(sql, {
      actorId,
      area: AUDIT_AREA,
      action: "tag.delete",
      targetKind: "drive_tag",
      targetId: id,
      detail: { name: gone[0]?.name ?? null },
    });
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }),
);

// ---- media migration (one shot) -----------------------------------------------------------------------------------------

/**
 * POST /admin/drive/migrate-media?limit=: moves up to `limit` (default 5, at most 20) old CMS media files into the org
 * drive. Repeat until `remaining` is 0, then apply the drop migration (drizzle/20261204140000_drop_media_assets).
 * Answers { moved, remaining, failures: [{ id, filename, message }] }.
 */
driveAdmin.post("/admin/drive/migrate-media", (c) =>
  adminRoute(c, "POST /admin/drive/migrate-media", async (sql, actorId) => {
    const raw = c.req.query("limit");
    const parsed = raw === undefined ? 5 : Number(raw);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 20) {
      return badRequest("limit is a whole number from 1 to 20.");
    }
    const result = await migrateMediaBatch({
      sql,
      env: driveEnv(),
      blob: driveBlob(),
      actorId,
      limit: parsed,
    });
    await recordAudit(sql, {
      actorId,
      area: AUDIT_AREA,
      action: "media.migrate",
      targetKind: "drive",
      targetId: "org:org",
      scope: "org:org",
      detail: { moved: result.moved, remaining: result.remaining, failed: result.failures.length },
    });
    return json(result);
  }),
);

export default driveAdmin;
