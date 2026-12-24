import { describe, expect, it } from "vite-plus/test";
import {
  allows,
  bodyProblem,
  capsOfRules,
  contentRole,
  identityOf,
  imageType,
  nextVersion,
  releaseName,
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

  it("knows a picture by its bytes, not its name", () => {
    const bytes = (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0));
    expect(imageType(bytes("\x89PNG\r\n\x1a\n...."))).toBe("image/png");
    expect(imageType(bytes("\xff\xd8\xff\xe0"))).toBe("image/jpeg");
    expect(imageType(bytes("RIFF1234WEBPVP8 "))).toBe("image/webp");
    expect(imageType(bytes("RIFF1234WAVE"))).toBeNull();
    expect(imageType(bytes("<svg onload=alert(1)>"))).toBeNull();
    expect(imageType(new Uint8Array())).toBeNull();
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
      preview: false,
    });
    expect(typeFacts('{"id":"a","name":"Gate","class":"variant"}', "a")).toEqual({
      name: "Gate",
      key: "",
      codes: null,
      preview: false,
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

  it("numbers a release by how much it changes", () => {
    expect(nextVersion(null, "game")).toBe("0.1.0");
    expect(nextVersion("0.4.2", "text")).toBe("0.4.3");
    expect(nextVersion("0.4.9", "data")).toBe("0.4.10");
    expect(nextVersion("0.4.2", "game")).toBe("0.5.0");
    expect(nextVersion("0.4.2", "text", true)).toBe("1.0.0");
  });

  it("reads the name of a release", () => {
    expect(releaseName("dev-12")).toEqual({ dev: "12" });
    expect(releaseName("0.4.0")).toEqual({ version: "0.4.0", rc: null });
    expect(releaseName("0.4.0-rc.2")).toEqual({ version: "0.4.0", rc: 2 });
    for (const bad of ["", "dev-0", "0.4", "00.4.0", "0.4.0-rc.0", "0.4.0-rc.1-rc.2", "live"]) {
      expect(releaseName(bad), bad).toBeNull();
    }
  });
});
