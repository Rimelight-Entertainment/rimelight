/**
 * Rules of the game content routes that need no database (test/space-game-content.test.ts). The Rust core checks the
 * contents themselves; the server only checks that the bytes are the ones that were hashed and belong to the record.
 */

/** Largest type file or record, in characters. */
export const BODY_MAX = 64 * 1024;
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
};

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
  if (codes === undefined) return { name, key, codes: null, preview };
  const { from, to } = codes as { from?: unknown; to?: unknown };
  if (!Number.isInteger(from) || !Number.isInteger(to)) return null;
  return { name, key, codes: { from: from as number, to: to as number }, preview };
}

/**
 * What someone may do besides reading, which every employee may: change drafts, upload types and choose ids, approve
 * candidates, and make, test, publish and restore releases.
 */
export type Right = "edit" | "types" | "approve" | "release";
export type Rights = ReadonlySet<Right>;

const ROLE_RIGHTS: Record<string, readonly Right[]> = {
  admin: ["edit", "types", "approve", "release"],
  game_editor: ["edit"],
  game_schema_editor: ["edit", "types"],
  game_reviewer: ["approve"],
  release_manager: ["release"],
};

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

/** The most a player can hold of each currency and item, by id. An id without a cap doesn't exist. */
export type TitleCaps = { currencies: Record<string, number>; items: Record<string, number> };

export type RulesPack = { types: Record<string, Record<string, { max_amount?: number }>> };

/** The caps in a rules pack. */
export function capsOfRules(rules: RulesPack): TitleCaps {
  const caps = (type: string): Record<string, number> =>
    Object.fromEntries(
      Object.entries(rules.types[type] ?? {}).flatMap(([id, record]) =>
        record.max_amount === undefined ? [] : [[id, record.max_amount]],
      ),
    );
  return { currencies: caps("Currency"), items: caps("Item") };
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
