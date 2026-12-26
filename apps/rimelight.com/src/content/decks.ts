/**
 * Tale C decks: the cards of the game, what is in a deck, and the codes that carry one without a connection. Rimelight Companion
 * has the same rules (companion_core, decks.rs), and both read each other's codes.
 */

/** The types of cards, in the order a deck shows them. */
export const CARD_KINDS = [
  "hero",
  "monster",
  "spell",
  "enchantment",
  "equipment",
  "landmark",
  "saga",
] as const;
export type CardKind = (typeof CARD_KINDS)[number];

/** The most copies of one card. */
export const COPIES_MAX = 99;
const CARDS_MAX = 500;
const MARK = "TC1-";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export interface GamePage {
  id: string;
  name: string;
  address: string;
  /** What it is, such as "Item". */
  label: string;
  image?: string;
  retired?: boolean;
}
export interface Card {
  id: string;
  name: string;
  address: string;
  image?: string | undefined;
  kind: CardKind;
  /** Only some types cost mana. */
  cost: number | null;
  /** The number a deck code uses. It never changes. */
  code: number | null;
  retired: boolean;
}

/** The game's content in one language. */
export interface Library {
  version: string;
  pages: Map<string, GamePage>;
  cards: Map<string, Card>;
}

/** The public pack, as far as the website reads it. */
export interface Pack {
  wiki: Record<string, { label: string; address: string; pages: GamePage[] }[]>;
  types: Record<string, Record<string, Record<string, unknown>> | undefined>;
}

export function readLibrary(pack: Pack, version: string, language: string): Library {
  const pages = new Map<string, GamePage>();
  for (const list of pack.wiki[language] ?? pack.wiki["en"] ?? []) {
    for (const page of list.pages) pages.set(page.id, { ...page, label: list.label });
  }
  const cards = new Map<string, Card>();
  for (const [id, card] of Object.entries(pack.types["Card"] ?? {})) {
    const page = pages.get(id);
    const rules = card["rules"] as { case?: string; mana_cost?: number } | undefined;
    const kind = CARD_KINDS.find((known) => known === rules?.case);
    if (!page || !kind) continue;
    cards.set(id, {
      id,
      name: page.name,
      address: page.address,
      image: page.image,
      kind,
      cost: rules?.mana_cost ?? null,
      code: typeof card["code"] === "number" ? card["code"] : null,
      retired: card["retired"] === true,
    });
  }
  return { version, pages, cards };
}

/** A text without accents and capitals. */
export const fold = (text: string): string =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** By cost and then by name. Cards without a cost come last. */
export const byCost = (a: Card, b: Card): number =>
  (a.cost ?? Infinity) - (b.cost ?? Infinity) || fold(a.name).localeCompare(fold(b.name)) || 0;

export interface DeckCards {
  hero: string | null;
  cards: Record<string, number>;
}
export type DeckLine = { card: Card; count: number };

/** The cards the game knows, in order. */
export const linesOf = (deck: DeckCards, library: Library): DeckLine[] =>
  Object.entries(deck.cards)
    .flatMap(([id, count]) => {
      const card = library.cards.get(id);
      return card ? [{ card, count }] : [];
    })
    .sort((a, b) => byCost(a.card, b.card));

export const totalOf = (deck: DeckCards): number =>
  Object.values(deck.cards).reduce((sum, count) => sum + count, 0);

/** How many cards there are of each cost, from the lowest to the highest, with the empty ones between them. */
export function curveOf(lines: DeckLine[]): { cost: number; count: number }[] {
  const found = new Map<number, number>();
  for (const { card, count } of lines) {
    if (card.cost !== null) found.set(card.cost, (found.get(card.cost) ?? 0) + count);
  }
  if (found.size === 0) return [];
  const first = Math.min(...found.keys());
  return Array.from({ length: Math.max(...found.keys()) - first + 1 }, (_, at) => ({
    cost: first + at,
    count: found.get(first + at) ?? 0,
  }));
}

/** The cards of a deck that the game doesn't have any more. */
export const goneIn = (deck: DeckCards, library: Library): string[] =>
  Object.keys(deck.cards).filter((id) => library.cards.get(id)?.retired !== false);

/** The deck with more or fewer of a card. One with none left is out of it. */
export function withCard<T extends DeckCards>(deck: T, id: string, by: number): T {
  const count = Math.min((deck.cards[id] ?? 0) + by, COPIES_MAX);
  const { [id]: _, ...others } = deck.cards;
  return { ...deck, cards: count > 0 ? { ...deck.cards, [id]: count } : others };
}

/* ---------- A copy and its original ---------- */

export type Snapshot = DeckCards & { name: string; notes: string };
export type Difference =
  | { what: "name" | "notes" }
  | { what: "hero"; before: string | null; now: string | null }
  | { what: "card"; id: string; before: number; now: number };

export function differences(was: Snapshot, now: Snapshot): Difference[] {
  const out: Difference[] = [];
  if (was.name !== now.name) out.push({ what: "name" });
  if (was.hero !== now.hero) out.push({ what: "hero", before: was.hero, now: now.hero });
  for (const id of new Set([...Object.keys(was.cards), ...Object.keys(now.cards)])) {
    const [before, after] = [was.cards[id] ?? 0, now.cards[id] ?? 0];
    if (before !== after) out.push({ what: "card", id, before, now: after });
  }
  if (was.notes !== now.notes) out.push({ what: "notes" });
  return out;
}

/** Changes a copy as its original changed. What the player changed too stays the player's. */
export function follow<T extends Snapshot>(mine: T, was: Snapshot, now: Snapshot): T {
  let next = mine;
  for (const change of differences(was, now)) {
    if (change.what === "card") next = withCard(next, change.id, change.now - change.before);
    else if (change.what === "hero") {
      if (mine.hero === change.before) next = { ...next, hero: change.now };
    } else if (mine[change.what] === was[change.what]) {
      next = { ...next, [change.what]: now[change.what] };
    }
  }
  return next;
}

/* ---------- Codes ---------- */

/** A number in as few bytes as it needs: seven bits in each, and the eighth says that more follow. */
function put(out: number[], value: number): void {
  let number = value;
  while (number >= 0x80) {
    out.push((number % 0x80) | 0x80);
    number = Math.floor(number / 0x80);
  }
  out.push(number);
}

/** Two bytes that are different when a letter is wrong or two are swapped (Fletcher's checksum). */
function sum(bytes: number[]): [number, number] {
  let [a, b] = [0, 0];
  for (const byte of bytes) {
    a = (a + byte) % 255;
    b = (a + b) % 255;
  }
  return [a, b];
}

function toLetters(bytes: number[]): string {
  let out = "";
  for (let at = 0; at < bytes.length; at += 3) {
    const part = bytes.slice(at, at + 3);
    const bits = ((part[0] ?? 0) << 16) | ((part[1] ?? 0) << 8) | (part[2] ?? 0);
    for (let i = 0; i <= part.length; i++) out += LETTERS[(bits >> (18 - 6 * i)) & 63];
  }
  return out;
}

function fromLetters(letters: string): number[] | null {
  const out: number[] = [];
  for (let at = 0; at < letters.length; at += 4) {
    const part = Array.from(letters.slice(at, at + 4), (letter) => LETTERS.indexOf(letter));
    if (part.length === 1 || part.includes(-1)) return null;
    const bits = [0, 1, 2, 3].reduce((bits, i) => (bits << 6) | (part[i] ?? 0), 0);
    out.push(...[(bits >> 16) & 255, (bits >> 8) & 255, bits & 255].slice(0, part.length - 1));
  }
  return out;
}

/** The deck as a code, without its notes. Null when a card has no number. */
export function toCode(deck: DeckCards & { name: string }, library: Library): string | null {
  const number = (id: string) => library.cards.get(id)?.code ?? null;
  const hero = deck.hero === null ? 0 : number(deck.hero);
  const cards = Object.entries(deck.cards).map(([id, count]) => [number(id), count] as const);
  if (hero === null || cards.some(([code]) => code === null)) return null;
  const sorted = (cards as [number, number][]).sort((a, b) => a[0] - b[0]);
  const bytes: number[] = [];
  put(bytes, hero);
  put(bytes, sorted.length);
  let last = 0;
  for (const [code, count] of sorted) {
    put(bytes, code - last);
    put(bytes, count);
    last = code;
  }
  bytes.push(...new TextEncoder().encode(deck.name));
  return MARK + toLetters([...bytes, ...sum(bytes)]);
}

/** Why a code can't be read: it isn't one, a letter is wrong or missing, or it has a card the game doesn't have. */
export type CodeProblem = "not-a-code" | "broken" | "unknown";

/** Reads a code. Spaces and line breaks around and in it don't matter. */
export function fromCode(
  text: string,
  library: Library,
): (DeckCards & { name: string }) | CodeProblem {
  const code = text.replace(/\s+/g, "");
  if (!code.startsWith(MARK)) return "not-a-code";
  const bytes = fromLetters(code.slice(MARK.length));
  if (!bytes || bytes.length < 2) return "broken";
  const end = bytes.splice(-2);
  const right = sum(bytes);
  if (right[0] !== end[0] || right[1] !== end[1]) return "broken";
  let at = 0;
  const next = (): number => {
    let [value, scale] = [0, 1];
    for (;;) {
      const byte = bytes[at++];
      if (byte === undefined || scale > 2 ** 49) return NaN;
      value += (byte & 0x7f) * scale;
      if (byte < 0x80) return value;
      scale *= 0x80;
    }
  };
  const byCode = new Map([...library.cards.values()].map((card) => [card.code, card.id]));
  const hero = next();
  const cards: Record<string, number> = {};
  const count = Math.min(next(), CARDS_MAX);
  if (Number.isNaN(hero) || Number.isNaN(count)) return "broken";
  let last = 0;
  for (let i = 0; i < count; i++) {
    last += next();
    const copies = next();
    if (Number.isNaN(last) || Number.isNaN(copies)) return "broken";
    const id = byCode.get(last);
    if (id === undefined) return "unknown";
    cards[id] = Math.min(Math.max(copies, 1), COPIES_MAX);
  }
  const heroId = hero === 0 ? null : byCode.get(hero);
  if (heroId === undefined) return "unknown";
  try {
    const name = new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes.slice(at)));
    return { hero: heroId, cards, name };
  } catch {
    return "broken";
  }
}
