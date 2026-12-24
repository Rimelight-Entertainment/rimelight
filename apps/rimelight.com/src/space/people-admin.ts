/**
 * Rimelight Space people ADMIN write routes on the website Worker (port of the admin handlers in
 * people_service.rs, the seat and budget handlers in people_seats.rs, and the SQL in pg_people.rs).
 *
 * Admin routes need the `admin` role. The money reads (`GET /admin/seats`, `GET /admin/team-budgets`) allow
 * `admin` or `hr`, as the Rust `money_viewer` does. Errors use the Rust codes and messages; an unexpected
 * database failure is a 500 `server_error`.
 */
import type { Context } from "hono";
import type { TransactionSql } from "postgres";
import { Hono } from "hono";
import { requestMeta } from "@rimelight/audit";
import { getDb } from "#db/index.ts";
import { auditFor, record } from "./audit.ts";
import {
  Auth0Error,
  createEmployeeAccount,
  deleteAccount,
  managementToken,
  temporaryPassword,
} from "./auth0-management.ts";
import { GAME_ROLES } from "./game-content-logic.ts";
import { caller, isResponse } from "./session.ts";
import type { Caller } from "./session.ts";

export type Sql = ReturnType<typeof getDb>["$client"];
/** The client inside `sql.begin`. */
export type Tx = TransactionSql<{}>;
// Postgres rows and parsed request bodies are untyped JSON; each field is checked where it is used.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Body = any;

export const ROLE_ADMIN = "admin";
const ROLE_HR = "hr";
const ROLES = [ROLE_ADMIN, ROLE_HR, ...GAME_ROLES];

const SEAT_OPEN = "open";
const SEAT_FILLED = "filled";
const SEAT_CLOSED = "closed";
const SEAT_STATES = ["planned", "open", "filled", "closed"];

const DEFAULT_PAGE_LIMIT = 50;
const MAX_PAGE_LIMIT = 100;
const MAX_CHAIN = 10_000;
const MAX_WHOLE_MONEY = 9_999_999_999;

export const ADMIN_DENIED = "Only admins can do this.";
const MONEY_DENIED = "Only admins and HR can see this.";
const UUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
/** Fields a seat write accepts (decision 0042: a seat is a slot holding a position). */
const SEAT_FIELDS = ["team_id", "job_profile_id", "state", "person_id", "reports_to_seat_id"];
/** Fields that now belong to the position; a seat write that sends one is a 422 invalid_field. */
const SEAT_POSITION_FIELDS = ["title", "level", "salary_min", "salary_max", "currency"];
const POSITION_FIELDS = ["title", "level", "description", "salary_min", "salary_max", "currency"];

/** Carries a ready-made error response out of a handler. */
export class Failure {
  readonly response: Response;
  constructor(response: Response) {
    this.response = response;
  }
}

const admin = new Hono();

// Organisation changes (departments, teams, positions, seats) are audited generically by the middleware, area
// `org`. Person, role and sign-in changes are audited with richer detail by explicit record calls below.
const ORG_PATHS = [
  "/admin/departments",
  "/admin/departments/*",
  "/admin/teams",
  "/admin/teams/*",
  "/admin/positions",
  "/admin/positions/*",
  "/admin/seats",
  "/admin/seats/*",
];
const auditOrg = auditFor("org");
for (const path of ORG_PATHS) admin.use(path, auditOrg);

/** The Person fields an admin PATCH can change, compared before and after for the audit detail. */
const PATCHABLE = [
  "title",
  "position_id",
  "department_id",
  "team_id",
  "manager_id",
  "start_date",
  "is_active",
] as const;

// ---------------------------------------------------------------------------------------------
// Errors and small helpers
// ---------------------------------------------------------------------------------------------

function apiError(status: number, code: string, message: string): Response {
  return Response.json(
    { error: code, message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function serverError(): Response {
  return apiError(500, "server_error", "Something went wrong. Try again in a moment.");
}

export function fail(status: number, code: string, message: string): never {
  throw new Failure(apiError(status, code, message));
}

export function notFound(message: string): never {
  return fail(404, "not_found", message);
}

export function invalid(field: string, message: string): never {
  return fail(422, "invalid_field", `${field}: ${message}`);
}

export function conflict(code: string, message: string): never {
  return fail(409, code, message);
}

export function badRequest(message = "The request body is not valid."): never {
  return fail(400, "invalid_request", message);
}

/** Runs a handler body; a Failure becomes its response, anything else a 500. */
export async function handle(c: Context, run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (err) {
    if (err instanceof Failure) return err.response;
    const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error(`space people-admin failed ${c.req.method} ${c.req.path}: ${detail}`);
    return serverError();
  }
}

/** A Postgres unique or foreign-key violation (the store's `Conflict`). */
export function isConstraint(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code;
  return code === "23505" || code === "23503";
}

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** Absent or empty is `null`; anything else is kept as given. */
export function emptyToNull(value: string | undefined): string | null {
  return value === undefined || value === "" ? null : value;
}

/** A query id: absent or empty is `null`, a non-uuid is a 400, a uuid is lower-cased. */
function uuidParam(raw: string | undefined): string | null {
  const value = raw?.trim() ?? "";
  if (value === "") return null;
  if (isUuid(value)) return value.toLowerCase();
  return badRequest("A query id is not a valid id.");
}

function pageLimit(raw: string | undefined): number {
  if (raw === undefined) return DEFAULT_PAGE_LIMIT;
  const text = raw.trim();
  if (!/^\+?[0-9]+$/.test(text)) return badRequest("limit must be a number from 1 to 100.");
  const n = Number(text);
  if (n === 0 || n > 4_294_967_295) return badRequest("limit must be a number from 1 to 100.");
  return Math.min(n, MAX_PAGE_LIMIT);
}

/** Trims a text field and enforces its length. An empty value is kept (it means "clear" in a patch). */
function text(field: string, value: string | undefined, max: number): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (Array.from(trimmed).length > max) invalid(field, `at most ${max} characters`);
  return trimmed;
}

/** A required text field: trimmed, non-empty, within `max` characters. */
export function required(field: string, value: string | undefined, max: number): string {
  const trimmed = (value ?? "").trim();
  if (trimmed === "") invalid(field, "is required");
  if (Array.from(trimmed).length > max) invalid(field, `at most ${max} characters`);
  return trimmed;
}

/** `YYYY-MM-DD` with a real calendar day. An empty value is kept (it means "clear"). */
function date(field: string, value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (trimmed === "" || isIsoDate(trimmed)) return trimmed;
  return invalid(field, "use the form YYYY-MM-DD");
}

function isIsoDate(value: string): boolean {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (days === undefined) return false;
  return day >= 1 && day <= days;
}

/** The value a patch will leave in place: the patch's own value when it sets one, else the current one. */
function pick(patch: string | undefined, current: string | null): string | null {
  if (patch !== undefined) return patch === "" ? null : patch;
  return current;
}

/**
 * Parses a JSON object body. Unknown keys, a non-object body and wrong types are a 400, as serde's
 * `deny_unknown_fields` is in Rust. `null` and a missing key both read as `undefined` (serde's `None`).
 */
export async function readBody(
  c: Context,
  strings: readonly string[],
  bools: readonly string[] = [],
  requiredStrings: readonly string[] = [],
  arrays: readonly string[] = [],
): Promise<Body> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return badRequest();
  }
  return shapeBody(raw, strings, bools, requiredStrings, arrays);
}

/** A body that may be absent altogether (a DELETE with no JSON): an empty body reads as no fields. */
export async function readOptionalBody(c: Context, strings: readonly string[]): Promise<Body> {
  const text = await c.req.text();
  if (text.trim() === "") return shapeBody({}, strings, [], [], []);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return badRequest();
  }
  return shapeBody(raw, strings, [], [], []);
}

/** Checks a parsed body against its field lists; `arrays` are arrays of strings. */
function shapeBody(
  raw: unknown,
  strings: readonly string[],
  bools: readonly string[],
  requiredStrings: readonly string[],
  arrays: readonly string[],
): Body {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return badRequest();
  const source = raw as Record<string, unknown>;
  const allowed = new Set([...strings, ...bools, ...arrays]);
  for (const key of Object.keys(source)) {
    if (!allowed.has(key)) return badRequest();
  }
  const out: Body = {};
  for (const key of strings) {
    const value = source[key];
    if (value === undefined || value === null) {
      if (requiredStrings.includes(key)) return badRequest();
      out[key] = undefined;
    } else if (typeof value === "string") {
      out[key] = value;
    } else {
      return badRequest();
    }
  }
  for (const key of bools) {
    const value = source[key];
    if (value === undefined || value === null) {
      out[key] = undefined;
    } else if (typeof value === "boolean") {
      out[key] = value;
    } else {
      return badRequest();
    }
  }
  for (const key of arrays) {
    const value = source[key];
    if (value === undefined || value === null) {
      out[key] = undefined;
    } else if (Array.isArray(value) && value.every((v) => typeof v === "string")) {
      out[key] = value as string[];
    } else {
      return badRequest();
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Authorisation
// ---------------------------------------------------------------------------------------------

/** The signed-in person when they hold one of `roles`, else the 403 (or 401/500) to send back. */
export async function gate(
  c: Context,
  roles: readonly string[],
  denied: string,
): Promise<Caller | Response> {
  const who = await caller(c);
  if (isResponse(who)) return who;
  try {
    const sql = getDb().$client;
    const rows: Row[] = await sql`
      SELECT 1 FROM user_roles r
       WHERE r.user_id = ${who.id}::text::uuid
         AND r.role = ANY(${[...roles]}::text[])
       LIMIT 1`;
    if (rows.length > 0) return who;
  } catch (err) {
    console.error("space people-admin role check failed", err);
    return serverError();
  }
  return apiError(403, "forbidden", denied);
}

// ---------------------------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------------------------

// ---------------------------------------------------------------------------------------------
// Company mail addresses (shared with mail-admin.ts; defined here so this module does not import it)
// ---------------------------------------------------------------------------------------------

/** The company mail domain. Addresses on it are the only ones an inbox or alias may use. */
export const COMPANY_MAIL_DOMAIN = "rimelight.com";
const MAIL_LOCAL_PART = /^[a-z0-9]+(?:[._+-][a-z0-9]+)*$/;

/**
 * The lower-cased address when `raw` is a well-formed address on the company domain, else `null`. The domain
 * is matched exactly after the single `@`, so `x@evilrimelight.com` and `x@rimelight.com.evil.com` fail.
 */
export function companyAddress(raw: string): string | null {
  const address = raw.trim().toLowerCase();
  if (address.length === 0 || address.length > 254) return null;
  const parts = address.split("@");
  if (parts.length !== 2) return null;
  const [local, domain] = parts as [string, string];
  if (domain !== COMPANY_MAIL_DOMAIN) return null;
  if (local.length > 64 || !MAIL_LOCAL_PART.test(local)) return null;
  return address;
}

/** A required company address field: a 422 `invalid_field` when it is empty or not on the company domain. */
export function companyAddressField(field: string, raw: string | undefined): string {
  if ((raw ?? "").trim() === "") invalid(field, "is required");
  const address = companyAddress(raw ?? "");
  if (address === null) invalid(field, `must be an address on ${COMPANY_MAIL_DOMAIN}`);
  return address;
}

/**
 * Takes a transaction-level advisory lock keyed on the address. Every write that adds an inbox or alias
 * address takes it first, so two requests for one address across both tables serialise.
 */
export async function lockAddress(tx: Tx, address: string): Promise<void> {
  await tx`SELECT pg_advisory_xact_lock(hashtextextended(${address}::text, 0))`;
}

/** True when any inbox (archived ones too) or alias already uses the address. */
export async function addressTaken(sql: Tx, address: string): Promise<boolean> {
  const rows: Row[] = await sql`
    SELECT 1 FROM mail_inboxes WHERE address = ${address}::text
    UNION ALL
    SELECT 1 FROM mail_aliases WHERE address = ${address}::text
    LIMIT 1`;
  return rows.length > 0;
}

type Person = {
  id: string;
  email: string;
  display_name: string;
  preferred_name: string | null;
  pronouns: string | null;
  title: string | null;
  position_id: string | null;
  department_id: string | null;
  department_name: string | null;
  team_id: string | null;
  team_name: string | null;
  manager_id: string | null;
  location: string | null;
  timezone: string | null;
  work_phone: string | null;
  bio: string | null;
  skills: string[];
  start_date: string | null;
  avatar_key: string | null;
  is_active: boolean;
  roles: string[];
};

const str = (value: unknown): string | null =>
  value === null || value === undefined ? null : String(value as string | number | boolean);

function toPerson(r: Row): Person {
  return {
    id: String(r.id),
    email: String(r.email),
    display_name: String(r.display_name),
    preferred_name: str(r.preferred_name),
    pronouns: str(r.pronouns),
    title: str(r.title),
    position_id: str(r.position_id),
    department_id: str(r.department_id),
    department_name: str(r.department_name),
    team_id: str(r.team_id),
    team_name: str(r.team_name),
    manager_id: str(r.manager_id),
    location: str(r.location),
    timezone: str(r.timezone),
    work_phone: str(r.work_phone),
    bio: str(r.bio),
    skills: (r.skills as string[] | null) ?? [],
    start_date: str(r.start_date),
    avatar_key: str(r.avatar_key),
    is_active: r.is_active === true,
    roles: (r.roles as string[] | null) ?? [],
  };
}

function avatarUrl(person: Person): string | null {
  return person.avatar_key === null ? null : `/v1/avatars/${person.avatar_key}`;
}

/** Work fields of one person (the `Profile` the admin users page reads). */
function profile(person: Person) {
  return {
    id: person.id,
    email: person.email,
    display_name: person.display_name,
    preferred_name: person.preferred_name,
    pronouns: person.pronouns,
    title: person.title,
    position_id: person.position_id,
    department_id: person.department_id,
    department_name: person.department_name,
    team_id: person.team_id,
    team_name: person.team_name,
    manager_id: person.manager_id,
    location: person.location,
    timezone: person.timezone,
    work_phone: person.work_phone,
    bio: person.bio,
    skills: person.skills,
    start_date: person.start_date,
    avatar_url: avatarUrl(person),
    is_active: person.is_active,
    roles: person.roles,
  };
}

/** Short form used in lists (`PersonSummary`). */
function summary(person: Person) {
  return {
    id: person.id,
    display_name: person.display_name,
    title: person.title,
    team: person.team_name,
    avatar_url: avatarUrl(person),
  };
}

/** The person select of pg_people.rs (`PERSON_SELECT`) with the columns the admin routes return. */
function personSelect(sql: Sql) {
  return sql`
    SELECT u.id::text AS id, u.email, u.name AS display_name, u.preferred_name, u.pronouns,
           COALESCE(p.title, u.title) AS title,
           u.position_id::text AS position_id, u.department_id::text AS department_id, d.name AS department_name,
           u.team_id::text AS team_id, t.name AS team_name, u.manager_id::text AS manager_id,
           u.location, u.timezone, u.work_phone, u.bio, u.skills,
           u.start_date::text AS start_date, u.avatar_key, u.is_active,
           COALESCE((SELECT array_agg(r.role::text ORDER BY r.role::text)
                       FROM user_roles r WHERE r.user_id = u.id), '{}') AS roles
      FROM employees u
      LEFT JOIN positions p ON p.id = u.position_id
      LEFT JOIN departments d ON d.id = u.department_id
      LEFT JOIN teams t ON t.id = u.team_id`;
}

/** One active or deactivated person, not deleted. */
export async function getPerson(sql: Sql, id: string): Promise<Person | null> {
  const rows: Row[] = await sql`${personSelect(sql)}
    WHERE u.id = ${id}::text::uuid AND u.deleted_at IS NULL`;
  return rows[0] ? toPerson(rows[0]) : null;
}

function likePattern(q: string): string {
  const escaped = q.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
  return `%${escaped}%`;
}

async function listPeople(
  sql: Sql,
  filter: {
    q: string | null;
    team: string | null;
    department: string | null;
    includeInactive: boolean;
  },
  after: string | null,
  limit: number,
): Promise<Person[]> {
  const pattern = filter.q === null ? null : likePattern(filter.q);
  const rows: Row[] = await sql`${personSelect(sql)}
    WHERE u.deleted_at IS NULL
      AND (${filter.includeInactive}::bool OR u.is_active)
      AND (${pattern}::text IS NULL OR u.name ILIKE ${pattern}::text
           OR u.email ILIKE ${pattern}::text
           OR COALESCE(p.title, u.title, '') ILIKE ${pattern}::text)
      AND (${filter.team}::text IS NULL OR u.team_id = ${filter.team}::text::uuid)
      AND (${filter.department}::text IS NULL OR u.department_id = ${filter.department}::text::uuid)
      AND (${after}::text IS NULL OR (lower(u.name), u.id::text) >
           (SELECT lower(a.name), a.id::text FROM employees a WHERE a.id = ${after}::text::uuid))
    ORDER BY lower(u.name), u.id::text
    LIMIT ${limit}::bigint`;
  return rows.map(toPerson);
}

/** Ancestors of a person, nearest first, capped at 64 levels. */
async function managerChain(sql: Sql, id: string): Promise<Person[]> {
  const rows: Row[] = await sql`
    WITH RECURSIVE up(uid, depth) AS (
      SELECT manager_id, 1 FROM employees WHERE id = ${id}::text::uuid
      UNION ALL
      SELECT m.manager_id, up.depth + 1 FROM up JOIN employees m ON m.id = up.uid
       WHERE up.uid IS NOT NULL AND up.depth < 64)
    SELECT uid::text AS uid FROM up WHERE uid IS NOT NULL ORDER BY depth`;
  const chain: Person[] = [];
  for (const row of rows as Row[]) {
    const person = await getPerson(sql, String(row.uid));
    if (person) chain.push(person);
  }
  return chain;
}

async function peopleWithRole(sql: Sql, role: string): Promise<Person[]> {
  const rows: Row[] = await sql`${personSelect(sql)}
    WHERE u.is_active AND u.deleted_at IS NULL
      AND EXISTS (SELECT 1 FROM user_roles x WHERE x.user_id = u.id AND x.role = ${role}::text)
    ORDER BY lower(u.name), u.id::text`;
  return rows.map(toPerson);
}

// ---------------------------------------------------------------------------------------------
// Departments, teams, positions, seats (reads used by the writes)
// ---------------------------------------------------------------------------------------------

type Department = {
  id: string;
  name: string;
  parent_department_id: string | null;
  head_id: string | null;
  member_count: number;
};

type Team = {
  id: string;
  name: string;
  department_id: string;
  lead_id: string | null;
  member_count: number;
};

type Position = {
  id: string;
  title: string;
  level: string;
  description: string;
  salary_min: string | null;
  salary_max: string | null;
  currency: string | null;
  seat_count: number;
  filled_count: number;
  open_count: number;
};

type Seat = {
  id: string;
  team_id: string;
  team_name: string;
  job_profile_id: string;
  job_profile_title: string;
  level: string;
  salary_min: string | null;
  salary_max: string | null;
  currency: string | null;
  state: string;
  person_id: string | null;
  person_name: string | null;
  reports_to_seat_id: string | null;
};

type TeamBudgetRow = {
  team_id: string;
  team_name: string;
  cap: string | null;
  currency: string | null;
};

async function listDepartments(sql: Sql, id: string | null = null): Promise<Department[]> {
  const rows: Row[] = await sql`
    SELECT d.id::text AS id, d.name, d.parent_department_id::text AS parent_department_id,
           d.head_id::text AS head_id,
           (SELECT count(*)::int FROM employees m WHERE m.department_id = d.id AND m.deleted_at IS NULL) AS member_count
      FROM departments d
     WHERE (${id}::text IS NULL OR d.id = ${id}::text::uuid)
     ORDER BY d.name`;
  return rows.map((r: Row) => ({
    id: String(r.id),
    name: String(r.name),
    parent_department_id: str(r.parent_department_id),
    head_id: str(r.head_id),
    member_count: Number(r.member_count),
  }));
}

export async function listTeams(sql: Sql, id: string | null = null): Promise<Team[]> {
  const rows: Row[] = await sql`
    SELECT t.id::text AS id, t.name, t.department_id::text AS department_id, t.lead_id::text AS lead_id,
           (SELECT count(*)::int FROM employees m WHERE m.team_id = t.id AND m.deleted_at IS NULL) AS member_count
      FROM teams t
     WHERE (${id}::text IS NULL OR t.id = ${id}::text::uuid)
     ORDER BY t.name`;
  return rows.map((r: Row) => ({
    id: String(r.id),
    name: String(r.name),
    department_id: String(r.department_id),
    lead_id: str(r.lead_id),
    member_count: Number(r.member_count),
  }));
}

async function listPositions(sql: Sql, id: string | null = null): Promise<Position[]> {
  const rows: Row[] = await sql`
    SELECT p.id::text AS id, p.title, p.level, p.description,
           p.salary_min::text AS salary_min, p.salary_max::text AS salary_max, p.currency::text AS currency,
           (SELECT count(*)::int FROM seats s WHERE s.job_profile_id = p.id) AS seat_count,
           (SELECT count(*)::int FROM seats s WHERE s.job_profile_id = p.id AND s.state = 'filled') AS filled_count,
           (SELECT count(*)::int FROM seats s WHERE s.job_profile_id = p.id AND s.state = 'open') AS open_count
      FROM positions p
     WHERE (${id}::text IS NULL OR p.id = ${id}::text::uuid)
     ORDER BY p.title, p.id::text`;
  return rows.map((r: Row) => ({
    id: String(r.id),
    title: String(r.title),
    level: String(r.level),
    description: String(r.description),
    salary_min: str(r.salary_min),
    salary_max: str(r.salary_max),
    currency: str(r.currency),
    seat_count: Number(r.seat_count),
    filled_count: Number(r.filled_count),
    open_count: Number(r.open_count),
  }));
}

async function listSeats(sql: Sql, id: string | null = null): Promise<Seat[]> {
  const rows: Row[] = await sql`
    SELECT s.id::text AS id, s.team_id::text AS team_id, t.name AS team_name,
           s.job_profile_id::text AS job_profile_id, p.title AS job_profile_title, p.level,
           p.salary_min::text AS salary_min, p.salary_max::text AS salary_max, p.currency::text AS currency,
           s.state, s.person_id::text AS person_id, u.name AS person_name,
           s.reports_to_seat_id::text AS reports_to_seat_id
      FROM seats s
      JOIN teams t ON t.id = s.team_id
      JOIN positions p ON p.id = s.job_profile_id
      LEFT JOIN employees u ON u.id = s.person_id
     WHERE (${id}::text IS NULL OR s.id = ${id}::text::uuid)
     ORDER BY t.name, p.title, s.id::text`;
  return rows.map((r: Row) => ({
    id: String(r.id),
    team_id: String(r.team_id),
    team_name: String(r.team_name),
    job_profile_id: String(r.job_profile_id),
    job_profile_title: String(r.job_profile_title),
    level: String(r.level),
    salary_min: str(r.salary_min),
    salary_max: str(r.salary_max),
    currency: str(r.currency),
    state: String(r.state),
    person_id: str(r.person_id),
    person_name: str(r.person_name),
    reports_to_seat_id: str(r.reports_to_seat_id),
  }));
}

async function listTeamBudgets(sql: Sql): Promise<TeamBudgetRow[]> {
  const rows: Row[] = await sql`
    SELECT t.id::text AS team_id, t.name AS team_name, t.budget_cap::text AS cap,
           t.budget_currency::text AS currency
      FROM teams t
     ORDER BY t.name`;
  return rows.map((r: Row) => ({
    team_id: String(r.team_id),
    team_name: String(r.team_name),
    cap: str(r.cap),
    currency: str(r.currency),
  }));
}

async function syncSeatedPeople(sql: Sql): Promise<void> {
  await sql`
    UPDATE employees u
       SET team_id = s.team_id, manager_id = ms.person_id
      FROM seats s
      LEFT JOIN seats ms ON ms.id = s.reports_to_seat_id
     WHERE s.person_id = u.id AND s.state = 'filled'`;
}

// ---------------------------------------------------------------------------------------------
// Money (people_seats.rs)
// ---------------------------------------------------------------------------------------------

/** Parses a decimal amount such as "52000" or "52000.5" into minor units. Non-negative, at most two decimals. */
function parseMoney(value: string): number | null {
  const dot = value.indexOf(".");
  const whole = dot < 0 ? value : value.slice(0, dot);
  const frac = dot < 0 ? "" : value.slice(dot + 1);
  const digits = (s: string) => /^[0-9]*$/.test(s);
  if (whole === "" || !digits(whole) || !digits(frac) || frac.length > 2) return null;
  const wholeAmount = Number(whole);
  if (wholeAmount > MAX_WHOLE_MONEY) return null;
  const cents = frac === "" ? 0 : Number(frac.padEnd(2, "0"));
  return wholeAmount * 100 + cents;
}

/** Formats minor units as a two-decimal string such as "52000.00". */
function formatMoney(minor: number): string {
  const sign = minor < 0 ? "-" : "";
  const abs = Math.abs(minor);
  const cents = String(abs % 100).padStart(2, "0");
  return `${sign}${Math.floor(abs / 100)}.${cents}`;
}

/** A three-letter upper-case currency code such as GBP. */
function currencyCode(value: string): string | null {
  const code = value.trim();
  return /^[A-Z]{3}$/.test(code) ? code : null;
}

/**
 * What one seat counts against a team budget in `currency`: the top of its position's salary range
 * when the seat is filled or open and the position pays in that currency, else 0 (minor units).
 */
function seatBudgetAmount(
  state: string,
  jobProfileId: string | null,
  positions: Position[],
  currency: string,
): number {
  if (state !== SEAT_FILLED && state !== SEAT_OPEN) return 0;
  const position = positions.find((p) => p.id === jobProfileId);
  if (!position || position.salary_max === null || position.currency !== currency) return 0;
  return parseMoney(position.salary_max) ?? 0;
}

/** The budget of each team: `used` is the top of the salary range of its filled and open seats' positions. */
function budgetRows(rows: TeamBudgetRow[], seats: Seat[], positions: Position[]) {
  return rows.map((row) => {
    let used = 0;
    if (row.currency !== null) {
      for (const seat of seats) {
        if (seat.team_id === row.team_id) {
          used += seatBudgetAmount(seat.state, seat.job_profile_id, positions, row.currency);
        }
      }
    }
    const cap = row.cap === null ? null : parseMoney(row.cap);
    return {
      team_id: row.team_id,
      team_name: row.team_name,
      cap: row.cap,
      currency: row.currency,
      used: formatMoney(used),
      remaining: cap === null ? null : formatMoney(cap - used),
    };
  });
}

// ---------------------------------------------------------------------------------------------
// Reference checks (people_service.rs check_refs and check_department_refs)
// ---------------------------------------------------------------------------------------------

async function checkRefs(
  sql: Sql,
  department: string | null,
  team: string | null,
  manager: string | null,
  position: string | null,
): Promise<void> {
  for (const value of [department, team, manager, position]) {
    if (value !== null && !isUuid(value)) {
      fail(422, "unknown_reference", "A referenced id does not exist.");
    }
  }
  if (department !== null) {
    const found = (await listDepartments(sql)).some((d) => d.id === department);
    if (!found) fail(422, "unknown_department", "That department does not exist.");
  }
  if (team !== null) {
    const found = (await listTeams(sql)).find((t) => t.id === team);
    if (!found) fail(422, "unknown_team", "That team does not exist.");
    if (department !== null && found.department_id !== department) {
      fail(422, "team_department_mismatch", "The team belongs to a different department.");
    }
  }
  if (manager !== null && !(await getPerson(sql, manager))) {
    fail(422, "unknown_manager", "That manager does not exist.");
  }
  if (position !== null && !(await listPositions(sql)).some((p) => p.id === position)) {
    fail(422, "unknown_position", "That position does not exist.");
  }
}

async function checkDepartmentRefs(
  sql: Sql,
  parent: string | null,
  own: string | null,
  head: string | null,
): Promise<void> {
  if (parent !== null) {
    const departments = await listDepartments(sql);
    if (!isUuid(parent) || !departments.some((d) => d.id === parent)) {
      fail(422, "unknown_department", "The parent department does not exist.");
    }
    // Walk up from the parent: reaching the department being edited would make a loop.
    if (own !== null) {
      let cursor: string | null = parent;
      let steps = 0;
      while (cursor !== null) {
        if (cursor === own || steps > 64) {
          fail(422, "department_cycle", "That parent would make a loop.");
        }
        const current: string = cursor;
        cursor = departments.find((d) => d.id === current)?.parent_department_id ?? null;
        steps += 1;
      }
    }
  }
  if (head !== null && (!isUuid(head) || !(await getPerson(sql, head)))) {
    fail(422, "unknown_head", "The head of department does not exist.");
  }
}

// ---------------------------------------------------------------------------------------------
// Seats (people_seats.rs resolve, check_parent, salary)
// ---------------------------------------------------------------------------------------------

function checkParent(parent: string, selfId: string | null, seats: Seat[]): void {
  const first = seats.find((s) => s.id === parent);
  if (!first) invalid("reports_to_seat_id", "does not exist");
  if (first.state === SEAT_CLOSED) invalid("reports_to_seat_id", "is closed");
  let cursor: string | null = parent;
  for (let i = 0; i < MAX_CHAIN; i++) {
    if (cursor === null) return;
    if (selfId !== null && cursor === selfId) {
      conflict("reporting_loop", "That seat reports, through its chain, back to this seat.");
    }
    const current: string = cursor;
    cursor = seats.find((s) => s.id === current)?.reports_to_seat_id ?? null;
  }
  conflict("reporting_loop", "The reporting chain is too long.");
}

function salaryField(
  field: string,
  value: string | undefined,
  current: string | null,
): string | null {
  if (value === "") return null;
  if (value !== undefined) {
    const minor = parseMoney(value.trim());
    if (minor === null) invalid(field, "must be an amount such as 52000.00");
    return formatMoney(minor);
  }
  return current;
}

type SeatWrite = {
  team_id: string;
  job_profile_id: string;
  state: string;
  person_id: string;
  reports_to_seat_id: string;
};

/** Salary and currency of a position: absent keeps the current value, "" clears it. */
type Salary = {
  salary_min: string | null;
  salary_max: string | null;
  currency: string | null;
};

function resolveSalary(body: Body, current: Salary | null): Salary {
  const min = salaryField("salary_min", body.salary_min, current?.salary_min ?? null);
  const max = salaryField("salary_max", body.salary_max, current?.salary_max ?? null);
  if (min !== null && max !== null && (parseMoney(min) ?? 0) > (parseMoney(max) ?? 0)) {
    invalid("salary_max", "must be at least salary_min");
  }
  let currency: string | null;
  if (body.currency === undefined) {
    currency = current?.currency ?? null;
  } else if (body.currency === "") {
    currency = null;
  } else {
    const code = currencyCode(body.currency);
    if (code === null) invalid("currency", "must be a code such as GBP");
    currency = code;
  }
  if ((min !== null || max !== null) && currency === null) {
    invalid("currency", "is required with a salary");
  }
  return { salary_min: min, salary_max: max, currency };
}

/** Refuses a seat write that sends a field which now belongs to the position (decision 0042). */
function rejectPositionFields(body: Body): void {
  for (const key of SEAT_POSITION_FIELDS) {
    if (body[key] !== undefined) invalid(key, "belongs to the position; set it on the position");
  }
}

/** Resolves a seat write into the full row to store. `current` is the seat being updated (null on create). */
function resolveSeat(
  current: Seat | null,
  body: Body,
  teams: Team[],
  positions: Position[],
  seats: Seat[],
  person: (id: string) => Person | null,
): SeatWrite {
  const selfId = current === null ? null : current.id;

  let teamId: string;
  if (body.team_id === undefined) {
    if (current === null) invalid("team_id", "is required");
    teamId = current.team_id;
  } else if (body.team_id === "") {
    invalid("team_id", "is required");
  } else {
    if (!teams.some((t) => t.id === body.team_id)) invalid("team_id", "does not exist");
    teamId = body.team_id;
  }

  let jobProfileId: string;
  if (body.job_profile_id === undefined) {
    if (current === null) invalid("job_profile_id", "is required");
    jobProfileId = current.job_profile_id;
  } else if (body.job_profile_id === "") {
    invalid("job_profile_id", "is required");
  } else {
    if (!positions.some((p) => p.id === body.job_profile_id)) {
      invalid("job_profile_id", "does not exist");
    }
    jobProfileId = body.job_profile_id;
  }

  let reportsTo: string;
  if (body.reports_to_seat_id === undefined) {
    reportsTo = current?.reports_to_seat_id ?? "";
  } else if (body.reports_to_seat_id === "") {
    reportsTo = "";
  } else {
    checkParent(body.reports_to_seat_id, selfId, seats);
    reportsTo = body.reports_to_seat_id;
  }

  let personId: string;
  if (body.person_id === undefined) {
    personId = current?.person_id ?? "";
  } else if (body.person_id === "") {
    personId = "";
  } else {
    const value: string = body.person_id;
    if (!isUuid(value) || person(value)?.is_active !== true) {
      invalid("person_id", "is not an active person");
    }
    if (seats.some((s) => s.person_id === value && s.id !== selfId)) {
      conflict("person_seated", "This person already holds a seat.");
    }
    personId = value;
  }
  const hasPerson = personId !== "";

  let state: string;
  const requested: string | undefined = body.state;
  if (requested !== undefined && !SEAT_STATES.includes(requested)) {
    invalid("state", "is not a seat state");
  }
  if (requested === SEAT_CLOSED) {
    if (hasPerson) conflict("seat_filled", "Vacate the seat before closing it.");
    state = SEAT_CLOSED;
  } else if (requested === SEAT_FILLED) {
    if (!hasPerson) invalid("state", "a filled seat needs a person");
    state = SEAT_FILLED;
  } else if (requested !== undefined && hasPerson) {
    state = SEAT_FILLED;
  } else if (requested !== undefined) {
    state = requested;
  } else if (hasPerson) {
    state = SEAT_FILLED;
  } else if (current !== null && current.state === SEAT_FILLED) {
    state = SEAT_OPEN;
  } else {
    state = current === null ? SEAT_OPEN : current.state;
  }

  return {
    team_id: teamId,
    job_profile_id: jobProfileId,
    state,
    person_id: personId,
    reports_to_seat_id: reportsTo,
  };
}

/**
 * Refuses a seat write that takes the team's used budget above its cap. `used` counts every filled and
 * open seat in the team, this one included at its position's salary_max (the seat's own old value is left out).
 * A team with no budget is never refused.
 */
function checkBudget(
  input: SeatWrite,
  selfId: string | null,
  seats: Seat[],
  positions: Position[],
  budgets: TeamBudgetRow[],
): void {
  const budget = budgets.find((b) => b.team_id === input.team_id);
  if (!budget || budget.cap === null || budget.currency === null) return;
  const cap = parseMoney(budget.cap);
  if (cap === null) return;
  let used = seatBudgetAmount(input.state, input.job_profile_id, positions, budget.currency);
  for (const seat of seats) {
    if (seat.team_id !== input.team_id || seat.id === selfId) continue;
    used += seatBudgetAmount(seat.state, seat.job_profile_id, positions, budget.currency);
  }
  if (used > cap) conflict("over_budget", "This team's budget would be exceeded.");
}

/** Loads what resolveSeat needs, resolves a write and checks the team budget. */
async function resolveFor(sql: Sql, current: Seat | null, body: Body): Promise<SeatWrite> {
  const teams = await listTeams(sql);
  const positions = await listPositions(sql);
  const seats = await listSeats(sql);
  const budgets = await listTeamBudgets(sql);
  const people = new Map<string, Person>();
  const personId: string | undefined = body.person_id;
  if (personId && isUuid(personId)) {
    const found = await getPerson(sql, personId);
    if (found) people.set(personId, found);
  }
  const input = resolveSeat(current, body, teams, positions, seats, (id) => people.get(id) ?? null);
  checkBudget(input, current?.id ?? null, seats, positions, budgets);
  return input;
}

/** Inserts a seat; a constraint violation is `seat_conflict`, as in write_seat. */
async function insertSeat(sql: Sql, input: SeatWrite): Promise<string> {
  try {
    const rows: Row[] = await sql`
      INSERT INTO seats (team_id, job_profile_id, state, person_id, reports_to_seat_id)
      VALUES (${input.team_id}::text::uuid, ${input.job_profile_id}::text::uuid, ${input.state}::text,
              NULLIF(${input.person_id}::text, '')::uuid, NULLIF(${input.reports_to_seat_id}::text, '')::uuid)
      RETURNING id::text AS id`;
    return String(rows[0]?.id);
  } catch (err) {
    if (isConstraint(err)) conflict("seat_conflict", "This seat conflicts with another seat.");
    throw err;
  }
}

// ---------------------------------------------------------------------------------------------
// Routes: users and roles
// ---------------------------------------------------------------------------------------------

/** POST /admin/users */
admin.post("/admin/users", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const body = await readBody(
      c,
      [
        "email",
        "display_name",
        "title",
        "position_id",
        "department_id",
        "team_id",
        "manager_id",
        "start_date",
      ],
      [],
      ["email", "display_name"],
    );
    // The company domain is checked before anything is created, so a rejected address never reaches Auth0.
    const email = companyAddressField("email", body.email);
    const displayName = required("display_name", body.display_name, 200);
    const title = text("title", body.title, 200);
    const positionId = emptyToNull(body.position_id);
    const departmentId = emptyToNull(body.department_id);
    const teamId = emptyToNull(body.team_id);
    const managerId = emptyToNull(body.manager_id);
    const startDate = date("start_date", body.start_date);

    const sql = getDb().$client;
    await checkRefs(sql, departmentId, teamId, managerId, positionId);
    if (await sql.begin((tx) => addressTaken(tx, email))) {
      conflict("email_taken", "Another person already has this email.");
    }

    // The Auth0 account comes first; the employees row is inserted only once it exists, so a failed
    // Auth0 call leaves no row behind.
    const tempPassword = temporaryPassword();
    let token: string;
    let account: { userId: string; created: boolean };
    try {
      token = await managementToken();
      account = await createEmployeeAccount(token, email, displayName, tempPassword);
    } catch (err) {
      console.error(
        "space people-admin: Auth0 account create failed",
        err instanceof Auth0Error ? err.message : "unexpected error",
      );
      return fail(502, "auth0_error", "The sign-in account could not be created. Try again.");
    }

    let id: string;
    try {
      // The employee and their user inbox are written in one transaction. The advisory lock and the
      // re-check stop a parallel request taking the address between the check above and this insert.
      id = await sql.begin(async (tx) => {
        await lockAddress(tx, email);
        if (await addressTaken(tx, email)) {
          conflict("email_taken", "Another person already has this email.");
        }
        const rows: Row[] = await tx`
          INSERT INTO employees (email, name, title, position_id, department_id, team_id, manager_id, start_date, auth0_id)
          VALUES (${email}::text, ${displayName}::text, NULLIF(${title ?? ""}::text, ''),
                  NULLIF(${positionId ?? ""}::text, '')::uuid, NULLIF(${departmentId ?? ""}::text, '')::uuid,
                  NULLIF(${teamId ?? ""}::text, '')::uuid, NULLIF(${managerId ?? ""}::text, '')::uuid,
                  NULLIF(${startDate ?? ""}::text, '')::date, ${account.userId}::text)
          RETURNING id::text AS id`;
        const newId = String(rows[0]?.id);
        await tx`
          INSERT INTO mail_inboxes (address, display_name, kind, user_id)
          VALUES (${email}::text, ${displayName}::text, 'user', ${newId}::text::uuid)`;
        return newId;
      });
    } catch (err) {
      // Roll back only an account this request created; a reused account belongs to someone already.
      if (account.created) {
        try {
          await deleteAccount(token, account.userId);
        } catch (rollbackErr) {
          console.error(
            "space people-admin: Auth0 rollback failed",
            rollbackErr instanceof Auth0Error ? rollbackErr.message : "unexpected error",
          );
        }
      }
      if (err instanceof Failure) throw err;
      if (isConstraint(err)) conflict("email_taken", "Another person already has this email.");
      throw err;
    }

    const created = await getPerson(sql, id);
    if (!created) throw new Error("created person not found");
    await record({
      actorId: actor.id,
      area: "people",
      action: "user.invite",
      targetKind: "employee",
      targetId: id,
      detail: {
        email,
        display_name: displayName,
        title,
        position_id: positionId,
        department_id: departmentId,
        team_id: teamId,
        manager_id: managerId,
        start_date: startDate,
        auth0_account_created: account.created,
      },
      ...requestMeta(c),
    });
    return c.json({ ...profile(created), temporary_password: tempPassword }, 201, {
      "Cache-Control": "no-store",
    });
  }),
);

/** GET /admin/users: the directory's paging and search, with deactivated people too. */
admin.get("/admin/users", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const q = c.req.query("q")?.trim() ?? "";
    const team = uuidParam(c.req.query("team"));
    const department = uuidParam(c.req.query("department"));
    const after = uuidParam(c.req.query("cursor"));
    const limit = pageLimit(c.req.query("limit"));

    const sql = getDb().$client;
    const rows = await listPeople(
      sql,
      { q: q === "" ? null : q, team, department, includeInactive: true },
      after,
      limit + 1,
    );
    let items = rows;
    let nextCursor: string | null = null;
    if (rows.length > limit) {
      items = rows.slice(0, limit);
      const last = items[items.length - 1];
      nextCursor = last ? last.id : null;
    }
    return c.json({ items: items.map(profile), next_cursor: nextCursor }, 200, {
      "Cache-Control": "no-store",
    });
  }),
);

/** PATCH /admin/users/:id */
admin.patch("/admin/users/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    if (!isUuid(id)) notFound("There is no such person.");
    const sql = getDb().$client;
    const current = await getPerson(sql, id);
    if (!current) notFound("There is no such person.");

    const body = await readBody(
      c,
      ["title", "position_id", "department_id", "team_id", "manager_id", "start_date"],
      ["is_active"],
    );
    // An admin cannot deactivate their own account (the last admin would be locked out).
    if (body.is_active === false && actor.id === id) {
      conflict("self_deactivation", "An admin cannot deactivate their own account.");
    }
    const patch = {
      title: text("title", body.title, 200),
      position_id: body.position_id as string | undefined,
      department_id: body.department_id as string | undefined,
      team_id: body.team_id as string | undefined,
      manager_id: body.manager_id as string | undefined,
      start_date: date("start_date", body.start_date),
      is_active: body.is_active as boolean | undefined,
    };
    const effectiveDepartment = pick(patch.department_id, current.department_id);
    const effectiveTeam = pick(patch.team_id, current.team_id);
    const effectiveManager = pick(patch.manager_id, current.manager_id);
    const effectivePosition = pick(patch.position_id, current.position_id);
    await checkRefs(sql, effectiveDepartment, effectiveTeam, effectiveManager, effectivePosition);

    // Manager changes: a person cannot manage themselves, and the new manager cannot sit under them.
    if (patch.manager_id !== undefined && patch.manager_id !== "") {
      const newManager = patch.manager_id;
      if (newManager === id) fail(422, "manager_is_self", "A person cannot be their own manager.");
      const above = await managerChain(sql, newManager);
      if (above.some((p) => p.id === id)) {
        fail(422, "manager_cycle", "That manager reports to this person.");
      }
    }

    // A team moved to another department would leave its members in the wrong one.
    if (
      patch.department_id !== undefined &&
      patch.department_id !== "" &&
      effectiveDepartment !== current.department_id &&
      effectiveTeam !== null &&
      patch.team_id === undefined
    ) {
      fail(422, "team_department_mismatch", "Move the person to a team in the new department too.");
    }

    const title = patch.title ?? null;
    const positionId = patch.position_id ?? null;
    const departmentId = patch.department_id ?? null;
    const teamId = patch.team_id ?? null;
    const managerId = patch.manager_id ?? null;
    const startDate = patch.start_date ?? null;
    const isActive = patch.is_active ?? null;
    // This route cannot change the email, so the mailbox is not touched here. Deactivating or reactivating a
    // person leaves their user inbox and its aliases as they are: mail keeps arriving until the person is
    // removed (DELETE), which archives the inbox.
    const rows: Row[] = await sql`
      UPDATE employees SET
        title = CASE WHEN ${title}::text IS NULL THEN title ELSE NULLIF(${title}::text, '') END,
        position_id = CASE WHEN ${positionId}::text IS NULL THEN position_id ELSE NULLIF(${positionId}::text, '')::uuid END,
        department_id = CASE WHEN ${departmentId}::text IS NULL THEN department_id ELSE NULLIF(${departmentId}::text, '')::uuid END,
        team_id = CASE WHEN ${teamId}::text IS NULL THEN team_id ELSE NULLIF(${teamId}::text, '')::uuid END,
        manager_id = CASE WHEN ${managerId}::text IS NULL THEN manager_id ELSE NULLIF(${managerId}::text, '')::uuid END,
        start_date = CASE WHEN ${startDate}::text IS NULL THEN start_date ELSE NULLIF(${startDate}::text, '')::date END,
        is_active = COALESCE(${isActive}::bool, is_active),
        updated_at = now()
      WHERE id = ${id}::text::uuid AND deleted_at IS NULL
      RETURNING id::text AS id`;
    if (rows.length === 0) notFound("There is no such person.");
    const updated = await getPerson(sql, id);
    if (!updated) notFound("There is no such person.");
    const before = current as unknown as Record<string, unknown>;
    const after = updated as unknown as Record<string, unknown>;
    const changes: Record<string, { before: unknown; after: unknown }> = {};
    for (const field of PATCHABLE) {
      if (before[field] !== after[field]) {
        changes[field] = { before: before[field], after: after[field] };
      }
    }
    if (Object.keys(changes).length > 0) {
      const deactivated = changes["is_active"];
      const action =
        deactivated === undefined
          ? "user.update"
          : after["is_active"] === false
            ? "user.deactivate"
            : "user.reactivate";
      await record({
        actorId: actor.id,
        area: "people",
        action,
        targetKind: "employee",
        targetId: id,
        detail: { email: updated.email, changes },
        ...requestMeta(c),
      });
    }
    return c.json(profile(updated), 200, { "Cache-Control": "no-store" });
  }),
);

/** The person's active user inbox, if they have one (one active inbox per user). */
async function activeUserInbox(
  sql: Sql,
  userId: string,
): Promise<{ id: string; address: string } | null> {
  const rows: Row[] = await sql`
    SELECT id::text AS id, address FROM mail_inboxes
     WHERE user_id = ${userId}::text::uuid AND archived_at IS NULL
     LIMIT 1`;
  const row = rows[0];
  return row ? { id: String(row.id), address: String(row.address) } : null;
}

/**
 * Checks the inbox that a removed person's mail is forwarded to: it must be an active inbox other than the
 * person's own, and the request is refused (422) before any write or Auth0 call otherwise.
 */
async function checkForwardTarget(sql: Sql, target: string, ownInboxId: string): Promise<string> {
  const id = target.trim();
  if (!isUuid(id) || id.toLowerCase() === ownInboxId) {
    fail(422, "invalid_forward_inbox", "forward_inbox_id must be another active inbox.");
  }
  const rows: Row[] = await sql`
    SELECT archived_at FROM mail_inboxes WHERE id = ${id}::text::uuid`;
  if (rows.length === 0 || rows[0].archived_at !== null) {
    fail(422, "invalid_forward_inbox", "forward_inbox_id must be another active inbox.");
  }
  return id.toLowerCase();
}

/**
 * DELETE /admin/users/:id: removes a person. The row is kept but soft-deleted and deactivated; its email
 * and Auth0 id are freed (both are unique) so the same person can be created again. The Auth0 account is
 * deleted after the row changes; a failure there is logged and the delete still succeeds.
 *
 * Body `{ forward_inbox_id }`: required when the person has an active user inbox (400 otherwise), and must be
 * another active inbox (422). In the same transaction the inbox is archived (its mail is kept), its aliases
 * move to the target, and an alias from the old address to the target is created, all before the email is
 * rewritten.
 */
admin.delete("/admin/users/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    if (!isUuid(id)) notFound("There is no such person.");
    const sql = getDb().$client;
    const current = await getPerson(sql, id);
    if (!current) notFound("There is no such person.");
    if (actor.id === id) fail(409, "cannot_delete_self", "You cannot delete yourself.");

    // Every check on the request happens before the transaction and before any Auth0 call.
    const body = await readOptionalBody(c, ["forward_inbox_id"]);
    const mailbox = await activeUserInbox(sql, id);
    let forwardTo: string | null = null;
    if (mailbox !== null) {
      const raw: string | undefined = body.forward_inbox_id;
      if (raw === undefined || raw.trim() === "") {
        badRequest(
          "forward_inbox_id is required: the person's mail is forwarded to another active inbox.",
        );
      }
      forwardTo = await checkForwardTarget(sql, raw as string, mailbox.id);
    }

    const auth0Id = await sql.begin(async (tx) => {
      const rows: Row[] = await tx`
        SELECT auth0_id FROM employees WHERE id = ${id}::text::uuid AND deleted_at IS NULL`;
      if (rows.length === 0) notFound("There is no such person.");
      // The inbox is archived (its mail is kept), its aliases move to the forwarding inbox, and the old
      // address becomes an alias of that inbox. This runs before the email is rewritten below.
      if (mailbox !== null && forwardTo !== null) {
        await lockAddress(tx, mailbox.address);
        const target: Row[] = await tx`
          SELECT archived_at FROM mail_inboxes WHERE id = ${forwardTo}::text::uuid FOR SHARE`;
        if (target.length === 0 || target[0].archived_at !== null) {
          fail(422, "invalid_forward_inbox", "forward_inbox_id must be another active inbox.");
        }
        const archived: Row[] = await tx`
          UPDATE mail_inboxes SET archived_at = now()
           WHERE id = ${mailbox.id}::text::uuid AND archived_at IS NULL
          RETURNING id`;
        if (archived.length === 0)
          conflict("inbox_changed", "This person's inbox changed. Try again.");
        const taken: Row[] = await tx`
          SELECT 1 FROM mail_aliases WHERE address = ${mailbox.address}::text LIMIT 1`;
        if (taken.length > 0)
          conflict("address_taken", "An alias already uses this person's address.");
        await tx`
          UPDATE mail_aliases SET inbox_id = ${forwardTo}::text::uuid
           WHERE inbox_id = ${mailbox.id}::text::uuid`;
        await tx`
          INSERT INTO mail_aliases (address, inbox_id)
          VALUES (${mailbox.address}::text, ${forwardTo}::text::uuid)`;
      }
      await tx`UPDATE seats SET person_id = NULL, state = CASE WHEN state = 'filled' THEN 'open' ELSE state END WHERE person_id = ${id}::text::uuid`;
      await tx`UPDATE employees SET manager_id = NULL WHERE manager_id = ${id}::text::uuid`;
      await tx`DELETE FROM user_roles WHERE user_id = ${id}::text::uuid`;
      await tx`
        UPDATE employees SET deleted_at = now(), is_active = false, auth0_id = NULL,
               email = ${id}::text || '@deleted.invalid'
         WHERE id = ${id}::text::uuid`;
      return str(rows[0]?.auth0_id);
    });

    await record({
      actorId: actor.id,
      area: "people",
      action: "user.delete",
      targetKind: "employee",
      targetId: id,
      detail: {
        email: current.email,
        display_name: current.display_name,
        roles: current.roles,
        forwarded_to_inbox: forwardTo,
        auth0_account_deleted: auth0Id !== null,
      },
      ...requestMeta(c),
    });

    if (auth0Id !== null) {
      try {
        const token = await managementToken();
        await deleteAccount(token, auth0Id);
      } catch (err) {
        console.error(
          "space people-admin: Auth0 account delete failed",
          err instanceof Auth0Error ? err.message : "unexpected error",
        );
      }
    }
    return c.body(null, 204, { "Cache-Control": "no-store" });
  }),
);

/** Grants (PUT) or revokes (DELETE) a role on a person. */
async function setRole(c: Context, grant: boolean): Promise<Response> {
  const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
  if (isResponse(actor)) return actor;
  const id = c.req.param("id") ?? "";
  const role = c.req.param("role") ?? "";
  if (!ROLES.includes(role)) notFound("There is no such role.");
  if (!isUuid(id)) notFound("There is no such person.");
  const sql = getDb().$client;
  const subject = await getPerson(sql, id);
  if (!subject) notFound("There is no such person.");
  if (!grant && role === ROLE_ADMIN && subject.roles.includes(ROLE_ADMIN)) {
    const admins = await peopleWithRole(sql, ROLE_ADMIN);
    if (admins.length <= 1) conflict("last_admin", "The last admin cannot lose the admin role.");
  }
  const exists: Row[] = await sql`
    SELECT 1 FROM employees WHERE id = ${id}::text::uuid AND deleted_at IS NULL`;
  if (exists.length === 0) throw new Error("role target not found");
  if (grant) {
    await sql`
      INSERT INTO user_roles (user_id, role) VALUES (${id}::text::uuid, ${role}::text)
      ON CONFLICT DO NOTHING`;
  } else {
    await sql`
      DELETE FROM user_roles WHERE user_id = ${id}::text::uuid AND role = ${role}::text`;
  }
  const updated = await getPerson(sql, id);
  if (!updated) notFound("There is no such person.");
  await record({
    actorId: actor.id,
    area: "roles",
    action: grant ? "role.grant" : "role.revoke",
    targetKind: "employee",
    targetId: id,
    detail: {
      email: subject.email,
      role,
      roles_before: subject.roles,
      roles_after: updated.roles,
    },
    ...requestMeta(c),
  });
  return c.json(profile(updated), 200, { "Cache-Control": "no-store" });
}

admin.put("/admin/users/:id/roles/:role", (c) => handle(c, () => setRole(c, true)));
admin.delete("/admin/users/:id/roles/:role", (c) => handle(c, () => setRole(c, false)));

/** GET /admin/roles: the members of each role. */
admin.get("/admin/roles", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const sql = getDb().$client;
    const out = [];
    for (const role of ROLES) {
      const members = await peopleWithRole(sql, role);
      out.push({ role, members: members.map(summary) });
    }
    return c.json(out, 200, { "Cache-Control": "no-store" });
  }),
);

// ---------------------------------------------------------------------------------------------
// Routes: departments
// ---------------------------------------------------------------------------------------------

/** POST /admin/departments */
admin.post("/admin/departments", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const body = await readBody(c, ["name", "parent_department_id", "head_id"]);
    const name = required("name", body.name, 100);
    const parent = emptyToNull(body.parent_department_id);
    const head = emptyToNull(body.head_id);
    const sql = getDb().$client;
    await checkDepartmentRefs(sql, parent, null, head);
    const rows: Row[] = await sql`
      INSERT INTO departments (name, parent_department_id, head_id)
      VALUES (${name}::text, NULLIF(${parent ?? ""}::text, '')::uuid, NULLIF(${head ?? ""}::text, '')::uuid)
      RETURNING id::text AS id, name, parent_department_id::text AS parent_department_id, head_id::text AS head_id`;
    const row = rows[0];
    if (!row) throw new Error("department insert returned no row");
    // A new department has no members yet, so its count is zero.
    const created = {
      id: String(row.id),
      name: String(row.name),
      parent_department_id: str(row.parent_department_id),
      head_id: str(row.head_id),
      member_count: 0,
    };
    return c.json(created, 201, { "Cache-Control": "no-store" });
  }),
);

/** PATCH /admin/departments/:id */
admin.patch("/admin/departments/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    const sql = getDb().$client;
    const existing = (await listDepartments(sql)).find((d) => d.id === id);
    if (!existing) notFound("There is no such department.");
    const body = await readBody(c, ["name", "parent_department_id", "head_id"]);
    const name = body.name === undefined ? undefined : required("name", body.name, 100);
    const parent: string | undefined = body.parent_department_id;
    const head: string | undefined = body.head_id;
    await checkDepartmentRefs(sql, emptyToNull(parent), existing.id, emptyToNull(head));
    const rows: Row[] = await sql`
      UPDATE departments SET
        name = COALESCE(${name ?? null}::text, name),
        parent_department_id = CASE WHEN ${parent ?? null}::text IS NULL THEN parent_department_id
                                    ELSE NULLIF(${parent ?? null}::text, '')::uuid END,
        head_id = CASE WHEN ${head ?? null}::text IS NULL THEN head_id
                       ELSE NULLIF(${head ?? null}::text, '')::uuid END
      WHERE id = ${id}::text::uuid
      RETURNING id::text AS id`;
    if (rows.length === 0) notFound("There is no such department.");
    const updated = (await listDepartments(sql)).find((d) => d.id === id);
    if (!updated) notFound("There is no such department.");
    return c.json(updated, 200, { "Cache-Control": "no-store" });
  }),
);

/** DELETE /admin/departments/:id */
admin.delete("/admin/departments/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    const sql = getDb().$client;
    const flat = await listDepartments(sql);
    const target = (await listDepartments(sql, id)).find((d) => d.id === id);
    if (!target) notFound("There is no such department.");
    if (target.member_count > 0) {
      conflict("department_has_members", "Move the people out of this department first.");
    }
    const child = flat.some((d) => d.parent_department_id === id);
    const hasTeam = (await listTeams(sql)).some((t) => t.department_id === id);
    if (child || hasTeam) {
      conflict("department_in_use", "Move or delete its child departments and teams first.");
    }
    let deleted: Row[];
    try {
      deleted =
        await sql`DELETE FROM departments WHERE id = ${id}::text::uuid RETURNING id::text AS id`;
    } catch (err) {
      if (isConstraint(err)) conflict("department_in_use", "This department is still referenced.");
      throw err;
    }
    if (deleted.length === 0) notFound("There is no such department.");
    return c.json({ ok: true }, 200, { "Cache-Control": "no-store" });
  }),
);

// ---------------------------------------------------------------------------------------------
// Routes: teams and team budgets
// ---------------------------------------------------------------------------------------------

/** POST /admin/teams */
admin.post("/admin/teams", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const body = await readBody(c, ["name", "department_id", "lead_id"]);
    const name = required("name", body.name, 100);
    const department = required("department_id", body.department_id, 36);
    const lead = emptyToNull(body.lead_id);
    const sql = getDb().$client;
    await checkRefs(sql, department, null, lead, null);
    let rows: Row[];
    try {
      rows = await sql`
        INSERT INTO teams (name, department_id, lead_id)
        VALUES (${name}::text, ${department}::text::uuid, NULLIF(${lead ?? ""}::text, '')::uuid)
        RETURNING id::text AS id`;
    } catch (err) {
      if (isConstraint(err))
        conflict("team_name_taken", "A team with that name already exists in this department.");
      throw err;
    }
    const id = String(rows[0]?.id);
    const created = (await listTeams(sql, id)).find((t) => t.id === id);
    if (!created) throw new Error("created team not found");
    return c.json(created, 201, { "Cache-Control": "no-store" });
  }),
);

/** PATCH /admin/teams/:id */
admin.patch("/admin/teams/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    const sql = getDb().$client;
    const existing = (await listTeams(sql, id)).find((t) => t.id === id);
    if (!existing) notFound("There is no such team.");
    const body = await readBody(c, ["name", "department_id", "lead_id"]);
    const name = body.name === undefined ? undefined : required("name", body.name, 100);
    const department = emptyToNull(body.department_id);
    const lead: string | undefined = body.lead_id;
    const moving = department !== null && department !== existing.department_id;
    if (moving && existing.member_count > 0) {
      conflict("team_has_members", "Move the members out of this team first.");
    }
    await checkRefs(sql, department ?? existing.department_id, null, emptyToNull(lead), null);
    const rows: Row[] = await sql`
      UPDATE teams SET
        name = COALESCE(${name ?? null}::text, name),
        department_id = COALESCE(NULLIF(${department ?? ""}::text, '')::uuid, department_id),
        lead_id = CASE WHEN ${lead ?? null}::text IS NULL THEN lead_id
                       ELSE NULLIF(${lead ?? null}::text, '')::uuid END
      WHERE id = ${id}::text::uuid
      RETURNING id::text AS id`;
    if (rows.length === 0) notFound("There is no such team.");
    const updated = (await listTeams(sql, id)).find((t) => t.id === id);
    if (!updated) notFound("There is no such team.");
    return c.json(updated, 200, { "Cache-Control": "no-store" });
  }),
);

/** DELETE /admin/teams/:id */
admin.delete("/admin/teams/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    const sql = getDb().$client;
    const team = (await listTeams(sql, id)).find((t) => t.id === id);
    if (!team) notFound("There is no such team.");
    if (team.member_count > 0) {
      conflict("team_has_members", "Move the members out of this team first.");
    }
    let deleted: Row[];
    try {
      deleted = await sql`DELETE FROM teams WHERE id = ${id}::text::uuid RETURNING id::text AS id`;
    } catch (err) {
      if (isConstraint(err)) conflict("team_in_use", "This team is still referenced.");
      throw err;
    }
    if (deleted.length === 0) notFound("There is no such team.");
    return c.json({ ok: true }, 200, { "Cache-Control": "no-store" });
  }),
);

/** PUT /admin/teams/:id/budget. `cap` is required; an empty `cap` removes the budget. */
admin.put("/admin/teams/:id/budget", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    const body = await readBody(c, ["cap", "currency"]);
    if (body.cap === undefined) {
      invalid("cap", "is required (send an empty string to remove the budget)");
    }
    const capText = String(body.cap).trim();
    let cap = "";
    let currency = "";
    if (capText !== "") {
      const minor = parseMoney(capText);
      if (minor === null || minor <= 0)
        invalid("cap", "must be a positive amount such as 52000.00");
      const code = body.currency === undefined ? null : currencyCode(String(body.currency));
      if (code === null) invalid("currency", "must be a code such as GBP");
      cap = formatMoney(minor);
      currency = code;
    }
    const sql = getDb().$client;
    const changed: Row[] = await sql`
      UPDATE teams SET
        budget_cap = CASE WHEN ${cap}::text = '' THEN NULL ELSE ${cap}::text::numeric END,
        budget_currency = CASE WHEN ${cap}::text = '' THEN NULL ELSE ${currency}::text END
      WHERE id = ${id}::text::uuid
      RETURNING id::text AS id`;
    if (changed.length === 0) notFound("There is no such team.");
    const row = (await listTeamBudgets(sql)).find((r) => r.team_id === id);
    if (!row) notFound("There is no such team.");
    const seats = await listSeats(sql);
    const positions = await listPositions(sql);
    const budget = budgetRows([row], seats, positions)[0];
    return c.json(budget, 200, { "Cache-Control": "no-store" });
  }),
);

/** GET /admin/team-budgets: every team's cap, used and remaining. Admin or HR. */
admin.get("/admin/team-budgets", (c) =>
  handle(c, async () => {
    const viewer = await gate(c, [ROLE_ADMIN, ROLE_HR], MONEY_DENIED);
    if (isResponse(viewer)) return viewer;
    const sql = getDb().$client;
    const rows = await listTeamBudgets(sql);
    const seats = await listSeats(sql);
    const positions = await listPositions(sql);
    return c.json(budgetRows(rows, seats, positions), 200, { "Cache-Control": "no-store" });
  }),
);

// ---------------------------------------------------------------------------------------------
// Routes: positions
// ---------------------------------------------------------------------------------------------

/** POST /admin/positions */
admin.post("/admin/positions", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const body = await readBody(c, POSITION_FIELDS);
    const title = required("title", body.title, 120);
    const level = text("level", body.level, 60);
    const description = text("description", body.description, 2000);
    const salary = resolveSalary(body, null);
    const sql = getDb().$client;
    const rows: Row[] = await sql`
      INSERT INTO positions (title, level, description, salary_min, salary_max, currency)
      VALUES (${title}::text, ${level ?? ""}::text, ${description ?? ""}::text,
              NULLIF(${salary.salary_min ?? ""}::text, '')::numeric,
              NULLIF(${salary.salary_max ?? ""}::text, '')::numeric,
              NULLIF(${salary.currency ?? ""}::text, ''))
      RETURNING id::text AS id`;
    const id = String(rows[0]?.id);
    const created = (await listPositions(sql, id)).find((p) => p.id === id);
    if (!created) throw new Error("created position not found");
    return c.json(created, 201, { "Cache-Control": "no-store" });
  }),
);

/** PATCH /admin/positions/:id. `title` stays required. */
admin.patch("/admin/positions/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    const sql = getDb().$client;
    const current = (await listPositions(sql)).find((p) => p.id === id);
    if (!current) notFound("There is no such position.");
    const body = await readBody(c, POSITION_FIELDS);
    const title = text("title", body.title, 120);
    if (title === undefined || title === "") invalid("title", "is required");
    const level = text("level", body.level, 60);
    const description = text("description", body.description, 2000);
    const salary = resolveSalary(body, current);
    const rows: Row[] = await sql`
      UPDATE positions SET
        title = COALESCE(${title}::text, title),
        level = COALESCE(${level ?? null}::text, level),
        description = COALESCE(${description ?? null}::text, description),
        salary_min = NULLIF(${salary.salary_min ?? ""}::text, '')::numeric,
        salary_max = NULLIF(${salary.salary_max ?? ""}::text, '')::numeric,
        currency = NULLIF(${salary.currency ?? ""}::text, '')
      WHERE id = ${id}::text::uuid
      RETURNING id::text AS id`;
    if (rows.length === 0) notFound("There is no such position.");
    const updated = (await listPositions(sql)).find((p) => p.id === id);
    if (!updated) notFound("There is no such position.");
    return c.json(updated, 200, { "Cache-Control": "no-store" });
  }),
);

/** DELETE /admin/positions/:id */
admin.delete("/admin/positions/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    const sql = getDb().$client;
    const position = (await listPositions(sql, id)).find((p) => p.id === id);
    if (!position) notFound("There is no such position.");
    if (position.seat_count > 0) conflict("position_in_use", "Seats still use this position.");
    let deleted: Row[];
    try {
      deleted =
        await sql`DELETE FROM positions WHERE id = ${id}::text::uuid RETURNING id::text AS id`;
    } catch (err) {
      if (isConstraint(err)) conflict("position_in_use", "This position is still referenced.");
      throw err;
    }
    if (deleted.length === 0) notFound("There is no such position.");
    return c.json({ ok: true }, 200, { "Cache-Control": "no-store" });
  }),
);

// ---------------------------------------------------------------------------------------------
// Routes: seats
// ---------------------------------------------------------------------------------------------

/** GET /admin/seats: every seat with its money. Admin or HR. */
admin.get("/admin/seats", (c) =>
  handle(c, async () => {
    const viewer = await gate(c, [ROLE_ADMIN, ROLE_HR], MONEY_DENIED);
    if (isResponse(viewer)) return viewer;
    const sql = getDb().$client;
    return c.json(await listSeats(sql), 200, { "Cache-Control": "no-store" });
  }),
);

/** POST /admin/seats */
admin.post("/admin/seats", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const body = await readBody(c, [...SEAT_FIELDS, ...SEAT_POSITION_FIELDS]);
    rejectPositionFields(body);
    const sql = getDb().$client;
    const input = await resolveFor(sql, null, body);
    const id = await insertSeat(sql, input);
    await syncSeatedPeople(sql);
    const created = (await listSeats(sql, id)).find((s) => s.id === id);
    if (!created) throw new Error("created seat not found");
    return c.json(created, 201, { "Cache-Control": "no-store" });
  }),
);

/** PATCH /admin/seats/:id. Absent fields keep their value; "" clears. */
admin.patch("/admin/seats/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    const sql = getDb().$client;
    const current = (await listSeats(sql)).find((s) => s.id === id);
    if (!current) notFound("There is no such seat.");
    const body = await readBody(c, [...SEAT_FIELDS, ...SEAT_POSITION_FIELDS]);
    rejectPositionFields(body);
    const input = await resolveFor(sql, current, body);
    let rows: Row[];
    try {
      rows = await sql`
        UPDATE seats SET
          team_id = ${input.team_id}::text::uuid,
          job_profile_id = ${input.job_profile_id}::text::uuid,
          state = ${input.state}::text,
          person_id = CASE WHEN ${input.person_id}::text = '' THEN NULL
                           ELSE ${input.person_id}::text::uuid END,
          reports_to_seat_id = CASE WHEN ${input.reports_to_seat_id}::text = '' THEN NULL
                                    ELSE ${input.reports_to_seat_id}::text::uuid END
        WHERE id = ${id}::text::uuid
        RETURNING id::text AS id`;
    } catch (err) {
      if (isConstraint(err)) conflict("seat_conflict", "This seat conflicts with another seat.");
      throw err;
    }
    await syncSeatedPeople(sql);
    if (rows.length === 0) notFound("There is no such seat.");
    const updated = (await listSeats(sql)).find((s) => s.id === id);
    if (!updated) notFound("There is no such seat.");
    return c.json(updated, 200, { "Cache-Control": "no-store" });
  }),
);

/** DELETE /admin/seats/:id. A filled seat must be vacated first; a seat with reports must be moved first. */
admin.delete("/admin/seats/:id", (c) =>
  handle(c, async () => {
    const actor = await gate(c, [ROLE_ADMIN], ADMIN_DENIED);
    if (isResponse(actor)) return actor;
    const id = c.req.param("id") ?? "";
    const sql = getDb().$client;
    const seat = (await listSeats(sql)).find((s) => s.id === id);
    if (!seat) notFound("There is no such seat.");
    if (seat.state === SEAT_FILLED) conflict("seat_filled", "Vacate the seat before deleting it.");
    let deleted: Row[];
    try {
      deleted = await sql`DELETE FROM seats WHERE id = ${id}::text::uuid RETURNING id::text AS id`;
    } catch (err) {
      if (isConstraint(err)) conflict("seat_has_reports", "Other seats report to this seat.");
      throw err;
    }
    if (deleted.length === 0) notFound("There is no such seat.");
    await syncSeatedPeople(sql);
    return c.json({ ok: true }, 200, { "Cache-Control": "no-store" });
  }),
);

export default admin;
