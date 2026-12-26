/** The rules for what players publish. Pure, so they are tested without a database. */
// No imports: the pages use this file too, and must not bring the server's code along.

/** The name of a picture, which is the SHA-256 of what is in it. */
const HASH = /^[0-9a-f]{64}$/;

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

/** What a guide can be about. It has one, kept where a deck has its tags. */
export const TOPICS = [
  "beginner",
  "upgrades",
  "gathering",
  "dungeons",
  "bosses",
  "gold",
  "decks",
  "other",
] as const;
export const TALES = ["grand-crusade", "heartbringer", "tale-c", "tale-r", "autobattler"] as const;
export const SUMMARY_MAX = 200;
/** Rimelight Companion has the same three limits (companion_core, guides.rs). */
export const BLOCKS_MAX = 300;
export const GUIDE_MAX = 40_000;
export const PICTURES_MAX = 30;

/**
 * A piece of a guide. In its text, `**` is bold, `*` is italic, and `[[id]]` is something of the game by its id, so a name is
 * always the current one.
 */
export type GuideBlock =
  | { type: "heading" | "text"; text: string }
  | { type: "list"; numbered: boolean; items: string[] }
  | { type: "picture"; picture: string; text: string }
  | { type: "video"; video: string; text: string }
  | { type: "deck"; address: string };

type Shared = {
  name: string;
  tags: string[];
  version: string;
  visibility: (typeof VISIBILITIES)[number];
};
export type Build = Shared & {
  body: { hero: string | null; cards: Record<string, number>; notes: string };
};
export type Guide = Shared & { body: { tale: string; summary: string; blocks: GuideBlock[] } };

/** Text on one line, without characters that hide or turn the text around them. */
export const oneLine = (value: string): string =>
  value
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ")
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** What a deck and a guide both have. */
function readShared(value: Record<string, unknown>, known: readonly unknown[]): Shared | string {
  const { name, tags, version, visibility } = value;
  if (typeof name !== "string" || oneLine(name) === "") return "name: give it a name";
  if (oneLine(name).length > NAME_MAX) return `name: at most ${NAME_MAX} characters`;
  if (!Array.isArray(tags) || !tags.every((tag) => known.includes(tag))) return "tags: unknown";
  if (typeof version !== "string" || version === "") return "version: missing";
  if (!(VISIBILITIES as readonly unknown[]).includes(visibility)) return "visibility: unknown";
  return {
    name: oneLine(name),
    tags: [...new Set(tags as string[])],
    version,
    visibility: visibility as Shared["visibility"],
  };
}

/** Reads a deck that a player sends. Answers with what is wrong as text. */
export function readBuild(value: Record<string, unknown>): Build | string {
  const shared = readShared(value, TAGS);
  if (typeof shared === "string") return shared;
  const { hero, cards, notes } = value;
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
  return {
    ...shared,
    body: { hero, cards: Object.fromEntries(counted) as Record<string, number>, notes },
  };
}

/** Text of several lines, without characters that hide or turn the text around them. */
const lines = (value: unknown): string =>
  typeof value === "string"
    ? value
        .split("\n")
        .map((line) => oneLine(line))
        .join("\n")
        .trim()
    : "";

const VIDEO = /^[\w-]{11}$/;

/** A block as it is kept. Null when it isn't one. */
function readBlock(value: unknown): GuideBlock | null {
  if (typeof value !== "object" || value === null) return null;
  const { type, text, items, numbered, picture, video, address } = value as Record<string, unknown>;
  const words = lines(text);
  switch (type) {
    case "heading":
      return words === "" ? null : { type, text: oneLine(words) };
    case "text":
      return words === "" ? null : { type, text: words };
    case "list": {
      const read = Array.isArray(items) ? items.map((item) => oneLine(lines(item))) : [];
      if (read.length === 0 || read.includes("")) return null;
      return { type, numbered: numbered === true, items: read };
    }
    case "picture":
      if (typeof picture !== "string" || !HASH.test(picture)) return null;
      return { type, picture, text: oneLine(words) };
    case "video":
      if (typeof video !== "string" || !VIDEO.test(video)) return null;
      return { type, video, text: oneLine(words) };
    case "deck":
      return typeof address === "string" && ADDRESS.test(address) ? { type, address } : null;
    default:
      return null;
  }
}

/** The texts of a block. */
export const wordsOf = (block: GuideBlock): string[] =>
  block.type === "list" ? block.items : "text" in block ? [block.text] : [];

/** Reads a guide that a player sends. Answers with what is wrong as text. */
export function readGuide(value: Record<string, unknown>): Guide | string {
  const shared = readShared(value, TOPICS);
  if (typeof shared === "string") return shared;
  if (shared.tags.length !== 1) return "tags: pick one topic";
  const { tale, summary, blocks } = value;
  if (typeof tale !== "string" || !(TALES as readonly string[]).includes(tale)) {
    return "tale: unknown";
  }
  const about = oneLine(lines(summary));
  if (about === "") return "summary: say what it is about";
  if (about.length > SUMMARY_MAX) return `summary: at most ${SUMMARY_MAX} characters`;
  if (!Array.isArray(blocks) || blocks.length === 0) return "blocks: write something";
  if (blocks.length > BLOCKS_MAX) return "blocks: too many";
  const read = blocks.map(readBlock);
  const whole = read.filter((block) => block !== null);
  if (whole.length < read.length) return "blocks: one of them isn't right";
  const size = whole.flatMap(wordsOf).reduce((sum, words) => sum + words.length, 0);
  if (size > GUIDE_MAX) return `blocks: at most ${GUIDE_MAX} characters`;
  if (whole.filter((block) => block.type === "picture").length > PICTURES_MAX) {
    return `blocks: at most ${PICTURES_MAX} pictures`;
  }
  return { ...shared, body: { tale, summary: about, blocks: whole } };
}

/** The ids of what a guide mentions. */
export function mentionsOf(blocks: GuideBlock[]): string[] {
  const found = blocks
    .flatMap(wordsOf)
    .flatMap((words) => [...words.matchAll(/\[\[([0-9a-f-]{36})\]\]/g)].map((m) => m[1]!));
  return [...new Set(found.filter((id) => ID.test(id)))];
}

/** A guide as plain text, for the moderators. */
export function plainGuide(summary: string, blocks: GuideBlock[]): string {
  const text = (block: GuideBlock): string => {
    if (block.type === "deck") return `(deck ${block.address})`;
    if (block.type === "video") return `(https://youtu.be/${block.video}) ${block.text}`;
    if (block.type === "picture") return `(picture) ${block.text}`;
    return block.type === "list" ? block.items.map((i) => `- ${i}`).join("\n") : block.text;
  };
  return [summary, ...blocks.map(text)].join("\n\n");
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

/** An address of an app on this computer, where the browser hands over the code. */
export function isAppAddress(value: string): boolean {
  const port = /^http:\/\/(?:127\.0\.0\.1|localhost):(\d{1,5})\/callback$/.exec(value)?.[1];
  return port !== undefined && Number(port) >= 1024 && Number(port) <= 65535;
}
