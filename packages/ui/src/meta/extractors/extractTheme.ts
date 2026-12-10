import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ThemeMeta } from "../types.ts";

// The theme of each component comes from its spec file's `theme` block (packages/design/spec/components/<Name>.json),
// the same data the generated themes module (src/themes.generated.ts) is built from. A component whose spec has no
// theme (or no spec file) has no theme meta.

/** String and string-array leaves only: the shape the docs read. Other values are not theme classes. */
function classValue(val: unknown): string | string[] | undefined {
  if (typeof val === "string") return val;
  if (Array.isArray(val)) {
    const items = val.filter((item): item is string => typeof item === "string");
    return items.length > 0 ? items : undefined;
  }
  return undefined;
}

function extractThemeFromSpec(theme: Record<string, unknown>): ThemeMeta {
  const slots = Array.isArray(theme["slots"])
    ? theme["slots"].filter((s): s is string => typeof s === "string")
    : [];

  const base: Record<string, string | string[]> = {};
  const baseRaw = theme["base"];
  if (baseRaw && typeof baseRaw === "object") {
    for (const [key, val] of Object.entries(baseRaw)) {
      const value = classValue(val);
      if (value !== undefined) base[key] = value;
    }
  }

  // `variants` keeps object groups only; `color: "auto"` is the palette variable and has no option classes here.
  const variants: ThemeMeta["variants"] = {};
  const variantsRaw = theme["variants"];
  if (variantsRaw && typeof variantsRaw === "object") {
    for (const [variant, group] of Object.entries(variantsRaw)) {
      if (!group || typeof group !== "object") continue;
      const options: Record<string, Record<string, string | string[]>> = {};
      for (const [option, slotsRaw] of Object.entries(group)) {
        if (!slotsRaw || typeof slotsRaw !== "object") continue;
        const leaf: Record<string, string | string[]> = {};
        for (const [slot, val] of Object.entries(slotsRaw)) {
          const value = classValue(val);
          if (value !== undefined) leaf[slot] = value;
        }
        if (Object.keys(leaf).length > 0) options[option] = leaf;
      }
      if (Object.keys(options).length > 0) variants[variant] = options;
    }
  }

  const compoundRaw = theme["compoundVariants"];
  const compoundVariants: Record<string, unknown>[] = Array.isArray(compoundRaw)
    ? compoundRaw.filter((cv): cv is Record<string, unknown> => !!cv && typeof cv === "object")
    : [];

  const defaultRaw = theme["defaultVariants"];
  const defaultVariants: Record<string, unknown> =
    defaultRaw && typeof defaultRaw === "object"
      ? { ...(defaultRaw as Record<string, unknown>) }
      : {};

  return { slots, base, variants, compoundVariants, defaultVariants };
}

/** Theme meta for each named component that has a spec file with a theme block. */
export function extractAllThemesMeta(
  componentNames: string[],
  specDir: string,
): Record<string, ThemeMeta> {
  const results: Record<string, ThemeMeta> = {};
  for (const name of componentNames) {
    const file = path.join(specDir, `${name}.json`);
    if (!existsSync(file)) continue;
    const spec = JSON.parse(readFileSync(file, "utf8")) as {
      theme?: Record<string, unknown> | null;
    };
    if (spec.theme) results[name] = extractThemeFromSpec(spec.theme);
  }
  return results;
}
