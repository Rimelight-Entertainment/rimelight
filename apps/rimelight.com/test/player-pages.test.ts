import { describe, expect, it } from "vite-plus/test";
import {
  curveOf,
  differences,
  follow,
  fromCode,
  goneIn,
  type Library,
  linesOf,
  readLibrary,
  toCode,
  withCard,
} from "../src/content/decks.ts";
import {
  addressIn,
  fromWriter,
  inlineOf,
  mentionsKnown,
  place,
  toBlocks,
  toText,
  toWriter,
  videoIn,
} from "../src/content/guides.ts";

const id = (n: number) => `${n}`.repeat(8) + "-1111-4111-8111-111111111111";
const [HERO, WOLF, BEAR, GONE, ORE] = [1, 2, 3, 4, 5].map(id) as [string, ...string[]] as string[];
const page = (n: string, name: string, address: string) => ({ id: n, name, address, label: "" });
const card = (kind: string, code: number, mana_cost?: number, retired?: boolean) => ({
  code,
  retired,
  rules: { case: kind, mana_cost },
});
const library: Library = readLibrary(
  {
    wiki: {
      en: [
        {
          label: "Card",
          address: "cards",
          pages: [
            page(HERO!, "Queen", "cards/queen"),
            page(WOLF!, "Wolf", "cards/wolf"),
            page(BEAR!, "Énorme bear", "cards/bear"),
            page(GONE!, "Old one", "cards/old"),
          ],
        },
        { label: "Item", address: "items", pages: [page(ORE!, "Wolf", "items/wolf")] },
      ],
    },
    types: {
      Card: {
        [HERO!]: card("hero", 120_000),
        [WOLF!]: card("monster", 120_001, 2),
        [BEAR!]: card("monster", 120_300, 5),
        [GONE!]: card("spell", 7, 1, true),
      },
    },
  },
  "1.0.0",
  "pt-BR",
);
const deck = { name: "Lobos é", hero: HERO!, cards: { [BEAR!]: 1, [WOLF!]: 3 }, notes: "" };

describe("a deck", () => {
  it("lists its cards by cost and counts them", () => {
    const lines = linesOf(deck, library);
    expect(lines.map((line) => line.card.name)).toEqual(["Wolf", "Énorme bear"]);
    expect(curveOf(lines).map((bar) => bar.count)).toEqual([3, 0, 0, 1]);
    expect(goneIn({ hero: null, cards: { [GONE!]: 1, [WOLF!]: 1 } }, library)).toEqual([GONE]);
    expect(withCard(deck, BEAR!, -1).cards).toEqual({ [WOLF!]: 3 });
  });

  it("fits in a code and back", () => {
    const code = toCode(deck, library)!;
    expect(code).toMatch(/^TC1-[\w-]+$/);
    const { name, hero, cards } = deck;
    expect(fromCode(` ${code.slice(0, 9)}\n${code.slice(9)} `, library)).toEqual({
      name,
      hero,
      cards,
    });
    expect(fromCode("hello", library)).toBe("not-a-code");
    expect(fromCode("TC1-é", library)).toBe("broken");
    for (let at = 4; at < code.length - 1; at++) {
      const other = code[at] === "A" ? "B" : "A";
      expect(fromCode(code.slice(0, at) + other + code.slice(at + 1), library)).toBe("broken");
    }
    const less = { ...library, cards: new Map([...library.cards].filter(([id]) => id !== BEAR)) };
    expect(fromCode(code, less)).toBe("unknown");
  });

  it("has the same code as in the Companion app", () => {
    // The app has a test with these same invented cards and this same code.
    const cards = Object.entries({ hero: 120_001, a: 120_002, b: 120_300, c: 120_004, d: 120_005 });
    const same: Library = {
      ...library,
      cards: new Map(
        cards.map(([id, code]) => [
          id,
          { ...library.cards.get(id === "hero" ? HERO! : WOLF!)!, id, code },
        ]),
      ),
    };
    const shared = { name: "Forêt", hero: "hero", cards: { d: 1, b: 2, a: 3, c: 2 } };
    expect(toCode(shared, same)).toBe("TC1-wakHBMKpBwMCAgEBpwICRm9yw6p0qQ0");
    expect(fromCode("TC1-wakHBMKpBwMCAgEBpwICRm9yw6p0qQ0", same)).toEqual(shared);
  });

  it("follows its original and keeps what is the player's own", () => {
    const now = { ...deck, name: "Wolves", hero: null, cards: { [WOLF!]: 2 }, notes: "New" };
    expect(differences(deck, now)).toHaveLength(5);
    const mine = { ...deck, name: "Mine", cards: { [WOLF!]: 5, [BEAR!]: 1 } };
    expect(follow(mine, deck, now)).toEqual({
      name: "Mine",
      hero: null,
      cards: { [WOLF!]: 4 },
      notes: "New",
    });
  });
});

describe("a guide", () => {
  const HASH = "ab".repeat(32);
  const text = `# Start

Go **now**.
And then.

1. One
2. Two

- Three

![Here](${HASH})

https://youtu.be/abcdefghijk The way

https://rimelight.com/b/bcdf2345`;

  it("is read as blocks and written back", () => {
    const blocks = toBlocks(text);
    const types = blocks.map((block) => block.type);
    expect(types).toEqual(["heading", "text", "list", "list", "picture", "video", "deck"]);
    expect(blocks[1]).toEqual({ type: "text", text: "Go **now**.\nAnd then." });
    expect(blocks[5]).toEqual({ type: "video", video: "abcdefghijk", text: "The way" });
    expect(toText(blocks)).toBe(text);
  });

  it("shows names and keeps ids", () => {
    const kept = `Take [[${BEAR}]] and [[${WOLF}]].\n![](${HASH})`;
    const typed = toWriter(kept, library);
    expect(typed).toBe("Take [[Énorme bear]] and [[Wolf|cards]].\n![](ababababab)");
    expect(fromWriter(typed, library, [HASH])).toBe(kept);
    expect(mentionsKnown(kept, library)).toBe(true);
    expect(mentionsKnown(fromWriter("[[Wolf]] [[Nobody]]", library, []), library)).toBe(false);
  });

  it("reads links", () => {
    expect(videoIn("https://www.youtube.com/watch?t=3&v=abcdefghijk&x=1")).toBe("abcdefghijk");
    expect(videoIn("https://youtube.com/shorts/abcdefghijk")).toBe("abcdefghijk");
    expect(videoIn("https://example.com/watch?v=abcdefghijk")).toBeNull();
    expect(addressIn("https://rimelight.com/pt-BR/b/bcdf2345/?x")).toBe("bcdf2345");
    expect(addressIn("bcdf2345")).toBe("bcdf2345");
    expect(addressIn("https://rimelight.com/x/bcdf2345")).toBeNull();
  });

  it("finds what is bold, italic and mentioned", () => {
    expect(inlineOf(`a **b *c*** 2 * 3 [[${WOLF}]]`)).toEqual([
      "a ",
      { mark: "bold", inside: ["b ", { mark: "italic", inside: ["c"] }] },
      " 2 * 3 ",
      { mention: WOLF },
    ]);
    expect(inlineOf("* alone")).toEqual(["* alone"]);
    expect(inlineOf("*a **b***")).toEqual([
      { mark: "italic", inside: ["a ", { mark: "bold", inside: ["b"] }] },
    ]);
  });

  it("puts things where the caret is", () => {
    expect(place("one two", 4, 7, "bold")).toEqual({ text: "one **two**", from: 6, to: 9 });
    expect(place("a\nb", 0, 3, "list").text).toBe("- a\n- b");
    expect(place("- a\n- b", 0, 7, "list").text).toBe("a\nb");
    expect(place("one\ntwo", 1, 1, "line", "X").text).toBe("one\n\nX\n\ntwo");
    expect(place("", 0, 0, "mention", "Wolf")).toEqual({ text: "[[Wolf]]", from: 8, to: 8 });
  });
});
