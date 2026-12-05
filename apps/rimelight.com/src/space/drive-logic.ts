/**
 * Pure logic for the Space drive: validation for the drive admin routes (drive-admin.ts), the drive id rules the
 * DriveHost (drive.ts) uses, and the org drive URI rules for CMS content (drive://org:org/<fileId>). No database or
 * Worker imports: the unit tests load it directly. DRIVE_PERMISSIONS comes from @rimelight/drive/permissions, which
 * does not load the Durable Object class.
 */
import { formatDriveId, parseDriveId, type DriveId, type DriveKind } from "@rimelight/drive/types";
import { DRIVE_PERMISSIONS } from "@rimelight/drive/permissions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export const ROLE_NAME_MAX = 40;
export const TAG_NAME_MAX = 32;
export const TAG_SORT_MAX = 10_000;

export type Checked<T> = { ok: true; value: T } | { ok: false; message: string };

const fail = (message: string): { ok: false; message: string } => ({ ok: false, message });

/** A lower-case canonical uuid, or null. Upper-case input is accepted and lower-cased. */
export function canonicalUuid(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const lower = raw.trim().toLowerCase();
  return UUID.test(lower) ? lower : null;
}

/**
 * The one spelling of a drive id: "user:<uuid>", "project:<uuid>" or "org:org", uuids lower-cased. Anything else is
 * null, so a drive id is never stored or looked up in two spellings.
 */
export function canonicalDriveId(raw: string): DriveId | null {
  const parsed = parseDriveId(raw);
  if (parsed === null) return null;
  if (parsed.kind === "org") return parsed.subject === "org" ? formatDriveId("org", "org") : null;
  const subject = canonicalUuid(parsed.subject);
  return subject === null ? null : formatDriveId(parsed.kind, subject);
}

/** The `drive` query parameter: required and canonical. */
export function driveParam(raw: string | undefined): Checked<DriveId> {
  if (raw === undefined || raw.trim() === "")
    return fail("drive is required, for example project:<uuid>.");
  const id = canonicalDriveId(raw.trim());
  return id === null
    ? fail("drive must be user:<uuid>, project:<uuid> or org:org.")
    : { ok: true, value: id };
}

/** A role name: trimmed, 1 to ROLE_NAME_MAX characters. */
export function roleNameOf(raw: unknown): Checked<string> {
  if (typeof raw !== "string") return fail("name is the role's name.");
  const name = raw.trim();
  if (name === "" || name.length > ROLE_NAME_MAX) {
    return fail(`name is 1 to ${ROLE_NAME_MAX} characters.`);
  }
  return { ok: true, value: name };
}

/**
 * A role's permission list: a non-empty array of distinct names, each one in DRIVE_PERMISSIONS. The result keeps the
 * order the caller sent.
 */
export function permissionsOf(raw: unknown): Checked<string[]> {
  if (!Array.isArray(raw) || raw.length === 0)
    return fail("permissions is a list with at least one permission.");
  const out: string[] = [];
  for (const entry of raw as unknown[]) {
    if (typeof entry !== "string" || !(DRIVE_PERMISSIONS as readonly string[]).includes(entry)) {
      return fail(`${String(entry)} is not a drive permission.`);
    }
    if (out.includes(entry)) return fail(`${entry} is listed twice.`);
    out.push(entry);
  }
  return { ok: true, value: out };
}

/** A tag's colour: null, or a #rrggbb hex colour. */
function colorOf(raw: unknown): Checked<string | null> {
  if (raw === undefined || raw === null || raw === "") return { ok: true, value: null };
  if (typeof raw !== "string" || !HEX_COLOR.test(raw))
    return fail("color is a #rrggbb colour or null.");
  return { ok: true, value: raw.toLowerCase() };
}

/** A tag's sort position: an integer from 0 to TAG_SORT_MAX. */
function sortOf(raw: unknown): Checked<number> {
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 0 || raw > TAG_SORT_MAX) {
    return fail(`sort is a whole number from 0 to ${TAG_SORT_MAX}.`);
  }
  return { ok: true, value: raw };
}

function tagNameOf(raw: unknown): Checked<string> {
  if (typeof raw !== "string") return fail("name is the tag's name.");
  const name = raw.trim();
  if (name === "" || name.length > TAG_NAME_MAX)
    return fail(`name is 1 to ${TAG_NAME_MAX} characters.`);
  return { ok: true, value: name };
}

/** A new tag: name required; color and sort optional (defaults: no colour, sort 0). */
export function tagOf(
  body: Record<string, unknown>,
): Checked<{ name: string; color: string | null; sort: number }> {
  const name = tagNameOf(body["name"]);
  if (!name.ok) return name;
  const color = colorOf(body["color"]);
  if (!color.ok) return color;
  const sort = sortOf(body["sort"] ?? 0);
  if (!sort.ok) return sort;
  return { ok: true, value: { name: name.value, color: color.value, sort: sort.value } };
}

/**
 * A tag patch: only the fields present are checked. An empty patch is refused, so a PATCH always changes something.
 */
export function tagPatchOf(
  body: Record<string, unknown>,
): Checked<{ name?: string; color?: string | null; sort?: number }> {
  const out: { name?: string; color?: string | null; sort?: number } = {};
  if ("name" in body) {
    const name = tagNameOf(body["name"]);
    if (!name.ok) return name;
    out.name = name.value;
  }
  if ("color" in body) {
    const color = colorOf(body["color"]);
    if (!color.ok) return color;
    out.color = color.value;
  }
  if ("sort" in body) {
    const sort = sortOf(body["sort"]);
    if (!sort.ok) return sort;
    out.sort = sort.value;
  }
  if (Object.keys(out).length === 0) return fail("Send at least one of name, color or sort.");
  return { ok: true, value: out };
}

/** A role patch: name and/or permissions, at least one. */
export function rolePatchOf(
  body: Record<string, unknown>,
): Checked<{ name?: string; permissions?: string[] }> {
  const out: { name?: string; permissions?: string[] } = {};
  if ("name" in body) {
    const name = roleNameOf(body["name"]);
    if (!name.ok) return name;
    out.name = name.value;
  }
  if ("permissions" in body) {
    const perms = permissionsOf(body["permissions"]);
    if (!perms.ok) return perms;
    out.permissions = perms.value;
  }
  if (Object.keys(out).length === 0) return fail("Send name and/or permissions.");
  return { ok: true, value: out };
}

/** The body of PUT /admin/drive/assignments: an employee and the role they get on the drive. */
export function assignmentOf(
  body: Record<string, unknown>,
): Checked<{ employeeId: string; roleId: string }> {
  const employeeId = canonicalUuid(body["employee_id"]);
  if (employeeId === null) return fail("employee_id is the employee's id (uuid).");
  const roleId = canonicalUuid(body["role_id"]);
  if (roleId === null) return fail("role_id is the role's id (uuid).");
  return { ok: true, value: { employeeId, roleId } };
}

/** The `employee` query parameter of DELETE /admin/drive/assignments: a uuid. */
export function employeeParam(raw: string | undefined): Checked<string> {
  const id = canonicalUuid(raw);
  return id === null ? fail("employee is the employee's id (uuid).") : { ok: true, value: id };
}

/**
 * Whether a file may move or copy between two drives (the DriveHost's canTransfer). org to a project or to a user
 * may be copied or moved; a project to a user may only be copied; everything else is refused.
 */
export function transferAllowed(from: DriveKind, to: DriveKind, mode: "copy" | "move"): boolean {
  if (from === "org" && (to === "project" || to === "user")) return true;
  if (from === "project" && to === "user") return mode === "copy";
  return false;
}

// ---- org drive references in CMS content -----------------------------------------------------------------------------

/** The scheme of a drive reference stored in CMS content: drive://org:org/<fileId>. */
export const DRIVE_URI_PREFIX = "drive://";
/** The one drive CMS content may reference. */
export const ORG_DRIVE_ID: DriveId = formatDriveId("org", "org");

/** The stable URI for an org drive file. */
export function driveUriFor(fileId: string): string {
  return `${DRIVE_URI_PREFIX}${ORG_DRIVE_ID}/${fileId}`;
}

/** The file id of a `drive://org:org/<fileId>` reference (lower-case uuid), or null for anything else. */
export function parseDriveUri(raw: unknown): { fileId: string } | null {
  if (typeof raw !== "string" || !raw.startsWith(DRIVE_URI_PREFIX)) return null;
  const rest = raw.slice(DRIVE_URI_PREFIX.length);
  const prefix = `${ORG_DRIVE_ID}/`;
  if (!rest.startsWith(prefix)) return null;
  const fileId = rest.slice(prefix.length);
  return canonicalUuid(fileId) === fileId ? { fileId } : null;
}

/** The public path of an org drive file, as the drive's public route serves it (the name must match exactly). */
export function publicDrivePath(fileId: string, name: string): string {
  return `/v1/drive-public/${encodeURIComponent(ORG_DRIVE_ID)}/${fileId}/${encodeURIComponent(name)}`;
}

/**
 * A drive reference of any drive, drive://<driveId>/<fileId>: the drive id in its one spelling (see canonicalDriveId)
 * and the file id a lower-case uuid. Anything else is null.
 */
export function parseDriveRef(raw: unknown): { driveId: DriveId; fileId: string } | null {
  if (typeof raw !== "string" || !raw.startsWith(DRIVE_URI_PREFIX)) return null;
  const rest = raw.slice(DRIVE_URI_PREFIX.length);
  const slash = rest.indexOf("/");
  if (slash < 0) return null;
  const driveRaw = rest.slice(0, slash);
  const fileId = rest.slice(slash + 1);
  const driveId = canonicalDriveId(driveRaw);
  if (driveId === null || driveId !== driveRaw) return null;
  return canonicalUuid(fileId) === fileId ? { driveId, fileId } : null;
}

/** A candidate reference inside a string of text: the scheme, a drive id, a slash and a file id. Checked by parseDriveRef. */
const DRIVE_REF_IN_TEXT = /drive:\/\/[^/\s"'<>()[\]{}]+\/[0-9A-Za-z-]+/g;

/**
 * Every distinct drive reference found in a JSON value: in whole string values (block props) and inside running text
 * (issue descriptions, comments). Any drive is found; the scope rule decides which of them a save may keep.
 */
export function collectDriveUris(value: unknown, out: Set<string> = new Set()): string[] {
  if (typeof value === "string") {
    for (const match of value.matchAll(DRIVE_REF_IN_TEXT)) {
      if (parseDriveRef(match[0]) !== null) out.add(match[0]);
    }
  } else if (Array.isArray(value)) {
    for (const item of value) collectDriveUris(item, out);
  } else if (value !== null && typeof value === "object") {
    for (const item of Object.values(value)) collectDriveUris(item, out);
  }
  return [...out];
}

/**
 * The references a save changes, by URI: `upsert` holds every reference in the new content (a reference is upserted,
 * so its title stays current), `remove` the references the old content had and the new one does not.
 */
export function diffDriveRefs(
  oldUris: readonly string[],
  newUris: readonly string[],
): { upsert: string[]; remove: string[] } {
  const next = new Set(newUris.filter((uri) => parseDriveRef(uri) !== null));
  const prev = new Set(oldUris.filter((uri) => parseDriveRef(uri) !== null));
  return {
    upsert: [...next],
    remove: [...prev].filter((uri) => !next.has(uri)),
  };
}

// ---- drive reference scope ------------------------------------------------------------------------------------------

/**
 * Who owns the content that holds drive references, which decides the drives it may name. Project content (issues,
 * their comments, project docs and canvases) may name its project's drive or the org drive. Personal content (the
 * home notebook, personal tasks, personal canvases) may name the owner's drive or the org drive. Org content (CMS
 * pages and drafts) may name only the org drive.
 */
export type DriveScope =
  | { owner: "project"; projectId: string }
  | { owner: "personal"; userId: string }
  | { owner: "org" };

/** Whether content with this scope may reference the file a URI names. Pure; a URI that is not a reference is refused. */
export function driveRefAllowed(scope: DriveScope, uri: string): boolean {
  const ref = parseDriveRef(uri);
  if (ref === null) return false;
  if (ref.driveId === ORG_DRIVE_ID) return true;
  switch (scope.owner) {
    case "project":
      return ref.driveId === formatDriveId("project", scope.projectId);
    case "personal":
      return ref.driveId === formatDriveId("user", scope.userId);
    case "org":
      return false;
  }
}

/** CMS pages and drafts are org content: they may reference only the org drive. */
export const CMS_SCOPE: DriveScope = { owner: "org" };

/** The first URI in `uris` that the scope may not reference, or null when every one is allowed. */
export function driveRefViolation(scope: DriveScope, uris: readonly string[]): string | null {
  return uris.find((uri) => !driveRefAllowed(scope, uri)) ?? null;
}

/** The references inside a value that the scope may keep (the others are refused on save, or dropped on flush). */
export function allowedDriveUris(scope: DriveScope, value: unknown): string[] {
  return collectDriveUris(value).filter((uri) => driveRefAllowed(scope, uri));
}

/** What the public site knows about a drive reference: usable with a URL, or not (private, trashed or gone). */
export type DriveMediaState =
  | {
      state: "public";
      url: string;
      name: string;
      mime: string;
      width: number | null;
      height: number | null;
    }
  | { state: "private"; name: string }
  | { state: "missing" };

type Rewritten = { value: unknown; unusable: boolean };

/** Replaces the public references in a JSON value with their URLs; `unusable` is set when any is not public. */
function rewriteValue(value: unknown, states: ReadonlyMap<string, DriveMediaState>): Rewritten {
  if (typeof value === "string") {
    if (parseDriveUri(value) === null) return { value, unusable: false };
    const state = states.get(value);
    return state?.state === "public"
      ? { value: state.url, unusable: false }
      : { value, unusable: true };
  }
  if (Array.isArray(value)) {
    let unusable = false;
    const items = value.map((item) => {
      const r = rewriteValue(item, states);
      unusable = unusable || r.unusable;
      return r.value;
    });
    return { value: items, unusable };
  }
  if (value !== null && typeof value === "object") {
    let unusable = false;
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      const r = rewriteValue(item, states);
      unusable = unusable || r.unusable;
      out[key] = r.value;
    }
    return { value: out, unusable };
  }
  return { value, unusable: false };
}

/**
 * Public rendering of a block tree. A block whose own props hold a reference that is not public is dropped (children
 * with it); a public reference becomes its URL. Children are handled the same way.
 */
function publicBlocks(blocks: unknown[], states: ReadonlyMap<string, DriveMediaState>): unknown[] {
  const out: unknown[] = [];
  for (const block of blocks) {
    if (block === null || typeof block !== "object" || Array.isArray(block)) {
      out.push(block);
      continue;
    }
    const { children, ...own } = block as Record<string, unknown>;
    const r = rewriteValue(own, states);
    if (r.unusable) continue;
    const next = { ...(r.value as Record<string, unknown>) };
    if (Array.isArray(children)) next["children"] = publicBlocks(children, states);
    out.push(next);
  }
  return out;
}

/**
 * The public view of one entry's blocks and properties: references replaced by URLs, and anything that is not public
 * left out (a block that needs it is dropped, a property is removed). Pure: the states come from the caller.
 */
export function applyDriveMedia(
  entry: { blocks: unknown[]; properties: Record<string, unknown> },
  states: ReadonlyMap<string, DriveMediaState>,
): { blocks: unknown[]; properties: Record<string, unknown> } {
  const properties: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(entry.properties)) {
    const r = rewriteValue(value, states);
    if (!r.unusable) properties[key] = r.value;
  }
  return { blocks: publicBlocks(entry.blocks, states), properties };
}

/** The English text of a localized value (`{ en: ... }` or a plain string), or "" when there is none. */
export function englishText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const en = (value as Record<string, unknown>)["en"];
    if (typeof en === "string") return en;
    const first = Object.values(value).find((v) => typeof v === "string");
    if (typeof first === "string") return first;
  }
  return "";
}

// ---- issue attachments in the project drive -----------------------------------------------------------------------------

/** The folder at the root of a project drive that holds every issue's attachments. */
export const ISSUES_FOLDER = "Issues";
/** The source kind an issue's attachment reference is registered under. */
export const ISSUE_REF_SOURCE = "issue";
const ISSUE_REF_TITLE_MAX = 200;
const MIGRATE_LIMIT_DEFAULT = 5;
const MIGRATE_LIMIT_MAX = 20;

/** The folder path, from the project drive's root, that holds an issue's attachments: Issues/<ISSUE KEY>. */
export function issueFolderPath(issueKey: string): string[] {
  return [ISSUES_FOLDER, issueKey];
}

/** The title an issue's attachment reference carries: "EMB-12 Summary", at most 200 characters. */
export function issueRefTitle(issueKey: string, summary: string): string {
  const title = `${issueKey} ${summary.trim()}`.trim();
  return Array.from(title).slice(0, ISSUE_REF_TITLE_MAX).join("");
}

/** The id of the live folder called `name` in a listing, or null when there is none. */
export function folderIdNamed(
  folders: readonly { id: string; name: string }[],
  name: string,
): string | null {
  return folders.find((f) => f.name === name)?.id ?? null;
}

/**
 * The id of a ready, live file in a listing with this name and size, or null. A migration that failed part way reuses
 * the copy it already made instead of storing the bytes twice.
 */
export function sameUploadedFile(
  files: readonly {
    id: string;
    name: string;
    size: number;
    uploadState: string;
    trashedAt: number | null;
  }[],
  name: string,
  size: number,
): string | null {
  return (
    files.find(
      (f) =>
        f.name === name && f.size === size && f.uploadState === "ready" && f.trashedAt === null,
    )?.id ?? null
  );
}

/** The `limit` query of the one-shot attachment migration: a whole number from 1 to 20, default 5. */
export function migrationLimitOf(raw: string | undefined): Checked<number> {
  if (raw === undefined) return { ok: true, value: MIGRATE_LIMIT_DEFAULT };
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > MIGRATE_LIMIT_MAX) {
    return fail(`limit is a whole number from 1 to ${MIGRATE_LIMIT_MAX}.`);
  }
  return { ok: true, value: n };
}
