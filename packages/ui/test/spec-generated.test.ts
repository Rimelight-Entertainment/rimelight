import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vite-plus/test";
import {
  generateThemesSource,
  generateUtilitiesSource,
  readSpecThemes,
} from "../scripts/generate-spec.ts";
import { RLButtonTheme } from "../src/themes.generated";
import { RLChipTheme } from "../src/themes.generated";

const here = path.dirname(fileURLToPath(import.meta.url));
const uiSrc = path.join(here, "..", "src");
const designSpec = path.join(here, "..", "..", "design", "spec");

describe("generated spec modules (run `vp run generate:spec`)", () => {
  it("utilities.generated.ts matches spec/utilities.json", () => {
    const spec = JSON.parse(readFileSync(path.join(designSpec, "utilities.json"), "utf8"));
    expect(readFileSync(path.join(uiSrc, "utilities.generated.ts"), "utf8")).toBe(
      generateUtilitiesSource(spec),
    );
  });

  it("themes.generated.ts matches the spec theme blocks", () => {
    expect(readFileSync(path.join(uiSrc, "themes.generated.ts"), "utf8")).toBe(
      generateThemesSource(readSpecThemes()),
    );
  });

  // An option with no classes (`list: {}`) is still a variant option: it keeps the prop type the old theme had.
  it("the spec theme keeps empty variant options through the generator", () => {
    const checkbox = readSpecThemes().find((t) => t.name === "Checkbox");
    expect(checkbox).toBeDefined();
    const layout = (checkbox!.theme as { variants: { layout: Record<string, unknown> } }).variants
      .layout;
    expect(Object.keys(layout)).toEqual(["list", "card"]);
    expect(layout["list"]).toEqual({});
    expect(
      generateThemesSource([{ name: "X", theme: { variants: { layout: { list: {} } } } }]),
    ).toContain("layout: { list: {} }");
  });

  it("the generated module exports one resolver per spec theme, named RL<Name>Theme", () => {
    expect(typeof RLButtonTheme).toBe("function");
    expect(typeof RLChipTheme).toBe("function");
    expect(RLButtonTheme.setup).toBeTypeOf("function");
  });
});
