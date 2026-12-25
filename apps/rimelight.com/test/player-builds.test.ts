import { describe, expect, it } from "vite-plus/test";
import {
  ADDRESS,
  isAppAddress,
  isPlayerName,
  newAddress,
  readBuild,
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
    for (const other of [
      "http://127.0.0.1:80/callback",
      "http://127.0.0.1:50123/callback?x=1",
      "http://127.0.0.1:50123@evil.example/callback",
      "https://evil.example/callback",
      "http://localhost:50123/callback",
      "http://127.0.0.1:99999/callback",
    ]) {
      expect(isAppAddress(other), other).toBe(false);
    }
  });
});
