/**
 * Rules of the game content routes that need no database (test/space-game-content.test.ts). The Rust core checks the
 * contents themselves; the server only checks that the bytes are the ones that were hashed and belong to the record.
 */

/** Largest type file or record, in characters. */
export const BODY_MAX = 64 * 1024;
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

export type TypeFacts = { name: string; key: string; codes: { from: number; to: number } | null };

/** The parts of a type file the server needs: its name, key prefix and code range. */
export function typeFacts(body: string, id: string): TypeFacts | null {
  let value: Record<string, unknown>;
  try {
    value = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return null;
  }
  const { name, key, codes } = value ?? {};
  if (value?.["id"] !== id || typeof name !== "string" || typeof key !== "string") return null;
  if (codes === undefined) return { name, key, codes: null };
  const { from, to } = codes as { from?: unknown; to?: unknown };
  if (!Number.isInteger(from) || !Number.isInteger(to)) return null;
  return { name, key, codes: { from: from as number, to: to as number } };
}

export type ContentRole = "none" | "viewer" | "editor" | "manager";

/** What a person's roles allow. Every employee may read; admins may do everything. */
export function contentRole(roles: readonly string[]): ContentRole {
  if (roles.includes("admin") || roles.includes("release_manager")) return "manager";
  return roles.includes("game_editor") ? "editor" : "viewer";
}

const RANK: Record<ContentRole, number> = { none: 0, viewer: 1, editor: 2, manager: 3 };
export const allows = (has: ContentRole, needs: ContentRole): boolean => RANK[has] >= RANK[needs];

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
