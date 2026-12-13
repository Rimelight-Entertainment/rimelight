import { execSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Generates src/utilities.generated.ts from packages/design/spec/utilities.json: the family patterns, the scale keys
// they use, the merge overrides and the colour names. The web merge (src/merge.ts) reads only these tables, so the
// browser bundle does not carry the whole spec. Run via `vp run generate:spec`; test/spec-generated.test.ts checks
// the file is not stale.

const uiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const designRoot = path.resolve(uiRoot, "..", "design");
const utilitiesFile = path.join(designRoot, "spec", "utilities.json");
const outFile = path.join(uiRoot, "src", "utilities.generated.ts");
const themesOutFile = path.join(uiRoot, "src", "themes.generated.ts");
const componentSpecDir = path.join(designRoot, "spec", "components");

export interface SpecPattern {
  group: string;
  keyword?: string;
  utility?: string;
  match?: string;
  prefix?: string;
  values?: string;
  kind?: string;
  negative?: boolean;
}

interface SpecState {
  name: string;
  uiState: string;
  web?: string[];
  attribute?: string;
  complementOf?: string;
}

interface UtilitiesSpec {
  families: Array<{ id: string; patterns: SpecPattern[] }>;
  states?: SpecState[];
  groups: Record<string, unknown>;
  overrides: Record<string, string[]>;
  scales: Record<
    string,
    { keys?: Record<string, unknown>; palettes?: unknown; roles?: Record<string, string> }
  >;
}

export function generateUtilitiesSource(spec: UtilitiesSpec): string {
  // Patterns of a group with `merge: false` (the rl-* hooks and group/peer markers) are left out: an unknown utility
  // passes through the merge, so markers never remove each other.
  const patterns: SpecPattern[] = spec.families.flatMap((f) =>
    f.patterns
      .filter((p) => (spec.groups[p.group] as { merge?: boolean } | undefined)?.merge !== false)
      .map((p) => {
        // Keep only what the classifier reads; the spec's platform and note fields do not affect the merge.
        const out: SpecPattern = { group: p.group };
        for (const k of [
          "keyword",
          "utility",
          "match",
          "prefix",
          "values",
          "kind",
          "negative",
        ] as const) {
          if (p[k] !== undefined) (out as unknown as Record<string, unknown>)[k] = p[k];
        }
        return out;
      }),
  );
  for (const p of patterns) {
    if (!(p.group in spec.groups))
      throw new Error(`generate-spec: pattern names unknown group "${p.group}"`);
  }

  // Scale keys for every `values` name a pattern uses.
  const scaleKeys: Record<string, string[]> = {};
  for (const p of patterns) {
    if (!p.values || scaleKeys[p.values]) continue;
    const scale = spec.scales[p.values];
    if (!scale?.keys) throw new Error(`generate-spec: scale "${p.values}" has no keys`);
    scaleKeys[p.values] = Object.keys(scale.keys);
  }

  // Arbitrary values (`[...]`) by scale: `length` for lengths (spec arbitrary.length), `number` for unitless numbers
  // (spec arbitrary.number). A scale not listed here takes no arbitrary value, so `text-[8px]` is a size and
  // `text-[var(--rl-text)]` is a colour, not a text style.
  const ARBITRARY_KIND: Record<string, "length" | "number"> = {
    spacing: "length",
    controlSize: "length",
    radius: "length",
    borderWidth: "length",
    ringWidth: "length",
    outlineWidth: "length",
    outlineOffset: "length",
    fontSize: "length",
    translate: "length",
    tracking: "length",
    blur: "length",
    leading: "number",
    zIndex: "number",
    opacity: "number",
    order: "number",
    growShrink: "number",
    scale: "number",
    rotate: "number",
    lineClamp: "number",
    duration: "number",
    strokeWidth: "number",
  };
  const arbitrary: Record<string, string> = {};
  for (const name of Object.keys(scaleKeys))
    if (ARBITRARY_KIND[name]) arbitrary[name] = ARBITRARY_KIND[name]!;

  // Colour names a `kind: colour` pattern accepts: role names, intent names (`text-default`, `ring-accented`), palette names
  // and keywords.
  const colour = spec.scales["colour"]!;
  const colourNames = [
    ...Object.keys(colour.roles ?? {}),
    ...Object.keys((colour as { intents?: Record<string, unknown> }).intents ?? {}),
    ...Object.keys((colour.palettes as Record<string, unknown>) ?? {}),
    ...((colour as { keywords?: string[] }).keywords ?? []),
  ];

  // The closed state vocabulary: the fields the web variants read (preset.ts), in spec order.
  const states = (spec.states ?? []).map((st) => {
    const out: Record<string, unknown> = { name: st.name, uiState: st.uiState };
    if (st.web !== undefined) out["web"] = st.web;
    if (st.attribute !== undefined) out["attribute"] = st.attribute;
    if (st.complementOf !== undefined) out["complementOf"] = st.complementOf;
    return out;
  });

  const raw = [
    "// Generated by scripts/generate-spec.ts from packages/design/spec/utilities.json. Do not edit by hand.",
    "",
    "/** One family pattern. `keyword` and `utility` are exact names; `match` is a regular expression; `prefix` takes `values` (a scale) or `kind` (colour). */",
    "export interface UtilityPattern {",
    "  group: string;",
    "  keyword?: string;",
    "  utility?: string;",
    "  match?: string;",
    "  prefix?: string;",
    "  values?: string;",
    "  kind?: string;",
    "  negative?: boolean;",
    "}",
    "",
    `export const UTILITY_PATTERNS: readonly UtilityPattern[] = ${JSON.stringify(patterns)};`,
    "",
    `export const UTILITY_SCALE_KEYS: Readonly<Record<string, readonly string[]>> = ${JSON.stringify(scaleKeys)};`,
    "",
    `export const UTILITY_ARBITRARY: Readonly<Record<string, "length" | "number">> = ${JSON.stringify(arbitrary)};`,
    "",
    `export const UTILITY_GROUP_OVERRIDES: Readonly<Record<string, readonly string[]>> = ${JSON.stringify(spec.overrides)};`,
    "",
    `export const UTILITY_COLOUR_NAMES: readonly string[] = ${JSON.stringify(colourNames)};`,
    "",
    "/** One state of the closed vocabulary (spec `states`). Its selector is `web` plus `attribute`; a complement is the negation of `complementOf`. */",
    "export interface UiStateDef {",
    "  name: string;",
    "  uiState: string;",
    "  web?: readonly string[];",
    "  attribute?: string;",
    "  complementOf?: string;",
    "}",
    "",
    `export const UI_STATES: readonly UiStateDef[] = ${JSON.stringify(states)};`,
    "",
  ].join("\n");

  try {
    return execSync("vp fmt --stdin-filepath=utilities.generated.ts", {
      input: raw,
      encoding: "utf8",
      cwd: uiRoot,
    });
  } catch {
    return raw;
  }
}

export interface SpecTheme {
  name: string;
  theme: unknown;
}

const kebab = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

// One defineTheme call per spec file with a `theme` block. The theme name is the kebab-case component name, which is
// what the app's UIConfig.ui keys use; the export is RL<Name>Theme, as the components imported it.
// The `placeholder` slot is the ::placeholder of the field control (SCHEMA structure rule 3): the `input` slot, or
// `textarea` for a textarea. The spec keeps the bare utilities in that slot (the Slint side reads them). The web writes
// each one with the `placeholder:` variant into the control slot, so the control is styled as its placeholder and the
// theme has no web-only modifier.
function applyPlaceholderSlot(theme: unknown): unknown {
  if (theme === null || typeof theme !== "object") return theme;
  const base = (theme as { base?: Record<string, unknown> }).base;
  if (!base) return theme;
  const placeholder = base["placeholder"];
  if (typeof placeholder !== "string") return theme;
  const control = ["input", "textarea"].find((slot) => typeof base[slot] === "string");
  if (control === undefined) return theme;
  const prefixed = placeholder
    .split(/\s+/)
    .filter(Boolean)
    .map((u) => `placeholder:${u}`)
    .join(" ");
  const current = base[control] as string;
  return { ...theme, base: { ...base, [control]: `${current} ${prefixed}` } };
}

export function generateThemesSource(themes: SpecTheme[]): string {
  const sorted = [...themes].sort((a, b) => a.name.localeCompare(b.name));
  const body = sorted.map(
    ({ name, theme }) =>
      `export const RL${name}Theme = defineTheme(${JSON.stringify(kebab(name))}, ${JSON.stringify(applyPlaceholderSlot(theme))});`,
  );
  const raw = [
    "// Generated by scripts/generate-spec.ts from packages/design/spec/components/*.json (theme blocks). Do not edit by hand.",
    'import { defineTheme } from "./resolver";',
    "",
    ...body,
    "",
  ].join("\n");

  try {
    return execSync("vp fmt --stdin-filepath=themes.generated.ts", {
      input: raw,
      encoding: "utf8",
      cwd: uiRoot,
    });
  } catch {
    return raw;
  }
}

export function readSpecThemes(dir: string = componentSpecDir): SpecTheme[] {
  const out: SpecTheme[] = [];
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith(".json")) continue;
    const spec = JSON.parse(readFileSync(path.join(dir, file), "utf8")) as {
      name: string;
      theme?: unknown;
    };
    // `"theme": null` marks a component with no theme (the spec's own convention).
    if (spec.theme !== undefined && spec.theme !== null)
      out.push({ name: spec.name, theme: spec.theme });
  }
  return out;
}

if (import.meta.main) {
  const spec = JSON.parse(readFileSync(utilitiesFile, "utf8")) as UtilitiesSpec;
  writeFileSync(outFile, generateUtilitiesSource(spec));
  console.log(`Wrote ${path.relative(uiRoot, outFile)}`);
  writeFileSync(themesOutFile, generateThemesSource(readSpecThemes()));
  console.log(`Wrote ${path.relative(uiRoot, themesOutFile)}`);
}
