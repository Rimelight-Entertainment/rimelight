import { describe, expect, it } from "vite-plus/test";
import {
  atTier,
  canStartResearch,
  gateFailure,
  hasConcluded,
  proficiencyLevel,
  type GateState,
} from "../src/api/title-estate";
import { rulesOfPack, type Gate } from "../src/space/game-content-logic.ts";

describe("estate tiers", () => {
  it("has a number for each tier in the list and nothing for any other", () => {
    expect([1, 2].map((tier) => atTier([0, 100], tier))).toEqual([0, 100]);
    for (const tier of [0, -1, 3, 1.5]) expect(atTier([0, 100], tier)).toBeUndefined();
  });
});

describe("estate runs", () => {
  it("holds a run as concluded from its end onward, and running before it", () => {
    const endsAt = new Date("2026-11-04T00:00:00Z");
    expect(hasConcluded(endsAt, new Date("2026-11-03T23:59:59Z"))).toBe(false);
    expect(hasConcluded(endsAt, endsAt)).toBe(true);
    expect(hasConcluded(endsAt, new Date("2026-11-05T12:00:00Z"))).toBe(true);
  });
});

describe("research slots", () => {
  it("allows five researches at once and no more", () => {
    expect(canStartResearch(0)).toBe(true);
    expect(canStartResearch(4)).toBe(true);
    expect(canStartResearch(5)).toBe(false);
  });
});

describe("gate conditions", () => {
  const state: GateState = {
    facilityTiers: new Map([["dock", 4]]),
    completedResearch: new Set(["ships"]),
    levels: new Map([["mining", 10]]),
    balances: new Map([["gold", 100]]),
  };
  const tier = (at_least: number, facility = "dock"): Gate => ({
    case: "facility_tier",
    facility,
    at_least,
  });
  const done = (research: string): Gate => ({ case: "research_done", research });
  const level = (at_least: number, proficiency = "mining"): Gate => ({
    case: "proficiency_level",
    proficiency,
    at_least,
  });
  const balance = (at_least: number, currency = "gold"): Gate => ({
    case: "balance",
    currency,
    at_least,
  });

  it("holds on the boundary and fails one above it", () => {
    expect(gateFailure([], state)).toBeNull();
    expect(gateFailure([tier(4), done("ships"), level(10), balance(100)], state)).toBeNull();
    expect(gateFailure([tier(5)], state)).toBe("below-tier");
    expect(gateFailure([done("digging")], state)).toBe("not-completed");
    expect(gateFailure([level(11)], state)).toBe("below-level");
    expect(gateFailure([balance(101)], state)).toBe("below-balance");
  });

  it("treats a facility that was never levelled as tier 1", () => {
    expect(gateFailure([tier(1, "mill")], state)).toBeNull();
    expect(gateFailure([tier(2, "mill")], state)).toBe("below-tier");
  });

  it("refuses what the release doesn't have", () => {
    expect(gateFailure([balance(0, "shells")], state)).toBe("unknown");
    expect(gateFailure([level(0, "fishing")], state)).toBe("unknown");
    expect(gateFailure([{ case: "moon_phase" } as unknown as Gate], state)).toBe("unknown");
  });

  it("gives the first reason, also through groups", () => {
    expect(gateFailure([tier(1), balance(999), tier(9)], state)).toBe("below-balance");
    const both: Gate = { case: "all_of", conditions: [tier(4), balance(100)] };
    expect(gateFailure([{ case: "any_of", conditions: [level(99), both] }], state)).toBeNull();
    const none: Gate = { case: "any_of", conditions: [level(99), tier(9)] };
    expect(gateFailure([none], state)).toBe("below-level");
    expect(gateFailure([{ case: "any_of" }], state)).toBe("unknown");
  });
});

describe("proficiency levels", () => {
  it("reads the level from the release's curve", () => {
    const rules = rulesOfPack({
      types: {
        Curve: {
          "ff1a4895-bd21-4f19-939c-bc9a672a913b": { first_level: 1, values: [830_000, 1_740_000] },
        },
      },
    });
    expect([0, 82, 83, 173, 174, 9_999].map((xp) => proficiencyLevel(rules, xp))).toEqual([
      0, 0, 1, 1, 2, 2,
    ]);
    expect(proficiencyLevel(rulesOfPack({ types: {} }), 83)).toBeUndefined();
  });
});
