/**
 * Rules of the game content routes that need no database (test/space-game-content.test.ts). The Rust core checks the
 * contents themselves; the server only checks that the bytes are the ones that were hashed and belong to the record.
 */
import { canonicalJson } from "./game-content-values.ts";

/** Largest type file or record, in characters. The largest are pages with a lot of text. */
export const BODY_MAX = 512 * 1024;
/** Largest image. */
export const IMAGE_MAX = 5 * 1024 * 1024;
/** Largest pack. */
export const PACK_MAX = 50 * 1024 * 1024;

export const KEY = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
export const HASH = /^[0-9a-f]{64}$/;

export async function sha256Hex(bytes: BufferSource): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Whether `body` is the text that `hash` was made from, and not too large. The error is a sentence. */
export async function bodyProblem(body: unknown, hash: unknown): Promise<string | null> {
  if (typeof body !== "string" || typeof hash !== "string") return "The contents are missing.";
  if (body.length > BODY_MAX) return `The contents are larger than ${BODY_MAX / 1024} KB.`;
  if ((await sha256Hex(new TextEncoder().encode(body))) !== hash) {
    return "The contents don't match their hash.";
  }
  return null;
}

export type Identity = { id: string; type: string; key: string; code: number | null };

/** The identity a record's contents claim, or null when they aren't a record. */
export function identityOf(body: string): Identity | null {
  let value: Record<string, unknown>;
  try {
    value = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return null;
  }
  const { id, type, key, code = null } = value ?? {};
  if (typeof id !== "string" || typeof type !== "string" || typeof key !== "string") return null;
  if (code !== null && !Number.isInteger(code)) return null;
  return { id, type, key, code: code as number | null };
}

export type TypeFacts = {
  name: string;
  /** Empty for a type that only describes a part of a record, which has no records of its own. */
  key: string;
  codes: { from: number; to: number } | null;
  /** Its records are still made in the game's editor. Space shows copies of them, which only an import changes. */
  preview: boolean;
  /** The fields of a page that are written together, by several people at once. Null for any other type. */
  page: PageFields | null;
};

/** The ids of a page's fields: its name, the words under it, and its text. */
export type PageFields = { title: string; summary: string | null; blocks: string };

function pageFields(type: Record<string, unknown>): PageFields | null {
  if (type["class"] !== "page" || !Array.isArray(type["field"])) return null;
  const fields = type["field"] as Record<string, unknown>[];
  const idOf = (found: Record<string, unknown> | undefined): string | null =>
    typeof found?.["id"] === "string" ? found["id"] : null;
  const words = (name: string) =>
    idOf(fields.find((f) => f["name"] === name && f["translated"] === true));
  const [title, blocks] = [words("title"), idOf(fields.find((f) => f["kind"] === "blocks"))];
  return title === null || blocks === null ? null : { title, summary: words("summary"), blocks };
}

/** The parts of a type file the server needs. */
export function typeFacts(body: string, id: string): TypeFacts | null {
  let value: Record<string, unknown>;
  try {
    value = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return null;
  }
  const { name, key = "", codes, preview = false } = value ?? {};
  if (value?.["id"] !== id || typeof name !== "string" || typeof key !== "string") return null;
  if (typeof preview !== "boolean") return null;
  const page = pageFields(value);
  if (codes === undefined) return { name, key, codes: null, preview, page };
  const { from, to } = codes as { from?: unknown; to?: unknown };
  if (!Number.isInteger(from) || !Number.isInteger(to)) return null;
  return { name, key, codes: { from: from as number, to: to as number }, preview, page };
}

/**
 * What someone may do besides reading, which every employee may: change drafts, upload types and choose ids, approve
 * candidates, make, test, publish and restore releases, and see what is limited to roles they don't have.
 */
export type Right = "edit" | "types" | "approve" | "release" | "moderate" | "all";
export type Rights = ReadonlySet<Right>;

const ROLE_RIGHTS: Record<string, readonly Right[]> = {
  admin: ["edit", "types", "approve", "release", "moderate", "all"],
  game_editor: ["edit"],
  game_schema_editor: ["edit", "types"],
  game_reviewer: ["approve"],
  release_manager: ["release"],
  game_see_all: ["all"],
};

/** The roles for game content that an admin can give. */
export const GAME_ROLES = Object.keys(ROLE_RIGHTS).filter((role) => role !== "admin");

/** What a person's roles allow. */
export const rightsOf = (roles: readonly string[]): Rights =>
  new Set(roles.flatMap((role) => (Object.hasOwn(ROLE_RIGHTS, role) ? ROLE_RIGHTS[role]! : [])));

/** The test slots: one for a fix to what is live, and one for the next bigger version. */
export type Slot = "hotfix" | "next";
export const isSlot = (value: unknown): value is Slot => value === "hotfix" || value === "next";

/** Where an image is kept in the private bucket, by the hash of its bytes. */
export const IMAGES = "game-content/images/";

const startsWith = (bytes: Uint8Array, at: number, text: string): boolean =>
  String.fromCharCode(...bytes.subarray(at, at + text.length)) === text;

/** What kind of picture the bytes are, read from the bytes themselves. Null for anything else. */
export function imageType(bytes: Uint8Array): "image/png" | "image/jpeg" | "image/webp" | null {
  if (startsWith(bytes, 0, "\x89PNG\r\n\x1a\n")) return "image/png";
  if (startsWith(bytes, 0, "\xff\xd8\xff")) return "image/jpeg";
  if (startsWith(bytes, 0, "RIFF") && startsWith(bytes, 8, "WEBP")) return "image/webp";
  return null;
}

/** Where a pack is kept in the private bucket. Packs are named by their hash, so one never changes. */
export const packKey = (hash: string): string => `game-content/packs/${hash}.json`;

/** A condition of the game, as packs write it. */
export type Gate =
  | { case: "all_of" | "any_of"; conditions?: Gate[] }
  | { case: "research_done"; research: string }
  | { case: "facility_tier"; facility: string; at_least: number }
  | { case: "proficiency_level"; proficiency: string; at_least: number }
  | { case: "balance"; currency: string; at_least: number };

type TierGates = { conditions?: Gate[] }[];

/** What the game API knows of a release: the `rules` pack. Fields with their default value may be missing. */
export type RulesPack = {
  types: {
    Currency?: Record<string, { max_amount?: number }>;
    Item?: Record<string, { max_amount?: number }>;
    Curve?: Record<string, { first_level?: number; values?: number[] }>;
    Proficiency?: Record<string, object>;
    Hero?: Record<string, object>;
    Facility?: Record<
      string,
      { gold_per_tier?: number[]; blueprints_per_tier?: number[]; conditions_per_tier?: TierGates }
    >;
    Expedition?: Record<
      string,
      {
        facility: string;
        gold_per_tier?: number[];
        reward_per_tier?: number[];
        reward_currency: string;
      }
    >;
    Research?: Record<
      string,
      {
        gold_per_tier?: number[];
        blueprints_per_tier?: number[];
        reward_currency: string;
        conditions_per_tier?: TierGates;
      }
    >;
  };
};

/** The rules of one release, by record id. An id that isn't here doesn't exist in it. */
export type TitleRules = {
  /** The most a player can hold of each currency and item. */
  currencies: Record<string, number>;
  items: Record<string, number>;
  /** The number of each level, from the curve's first level on. */
  curves: Record<string, { first: number; values: number[] }>;
  proficiencies: string[];
  heroes: string[];
  /** In these two, the first entry of a list is for tier 1. */
  facilities: Record<string, { gold: number[]; blueprints: number[]; gates: Gate[][] }>;
  runs: Record<
    string,
    {
      kind: "expedition" | "research";
      /** The facility that must be at least at the run's tier. */
      facility: string | null;
      gold: number[];
      reward: number[];
      rewardCurrency: string;
      gates: Gate[][];
    }
  >;
};

/** The rules without some records, so that nothing can be earned, spent or started with them. */
export function rulesWithout(rules: TitleRules, records: readonly string[]): TitleRules {
  if (records.length === 0) return rules;
  const gone = new Set(records);
  const kept = <T>(from: Record<string, T>): Record<string, T> =>
    Object.fromEntries(Object.entries(from).filter(([id]) => !gone.has(id)));
  return {
    ...rules,
    currencies: kept(rules.currencies),
    items: kept(rules.items),
    proficiencies: rules.proficiencies.filter((id) => !gone.has(id)),
    heroes: rules.heroes.filter((id) => !gone.has(id)),
    facilities: kept(rules.facilities),
    runs: kept(rules.runs),
  };
}

/**
 * Whether a request names one of the records. The game also names the source of a reward in its reason, and writes ids there
 * with or without hyphens.
 */
export function namesRecord(request: string, records: readonly string[]): boolean {
  if (records.length === 0) return false;
  const text = request.toLowerCase().replaceAll("-", "");
  return records.some((id) => text.includes(id.replaceAll("-", "")));
}

/** Packs write a curve's numbers without their four decimal places. */
const CURVE_SCALE = 10_000;

/** The rules in a rules pack. */
export function rulesOfPack({ types }: RulesPack): TitleRules {
  const each = <From, To>(
    records: Record<string, From> | undefined,
    to: (record: From) => To,
  ): Record<string, To> =>
    Object.fromEntries(Object.entries(records ?? {}).map(([id, record]) => [id, to(record)]));
  const caps = (records: Record<string, { max_amount?: number }> | undefined) =>
    Object.fromEntries(
      Object.entries(records ?? {}).flatMap(([id, { max_amount }]) =>
        max_amount === undefined ? [] : [[id, max_amount]],
      ),
    );
  const gates = (tiers: TierGates | undefined) => (tiers ?? []).map((t) => t.conditions ?? []);
  return {
    currencies: caps(types.Currency),
    items: caps(types.Item),
    curves: each(types.Curve, (r) => ({
      first: r.first_level ?? 0,
      values: (r.values ?? []).map((v) => v / CURVE_SCALE),
    })),
    proficiencies: Object.keys(types.Proficiency ?? {}),
    heroes: Object.keys(types.Hero ?? {}),
    facilities: each(types.Facility, (r) => ({
      gold: r.gold_per_tier ?? [],
      blueprints: r.blueprints_per_tier ?? [],
      gates: gates(r.conditions_per_tier),
    })),
    runs: {
      ...each(types.Expedition, (r) => ({
        kind: "expedition" as const,
        facility: r.facility,
        gold: r.gold_per_tier ?? [],
        reward: r.reward_per_tier ?? [],
        rewardCurrency: r.reward_currency,
        gates: [],
      })),
      ...each(types.Research, (r) => ({
        kind: "research" as const,
        facility: null,
        gold: r.gold_per_tier ?? [],
        reward: r.blueprints_per_tier ?? [],
        rewardCurrency: r.reward_currency,
        gates: gates(r.conditions_per_tier),
      })),
    },
  };
}

export type ReleaseClass = "text" | "data" | "game";
export const isReleaseClass = (value: unknown): value is ReleaseClass =>
  value === "text" || value === "data" || value === "game";

const VERSION = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;

/** The version after `live`: a minor one when a new build is needed, a patch otherwise. The first is 0.1.0. */
export function nextVersion(live: string | null, change: ReleaseClass, major = false): string {
  const [, a, b, c] = (live === null ? null : VERSION.exec(live)) ?? [];
  if (a === undefined) return major ? "1.0.0" : "0.1.0";
  if (major) return `${Number(a) + 1}.0.0`;
  return change === "game" ? `${a}.${Number(b) + 1}.0` : `${a}.${b}.${Number(c) + 1}`;
}

/**
 * Whether a build is older than the last release that needed a new one. `build` is the release in its lock file. A build made
 * from a candidate counts as that version, because it stays valid when the candidate is made again.
 */
export function isOutdated(build: string, lastGameUpdate: string | null): boolean {
  const name = releaseName(build);
  if (name === null || "dev" in name || lastGameUpdate === null) return false;
  const last = lastGameUpdate.split(".").map(Number);
  const own = name.version.split(".").map(Number);
  const differs = own.findIndex((part, i) => part !== last[i]);
  return differs >= 0 && own[differs]! < last[differs]!;
}

export type ReleaseName = { dev: string } | { version: string; rc: number | null };

/** Reads a release name: `dev-12`, `0.4.0` or `0.4.0-rc.2`. */
export function releaseName(name: string): ReleaseName | null {
  const dev = /^dev-([1-9]\d{0,14})$/.exec(name)?.[1];
  if (dev !== undefined) return { dev };
  const [version, rc, ...rest] = name.split("-rc.");
  if (version === undefined || rest.length > 0 || !VERSION.test(version)) return null;
  if (rc === undefined) return { version, rc: null };
  return /^[1-9]\d{0,5}$/.test(rc) ? { version, rc: Number(rc) } : null;
}

/** Where a copy of each save and release is kept, apart from the database. */
export const backupKey = (title: string, name: string): string =>
  `game-content/backup/${title}/${name}.json`;

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The ids of what someone can't see: records, fields of a record, items of its lists, and blocks of its text. */
export type Hidden = Set<string>;

/** Whether contents may hold a role limit. Most don't, and then they needn't be read. */
export const mayLimit = (body: string): boolean => /"(roles|limits|allowedRoles)":/.test(body);

/** Adds to `into` the ids in a record that are limited to roles the person has none of. */
export function hiddenIn(body: string, roles: readonly string[], into: Hidden = new Set()): Hidden {
  if (!mayLimit(body)) return into;
  const limited = (needs: unknown): boolean =>
    Array.isArray(needs) && needs.length > 0 && !needs.some((role) => roles.includes(role));
  const look = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(look);
    if (!isObject(value)) return;
    const { id, roles: some, allowedRoles } = value;
    if (typeof id === "string" && (limited(some) || limited(allowedRoles))) into.add(id);
    Object.values(value).forEach(look);
  };
  const record = JSON.parse(body) as Json;
  look(record);
  for (const [field, needs] of Object.entries((record["limits"] as Json | undefined) ?? {})) {
    if (limited(needs)) into.add(field);
  }
  return into;
}

const isHidden = (item: unknown, hidden: Hidden): boolean =>
  isObject(item) && hidden.has(String(item["id"]));

/** A record without what is hidden, or null when all of it is. A hidden field keeps its limit, so a form can say so. */
export function withoutHidden(body: string, hidden: Hidden): string | null {
  const strip = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.filter((item) => !isHidden(item, hidden)).map(strip);
    if (!isObject(value)) return value;
    return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, strip(part)]));
  };
  const record = JSON.parse(body) as Json;
  if (hidden.has(String(record["id"]))) return null;
  const values = Object.entries((record["values"] as Json | undefined) ?? {});
  const seen = Object.fromEntries(values.filter(([field]) => !hidden.has(field)));
  return canonicalJson({ ...record, values: strip(seen) });
}

/**
 * What `given`, saved by someone who can't see `hidden`, means for the whole record `stored`: their changes, with the hidden
 * parts as they were. Null when they removed something that has a hidden part.
 */
export function withHidden(stored: string, given: string, hidden: Hidden): string | null {
  let lost = false;
  const holds = (value: unknown): boolean =>
    Array.isArray(value)
      ? value.some((item) => isHidden(item, hidden) || holds(item))
      : isObject(value) && Object.values(value).some(holds);
  const weave = (was: unknown, now: unknown): unknown => {
    if (!holds(was)) return now;
    if (Array.isArray(was) && Array.isArray(now)) {
      const isList = was.every((item) => isObject(item) && typeof item["id"] === "string");
      if (!isList) {
        if (was.some((row, i) => i >= now.length && holds(row))) lost = true;
        return now.map((row, i) => weave(was[i], row));
      }
      const idOf = (item: unknown): unknown => (item as Json)["id"];
      const old = new Map(was.map((item) => [idOf(item), item as unknown]));
      const out = now.map((item: unknown) => weave(old.get(idOf(item)), item));
      for (const [i, item] of was.entries()) {
        const kept = out.some((o) => idOf(o) === idOf(item));
        if (!isHidden(item, hidden)) {
          if (!kept && holds(item)) lost = true;
          continue;
        }
        // Back where it was: after the nearest item before it that is still there.
        let at = 0;
        for (let before = i - 1; before >= 0 && at === 0; before--) {
          at = out.findIndex((o) => idOf(o) === idOf(was[before])) + 1;
        }
        out.splice(at, 0, item);
      }
      return out;
    }
    if (isObject(was) && isObject(now)) {
      const out: Json = { ...now };
      for (const [key, part] of Object.entries(was)) out[key] = weave(part, now[key]);
      return Object.fromEntries(Object.entries(out).filter(([, part]) => part !== undefined));
    }
    lost = true;
    return now;
  };
  const was = JSON.parse(stored) as Json;
  const seen = withoutHidden(given, hidden);
  if (seen === null) return null;
  const now = JSON.parse(seen) as Json;
  const parts = (record: Json, name: string): Json => ({ ...(record[name] as Json | undefined) });
  const visible = (values: Json): Json =>
    Object.fromEntries(Object.entries(values).filter(([field]) => !hidden.has(field)));
  now["values"] = weave(visible(parts(was, "values")), parts(now, "values"));
  if (lost) return null;
  for (const name of ["values", "marks", "limits"]) {
    const [before, after] = [parts(was, name), visible(parts(now, name))];
    for (const field of Object.keys(before)) if (hidden.has(field)) after[field] = before[field];
    if (name === "values" || Object.keys(after).length > 0) now[name] = after;
    else delete now[name];
  }
  return canonicalJson(now);
}

/** What people wrote for the patch notes of a release. */
export type ReleaseNotes = { text?: Record<string, string>; leave_out?: string[] };

const LANGUAGE = /^[a-z]{2}(-[A-Z]{2})?$/;
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Reads patch notes. Says what is wrong with them otherwise. */
export function notesIn(value: Json): ReleaseNotes | string {
  const { text, leave_out: out } = value;
  if (!isObject(text)) return "text: must be a text for each language";
  const texts: Record<string, string> = {};
  for (const [language, words] of Object.entries(text)) {
    if (!LANGUAGE.test(language) || typeof words !== "string" || words.length > 10_000) {
      return "text: must be a text for each language, of 10,000 characters at most";
    }
    if (words.trim() !== "") texts[language] = words.trim();
  }
  if (!Array.isArray(out) || !out.every((id) => typeof id === "string" && ID.test(id))) {
    return "leave_out: must be a list of records";
  }
  return { text: texts, leave_out: [...new Set(out as string[])].sort() };
}

/** A text as the wiki's search compares it: in lower case and without accents. */
export const searchable = (text: string): string =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** What to look for, as Postgres reads it: every word, and the last one may be unfinished. Null without words. */
export function searchQuery(text: string): string | null {
  const words = searchable(text.slice(0, 200)).match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.length === 0) return null;
  const query = words.slice(0, 10).map((word) => `'${word}'`);
  return `${query.join(" & ")}:*`;
}

/** What staff can make of a suggestion. A release makes an accepted one `released`. */
export const SUGGESTION_STEPS: Record<string, readonly string[]> = {
  new: ["in_review", "accepted", "declined"],
  in_review: ["new", "accepted", "declined"],
  accepted: ["in_review", "declined"],
  declined: ["in_review"],
};
