import { describe, expect, it } from "vite-plus/test";
import {
  ADDRESS,
  isAppAddress,
  isPlayerName,
  mentionsOf,
  newAddress,
  plainGuide,
  readBuild,
  readGuide,
} from "../src/space/player-builds-logic.ts";

const HERO = "11111111-1111-4111-8111-111111111111";
const CARD = "22222222-2222-4222-8222-222222222222";
const deck = (more: Record<string, unknown> = {}) => ({
  name: "  Wolves\u202e  first ",
  hero: HERO,
  cards: { [CARD]: 3 },
  notes: "Keep the small ones.",
  tags: ["fast", "fast"],
  version: "1.2.0",
  visibility: "everyone",
  ...more,
});

describe("player builds", () => {
  it("reads a deck and tidies its name", () => {
    expect(readBuild(deck())).toEqual({
      name: "Wolves first",
      body: { hero: HERO, cards: { [CARD]: 3 }, notes: "Keep the small ones." },
      tags: ["fast"],
      version: "1.2.0",
      visibility: "everyone",
    });
    expect(readBuild(deck({ hero: null }))).toMatchObject({ body: { hero: null } });
  });

  it("refuses what isn't a deck", () => {
    for (const [wrong, says] of [
      [{ name: " \u200b" }, /name/],
      [{ name: "x".repeat(61) }, /name/],
      [{ hero: "queen" }, /hero/],
      [{ cards: {} }, /cards/],
      [{ cards: [CARD] }, /cards/],
      [{ cards: { __proto__x: 1 } }, /cards/],
      [{ cards: { [CARD]: 0 } }, /cards/],
      [{ cards: { [CARD]: 1.5 } }, /cards/],
      [{ cards: { [CARD]: 100 } }, /cards/],
      [{ notes: "x".repeat(8001) }, /notes/],
      [{ tags: ["best"] }, /tags/],
      [{ version: "" }, /version/],
      [{ visibility: "friends" }, /visibility/],
    ] as const) {
      expect(readBuild(deck(wrong))).toMatch(says);
    }
  });

  const PICTURE = "ab".repeat(32);
  const guide = (more: Record<string, unknown> = {}) => ({
    name: "First hour",
    tale: "grand-crusade",
    summary: " What to do\n first ",
    tags: ["beginner"],
    version: "1.2.0",
    visibility: "everyone",
    blocks: [
      { type: "heading", text: "Start\nhere", more: 1 },
      { type: "text", text: `Get **[[${CARD}]]**.\r\n\u202eThen [[${CARD}]] and [[x]].` },
      { type: "list", items: ["One ", `Two [[${HERO}]]`] },
      { type: "picture", picture: PICTURE },
      { type: "video", video: "abcdefghi_-", text: "The boss" },
      { type: "deck", address: "bcdfghjk" },
    ],
    ...more,
  });

  it("reads a guide and keeps only what a block has", () => {
    const read = readGuide(guide());
    if (typeof read === "string") throw new Error(read);
    expect(read.body).toEqual({
      tale: "grand-crusade",
      summary: "What to do first",
      blocks: [
        { type: "heading", text: "Start here" },
        { type: "text", text: `Get **[[${CARD}]]**.\nThen [[${CARD}]] and [[x]].` },
        { type: "list", numbered: false, items: ["One", `Two [[${HERO}]]`] },
        { type: "picture", picture: PICTURE, text: "" },
        { type: "video", video: "abcdefghi_-", text: "The boss" },
        { type: "deck", address: "bcdfghjk" },
      ],
    });
    expect(mentionsOf(read.body.blocks)).toEqual([CARD, HERO]);
    expect(plainGuide("About", read.body.blocks)).toMatch(/^About\n\nStart here\n\nGet/);
  });

  it("refuses what isn't a guide", () => {
    for (const [wrong, says] of [
      [{ tale: "home" }, /tale/],
      [{ summary: " " }, /summary/],
      [{ summary: "x".repeat(201) }, /summary/],
      [{ tags: [] }, /tags/],
      [{ tags: ["beginner", "gold"] }, /tags/],
      [{ tags: ["fast"] }, /tags/],
      [{ blocks: [] }, /blocks/],
      [{ blocks: [null] }, /blocks/],
      [{ blocks: [{ type: "html", text: "x" }] }, /blocks/],
      [{ blocks: [{ type: "text", text: " " }] }, /blocks/],
      [{ blocks: [{ type: "list", items: ["a", ""] }] }, /blocks/],
      [{ blocks: [{ type: "video", video: "https://evil.example" }] }, /blocks/],
      [{ blocks: [{ type: "picture", picture: "../x" }] }, /blocks/],
      [{ blocks: [{ type: "text", text: "x".repeat(40_001) }] }, /blocks/],
      [{ blocks: Array(31).fill({ type: "picture", picture: PICTURE }) }, /pictures/],
      [{ blocks: Array(301).fill({ type: "text", text: "x" }) }, /many/],
    ] as const) {
      expect(readGuide(guide(wrong))).toMatch(says);
    }
  });

  it("knows a public name", () => {
    for (const name of ["Ana", "João_7", "The Red-Fox", "猫が好き"]) {
      expect(isPlayerName(name), name).toBe(true);
    }
    for (const name of [
      "ab",
      " Ana",
      "Ana  B",
      "a@b.com",
      "x".repeat(25),
      "Admin",
      "Rimelight Bot",
      "Former player",
      7,
    ]) {
      expect(isPlayerName(name), String(name)).toBe(false);
    }
  });

  it("makes addresses that read back", () => {
    let next = 0;
    const counting = (count: number) => Uint8Array.from({ length: count }, () => next++ % 256);
    const made = Array.from({ length: 200 }, () => newAddress(counting));
    expect(made.every((address) => ADDRESS.test(address))).toBe(true);
    expect(ADDRESS.test("bcdfghj1")).toBe(false);
  });

  it("gives a code only to the app on this computer", () => {
    expect(isAppAddress("http://127.0.0.1:50123/callback")).toBe(true);
    expect(isAppAddress("http://localhost:50123/callback")).toBe(true);
    for (const other of [
      "http://127.0.0.1:80/callback",
      "http://127.0.0.1:50123/callback?x=1",
      "http://127.0.0.1:50123@evil.example/callback",
      "https://evil.example/callback",
      "http://localhost.evil.example:50123/callback",
      "http://127.0.0.1:99999/callback",
    ]) {
      expect(isAppAddress(other), other).toBe(false);
    }
  });
});
