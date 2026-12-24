import { describe, expect, it } from "vite-plus/test";
import {
  allows,
  bodyProblem,
  capsOfRules,
  contentRole,
  identityOf,
  sha256Hex,
  typeFacts,
} from "../src/space/game-content-logic.ts";

const hashOf = (text: string) => sha256Hex(new TextEncoder().encode(text));

describe("game content", () => {
  it("accepts contents only with the hash of their exact bytes", async () => {
    const body = '{"name":"Maçã"}';
    expect(await bodyProblem(body, await hashOf(body))).toBeNull();
    expect(await bodyProblem(`${body} `, await hashOf(body))).toMatch(/hash/);
    expect(await bodyProblem(undefined, "")).toMatch(/missing/);
  });

  it("reads who a record claims to be", () => {
    const record = { id: "a", type: "b", key: "fruit.apple", code: 7, values: {} };
    expect(identityOf(JSON.stringify(record))).toEqual({
      id: "a",
      type: "b",
      key: "fruit.apple",
      code: 7,
    });
    expect(identityOf("null")).toBeNull();
    expect(identityOf('{"id":1}')).toBeNull();
    expect(identityOf("{")).toBeNull();
  });

  it("reads the range of player codes from a type", () => {
    const type = { id: "a", name: "Fruit", key: "fruit", codes: { from: 1, to: 9 } };
    expect(typeFacts(JSON.stringify(type), "a")).toEqual({
      name: "Fruit",
      key: "fruit",
      codes: { from: 1, to: 9 },
    });
    expect(typeFacts(JSON.stringify(type), "b")).toBeNull();
    expect(typeFacts(JSON.stringify({ ...type, codes: { from: "1" } }), "a")).toBeNull();
  });

  it("lets everyone read, editors write and managers release", () => {
    expect(contentRole([])).toBe("viewer");
    expect(contentRole(["hr"])).toBe("viewer");
    expect(contentRole(["game_editor"])).toBe("editor");
    expect(contentRole(["release_manager"])).toBe("manager");
    expect(allows("viewer", "editor")).toBe(false);
    expect(allows("manager", "editor")).toBe(true);
  });

  it("takes the caps from a rules pack, and skips records without one", () => {
    const rules = { types: { Item: { a: { max_amount: 5 }, b: {} } } };
    expect(capsOfRules(rules)).toEqual({ currencies: {}, items: { a: 5 } });
  });
});
