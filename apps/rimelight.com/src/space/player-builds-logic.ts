/** The rules for what players publish. Pure, so they are tested without a database. */

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const NAME_MAX = 60;
export const NOTES_MAX = 8000;
export const ABOUT_MAX = 500;
/** Rimelight Companion has the same two limits (companion_core, decks.rs). */
const CARDS_MAX = 500;
const COPIES_MAX = 99;

export const TAGS = ["beginner", "budget", "fast", "slow", "fun"] as const;
export const VISIBILITIES = ["everyone", "link", "me"] as const;
export const REPORT_KINDS = ["offensive", "spam", "personal", "illegal", "other"] as const;

export type Build = {
  name: string;
  body: { hero: string | null; cards: Record<string, number>; notes: string };
  tags: string[];
  version: string;
  visibility: (typeof VISIBILITIES)[number];
};

/** Text on one line, without characters that hide or turn the text around them. */
export const oneLine = (value: string): string =>
  value
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ")
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Reads a deck that a player sends. Answers with what is wrong as text. */
export function readBuild(value: Record<string, unknown>): Build | string {
  const { name, hero, cards, notes, tags, version, visibility } = value;
  if (typeof name !== "string" || oneLine(name) === "") return "name: give it a name";
  if (oneLine(name).length > NAME_MAX) return `name: at most ${NAME_MAX} characters`;
  if (hero !== null && (typeof hero !== "string" || !ID.test(hero))) return "hero: not a card";
  if (typeof cards !== "object" || cards === null || Array.isArray(cards)) {
    return "cards: missing";
  }
  const counted = Object.entries(cards as Record<string, unknown>);
  if (counted.length === 0) return "cards: add some cards";
  if (counted.length > CARDS_MAX) return "cards: too many";
  for (const [id, count] of counted) {
    if (!ID.test(id)) return "cards: not a card";
    if (!Number.isInteger(count) || Number(count) < 1 || Number(count) > COPIES_MAX) {
      return "cards: not a count";
    }
  }
  if (typeof notes !== "string" || notes.length > NOTES_MAX) {
    return `notes: at most ${NOTES_MAX} characters`;
  }
  const known: readonly unknown[] = TAGS;
  if (!Array.isArray(tags) || !tags.every((tag) => known.includes(tag))) return "tags: unknown";
  if (typeof version !== "string" || version === "") return "version: missing";
  if (!(VISIBILITIES as readonly unknown[]).includes(visibility)) return "visibility: unknown";
  return {
    name: oneLine(name),
    body: { hero, cards: Object.fromEntries(counted) as Record<string, number>, notes },
    tags: [...new Set(tags as string[])],
    version,
    visibility: visibility as Build["visibility"],
  };
}

/** A player's public name: letters of any language, digits, and single spaces, dots, dashes or underscores between them. */
export const isPlayerName = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length >= 3 &&
  value.length <= 24 &&
  value === value.normalize("NFC") &&
  /^[\p{L}\p{N}]+(?:[ ._-][\p{L}\p{N}]+)*$/u.test(value) &&
  !/rimelight|moderator|^(?:admin|staff|support|system|former player)$/iu.test(value);

/** No letters or digits that look alike, and no vowels, so an address never spells a word. */
const LETTERS = "23456789bcdfghjkmnpqrstvwxz";
export const ADDRESS = new RegExp(`^[${LETTERS}]{8}$`);

/** A new address. Bytes that would make some letters more likely are left out, so it asks for more than it needs. */
export function newAddress(random: (count: number) => Uint8Array): string {
  let address = "";
  const even = 256 - (256 % LETTERS.length);
  while (address.length < 8) {
    for (const byte of random(16)) {
      if (byte < even && address.length < 8) address += LETTERS[byte % LETTERS.length];
    }
  }
  return address;
}

/** The app's own address on this computer, where the browser hands over the code. */
export function isAppAddress(value: string): boolean {
  const port = /^http:\/\/127\.0\.0\.1:(\d{1,5})\/callback$/.exec(value)?.[1];
  return port !== undefined && Number(port) >= 1024 && Number(port) <= 65535;
}
