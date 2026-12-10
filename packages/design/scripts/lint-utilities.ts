// Utility lint (SCHEMA.md "Utility language"; README 4.3). Classifies every utility token of a ui or class string
// against spec/utilities.json. Node only, no dependencies.
//
// Statuses:
//   shared         means the same on the web (UnoCSS) and in Slint.
//   web-only       allowed in theme strings, ignored by the Slint resolver, not allowed in app ui/class strings.
//                  Includes CSS-only arbitrary values (`[calc(...)]`, `[var(...)]`, `[1fr_auto]`), which have no Slint form.
//   unresolved     no token, role, intent, palette shade, keyword or literal matches (or an unknown modifier).
//   arbitrary-ok   an arbitrary value of a shared form (`[12px]`, `[#RRGGBB]`, `[3]`).
//   arbitrary-bad  a shared arbitrary form (`[12px]`, `[3]`) that no utility of that prefix accepts (`bg-[12px]`).
//
// Usage (from packages/design):
//   node scripts/lint-utilities.ts themes
//       Classifies every spec theme block. Exit 1 on an unresolved or arbitrary-bad token. Web-only is listed, not failed.
//   node scripts/lint-utilities.ts source <glob...>
//       Scans TSX/TS files for `ui={{...}}`, `class="..."`, `class={...}` and `class:name` on RL components. Exit 1 on an
//       unresolved, web-only or arbitrary-bad token.

import { globSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export type Status = "shared" | "web-only" | "unresolved" | "arbitrary-ok" | "arbitrary-bad";

export interface TokenResult {
  token: string;
  modifiers: string[];
  base: string;
  status: Status;
  reason: string;
}

interface Pattern {
  prefix?: string;
  values?: string;
  kind?: string;
  keyword?: string;
  utility?: string;
  match?: string;
  group: string;
  negative?: boolean;
  platform?: string;
}

interface Family {
  id: string;
  platform: string;
  patterns: Pattern[];
}

interface UnresolvedEntry {
  family: string;
  names: string[];
  kind?: string;
  note?: string;
}

export interface UtilitySpec {
  modifiers: Array<{ name: string; kind: string; platform: string }>;
  states?: Array<{ name: string; uiState: string }>;
  scales: Record<string, { keys?: Record<string, unknown>; [key: string]: unknown }>;
  families: Family[];
  unresolved: UnresolvedEntry[];
}

type Shared = "shared" | "web-only";

interface Index {
  states: Set<string>;
  exact: Map<string, { status: Shared; group: string }>;
  prefixed: Array<{ prefix: string; pattern: Pattern; status: Shared }>;
  matchers: Array<{ re: RegExp; status: Shared; group: string }>;
  scaleKeys: Map<string, Set<string>>;
  colourNames: Set<string>;
  paletteShades: Set<string>;
  paletteRoles: Set<string>;
  palettes: Set<string>;
  unresolved: Array<{ re: RegExp; entry: UnresolvedEntry; name: string }>;
  sharedModifiers: Set<string>;
}

const DESIGN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const UTILITIES_FILE = path.join(DESIGN_ROOT, "spec", "utilities.json");
const COMPONENTS_DIR = path.join(DESIGN_ROOT, "spec", "components");

/**
 * Pseudo-elements, positions and motion forms that have no named state: web-only. A state is one of `spec.states`;
 * `group-<state>` is the same state under the root's group marker.
 */
const WEB_MODIFIERS = new Set([
  "after",
  "before",
  "placeholder",
  "backdrop",
  "first-of-type",
  "last-of-type",
  "motion-safe",
]);
const UNRESOLVED_NAME = /^<.*>$/;

export function loadSpec(file: string = UTILITIES_FILE): UtilitySpec {
  return JSON.parse(readFileSync(file, "utf8")) as UtilitySpec;
}

const indexes = new WeakMap<UtilitySpec, Index>();

/** Builds the lookup tables once per spec object. */
function indexOf(spec: UtilitySpec): Index {
  const cached = indexes.get(spec);
  if (cached) return cached;

  const exact = new Map<string, { status: Shared; group: string }>();
  const prefixed: Index["prefixed"] = [];
  const matchers: Index["matchers"] = [];
  for (const family of spec.families) {
    for (const pattern of family.patterns) {
      const status: Shared =
        (pattern.platform ?? family.platform) === "web" ? "web-only" : "shared";
      const name = pattern.keyword ?? pattern.utility;
      if (name !== undefined) {
        if (!exact.has(name)) exact.set(name, { status, group: pattern.group });
      } else if (pattern.match !== undefined) {
        matchers.push({ re: new RegExp(pattern.match), status, group: pattern.group });
      } else if (pattern.prefix !== undefined) {
        prefixed.push({ prefix: pattern.prefix, pattern, status });
      }
    }
  }
  prefixed.sort((a, b) => b.prefix.length - a.prefix.length);

  const scaleKeys = new Map<string, Set<string>>();
  for (const [name, scale] of Object.entries(spec.scales)) {
    if (name === "colour") continue;
    scaleKeys.set(name, new Set(Object.keys(scale.keys ?? {})));
  }

  const colour = spec.scales["colour"] as unknown as {
    roles: Record<string, string>;
    intents: Record<string, unknown>;
    keywords: string[];
    palettes: Record<string, string>;
    shades: string[];
    paletteRoles: Record<string, unknown>;
  };
  const colourNames = new Set([
    ...Object.keys(colour.roles),
    ...Object.keys(colour.intents),
    ...colour.keywords,
  ]);

  const unresolved: Index["unresolved"] = [];
  for (const entry of spec.unresolved) {
    for (const name of entry.names) {
      if (UNRESOLVED_NAME.test(name)) continue;
      const source = name
        .split("*")
        .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
        .join(".+");
      unresolved.push({ re: new RegExp(`^${source}$`), entry, name });
    }
  }

  // Shared modifiers: the non-state shared names (`dark`, `sm`..`xl`, `motion-reduce`) and every named state.
  const sharedModifiers = new Set([
    ...spec.modifiers
      .filter((m) => m.platform === "shared" && !m.name.includes("<") && m.name !== "!")
      .map((m) => m.name),
    ...(spec.states ?? []).map((st) => st.name),
  ]);

  const index: Index = {
    states: new Set((spec.states ?? []).map((st) => st.name)),
    exact,
    prefixed,
    matchers,
    scaleKeys,
    colourNames,
    paletteShades: new Set(colour.shades),
    paletteRoles: new Set(Object.keys(colour.paletteRoles)),
    palettes: new Set(Object.keys(colour.palettes)),
    unresolved,
    sharedModifiers,
  };
  indexes.set(spec, index);
  return index;
}

// Splits on `:` outside brackets and parentheses, so `[&:not(:first-child)]:-ms-px` has one modifier.
export function splitModifiers(token: string): { modifiers: string[]; utility: string } {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < token.length; i++) {
    const c = token[i];
    if (c === "[" || c === "(") depth++;
    else if (c === "]" || c === ")") depth = Math.max(0, depth - 1);
    else if (c === ":" && depth === 0) {
      parts.push(token.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(token.slice(start));
  return { modifiers: parts.slice(0, -1), utility: parts[parts.length - 1] ?? "" };
}

function classifyModifier(modifier: string, index: Index): { status: Status; reason: string } {
  if (index.sharedModifiers.has(modifier)) return { status: "shared", reason: "shared modifier" };
  if (modifier.startsWith("[") && modifier.includes("&"))
    return { status: "web-only", reason: "arbitrary selector" };
  if (/^\[[^\]]*:[^\]]*\]$/.test(modifier))
    return { status: "web-only", reason: "arbitrary property" };
  if (modifier.startsWith("group/")) return { status: "web-only", reason: "named group" };
  if (modifier.startsWith("group-")) {
    const state = modifier.slice("group-".length);
    if (index.states.has(state)) return { status: "shared", reason: "group state" };
    return { status: "web-only", reason: `group state \`${state}\` is not a named state` };
  }
  if (modifier.startsWith("peer-") || modifier === "peer")
    return { status: "web-only", reason: "peer selector" };
  if (modifier.startsWith("has-") || modifier.startsWith("not-"))
    return { status: "web-only", reason: "has/not selector" };
  if (WEB_MODIFIERS.has(modifier)) return { status: "web-only", reason: "web pseudo or direction" };
  if (modifier.startsWith("data-["))
    return { status: "web-only", reason: "data attribute other than the shared states" };
  // Aria states other than the shared ones (aria-expanded, aria-[current=location]) are web-only until a named state exists.
  if (modifier.startsWith("aria-"))
    return {
      status: "web-only",
      reason: `aria state \`${modifier}\` is web-only (no named state yet)`,
    };
  if (/^max-(sm|md|lg|xl|2xl)$/.test(modifier))
    return { status: "web-only", reason: "max-width viewport query is web-only" };
  return { status: "unresolved", reason: `unknown modifier \`${modifier}\`` };
}

const ARBITRARY = /^(.+)-\[(.+)\](?:\/(\d+))?$/;

type ArbitraryKind = "colour" | "length" | "number";

function arbitraryKind(inner: string): ArbitraryKind | undefined {
  if (/^(#|rgb|hsl|oklch|var\()/.test(inner)) return "colour";
  if (/^-?\d*\.?\d+(px|%|rem|em|vh|vw)$/.test(inner)) return "length";
  if (/^-?\d*\.?\d+$/.test(inner)) return "number";
  return undefined;
}

function alphaOk(alpha: string | undefined): boolean {
  return alpha === undefined || Number(alpha) <= 100;
}

/** Does a colour name (role, intent, keyword, palette, palette shade or palette role, with optional `/NN`) resolve? */
function colourAccepts(rest: string, index: Index): boolean {
  const slash = rest.lastIndexOf("/");
  const name = slash >= 0 && /^\d+$/.test(rest.slice(slash + 1)) ? rest.slice(0, slash) : rest;
  if (slash >= 0 && !alphaOk(rest.slice(slash + 1))) return false;
  if (index.colourNames.has(name)) return true;
  if (index.palettes.has(name)) return true;
  for (const palette of index.palettes) {
    if (!name.startsWith(`${palette}-`)) continue;
    const suffix = name.slice(palette.length + 1);
    if (index.paletteShades.has(suffix) || index.paletteRoles.has(suffix)) return true;
  }
  return false;
}

function patternAccepts(pattern: Pattern, rest: string, index: Index): boolean {
  if (pattern.values !== undefined) return index.scaleKeys.get(pattern.values)?.has(rest) ?? false;
  if (pattern.kind === "colour") return colourAccepts(rest, index);
  return false;
}

/** Classifies a utility without its modifiers. The `!` suffix is stripped before lookup. */
function classifyBase(utility: string, index: Index): { status: Status; reason: string } {
  if (utility === "") return { status: "unresolved", reason: "empty utility" };
  // `max-w-(--rl-container)`: a CSS variable reference, the per-instance geometry the web reads at run time.
  if (/^-?[a-z-]+-\(--[^)]+\)$/.test(utility))
    return {
      status: "web-only",
      reason: "CSS variable reference (per-instance geometry), web-only",
    };
  if (utility.startsWith("!"))
    return {
      status: "unresolved",
      reason: "important is a suffix (`hidden!`); the prefix form is not accepted",
    };
  if (utility.startsWith("[")) {
    if (/^\[[^\]]*:[^\]]*\]!?$/.test(utility))
      return { status: "web-only", reason: "arbitrary property" };
    return { status: "arbitrary-bad", reason: "bare arbitrary value needs a utility prefix" };
  }

  const core = utility.endsWith("!") ? utility.slice(0, -1) : utility;
  const negative = core.startsWith("-");
  const body = negative ? core.slice(1) : core;

  const exact = index.exact.get(body) ?? index.exact.get(body.replace(/\/\d+$/, ""));
  if (exact)
    return {
      status: exact.status,
      reason: `${exact.status === "web-only" ? "web-only" : "keyword"} in group ${exact.group}`,
    };

  const arbitrary = ARBITRARY.exec(body);
  if (arbitrary) {
    return classifyArbitrary(arbitrary[1]!, arbitrary[2]!, arbitrary[3] !== undefined, index);
  }

  for (const candidate of index.prefixed) {
    if (!body.startsWith(`${candidate.prefix}-`)) continue;
    if (negative && !candidate.pattern.negative) continue;
    const rest = body.slice(candidate.prefix.length + 1);
    if (!patternAccepts(candidate.pattern, rest, index)) continue;
    return {
      status: candidate.status,
      reason: `${candidate.status === "web-only" ? "web-only" : "shared"} utility, group ${candidate.pattern.group}`,
    };
  }

  for (const matcher of index.matchers) {
    if (matcher.re.test(core))
      return {
        status: matcher.status,
        reason: `${matcher.status === "web-only" ? "web-only" : "shared"} utility, group ${matcher.group}`,
      };
  }

  for (const unresolved of index.unresolved) {
    if (unresolved.re.test(body) || unresolved.re.test(core)) {
      return {
        status: "unresolved",
        reason: `${unresolved.entry.kind ?? "unresolved"}: ${unresolved.entry.note ?? unresolved.name}`,
      };
    }
  }

  return { status: "unresolved", reason: "no utility, token, role or palette matches" };
}

function classifyArbitrary(
  prefix: string,
  inner: string,
  hasAlpha: boolean,
  index: Index,
): { status: Status; reason: string } {
  if (inner.startsWith("var(")) return { status: "web-only", reason: "`var(...)` is web-only" };
  // Web-only positioning and grid utilities (`top-*`, `grid-cols-*`) are matched by regular expression, not by prefix.
  const webMatch = index.matchers.find((m) => m.status === "web-only" && m.re.test(`${prefix}-1`));
  const kind = arbitraryKind(inner);
  if (webMatch && kind !== undefined)
    return {
      status: "web-only",
      reason: `\`${prefix}-[...]\` is a web-only utility (group ${webMatch.group})`,
    };
  // CSS-only values (calc, grid templates, keywords, property-typed values) have no Slint form: web-only.
  if (kind === undefined)
    return {
      status: "web-only",
      reason: `\`[${inner}]\` is a CSS-only arbitrary value (no shared form)`,
    };
  if (kind === "colour") {
    const accepts = index.prefixed.some((c) => c.prefix === prefix && c.pattern.kind === "colour");
    if (!accepts) return { status: "arbitrary-bad", reason: `\`${prefix}-[...]\` takes no colour` };
    if (!inner.startsWith("#"))
      return { status: "web-only", reason: `\`${inner.slice(0, 4)}(...)\` colour is web-only` };
    if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(inner))
      return { status: "arbitrary-bad", reason: `\`${inner}\` is not a hex colour` };
    return { status: "arbitrary-ok", reason: hasAlpha ? "hex colour with alpha" : "hex colour" };
  }
  if (kind === "length") {
    const unit = /(px|%|rem|em|vh|vw)$/.exec(inner)?.[1];
    if (unit === "rem" || unit === "em" || unit === "vh" || unit === "vw")
      return {
        status: "web-only",
        reason: `\`${unit}\` length is web-only (Slint lengths are px)`,
      };
    const accepts = index.prefixed.some(
      (c) => c.prefix === prefix && c.pattern.values !== undefined,
    );
    if (!accepts) return { status: "arbitrary-bad", reason: `\`${prefix}-[...]\` takes no length` };
    return { status: "arbitrary-ok", reason: "shared length" };
  }
  const accepts = index.prefixed.some((c) => c.prefix === prefix && c.pattern.values !== undefined);
  if (!accepts) return { status: "arbitrary-bad", reason: `\`${prefix}-[...]\` takes no number` };
  return { status: "arbitrary-ok", reason: "unitless number" };
}

/** Classifies one whitespace-free token (modifiers included). */
export function classifyToken(token: string, spec: UtilitySpec = loadSpec()): TokenResult {
  const index = indexOf(spec);
  const { modifiers, utility } = splitModifiers(token);
  const modifierResults = modifiers.map((m) => ({ modifier: m, ...classifyModifier(m, index) }));
  const blocked = modifierResults.find((m) => m.status === "unresolved");
  if (blocked) {
    return { token, modifiers, base: utility, status: "unresolved", reason: blocked.reason };
  }
  const base = classifyBase(utility, index);
  if (base.status === "unresolved" || base.status === "arbitrary-bad") {
    return { token, modifiers, base: utility, status: base.status, reason: base.reason };
  }
  const web = modifierResults.find((m) => m.status === "web-only");
  if (web) return { token, modifiers, base: utility, status: "web-only", reason: web.reason };
  return { token, modifiers, base: utility, status: base.status, reason: base.reason };
}

/** Classifies every token of a class string. Empty tokens are skipped. */
export function classify(classString: string, spec: UtilitySpec = loadSpec()): TokenResult[] {
  return classString
    .split(/\s+/)
    .filter((token) => token !== "")
    .map((token) => classifyToken(token, spec));
}

export const COUNTED: Status[] = [
  "shared",
  "web-only",
  "unresolved",
  "arbitrary-ok",
  "arbitrary-bad",
];

export function emptyCounts(): Record<Status, number> {
  return { shared: 0, "web-only": 0, unresolved: 0, "arbitrary-ok": 0, "arbitrary-bad": 0 };
}

// ---------- theme mode ----------

export interface ThemeEntry {
  location: string;
  text: string;
}

/** Every class string of a spec theme block, with its slot and variant location. */
export function themeEntries(theme: Record<string, unknown>): ThemeEntry[] {
  const entries: ThemeEntry[] = [];
  const collect = (value: unknown, where: string): void => {
    if (typeof value === "string") entries.push({ location: where, text: value });
    else if (value !== null && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) collect(child, `${where}.${key}`);
    }
  };
  collect(theme["base"] ?? {}, "base");
  // Top-level strings under `variants` are the component's default `color`/`variant` prop values, not class strings.
  const variants =
    theme["variants"] !== null && typeof theme["variants"] === "object" ? theme["variants"] : {};
  for (const [name, group] of Object.entries(variants)) {
    if (group !== null && typeof group === "object") collect(group, `variants.${name}`);
  }
  const compound = Array.isArray(theme["compoundVariants"]) ? theme["compoundVariants"] : [];
  compound.forEach((entry: { class?: unknown }, i: number) => {
    collect(entry.class ?? {}, `compound[${i}].class`);
  });
  return entries;
}

export interface ComponentSummary {
  component: string;
  counts: Record<Status, number>;
  findings: Array<TokenResult & { location: string }>;
}

export function lintThemes(
  spec: UtilitySpec = loadSpec(),
  componentsDir: string = COMPONENTS_DIR,
): ComponentSummary[] {
  const summaries: ComponentSummary[] = [];
  for (const file of readdirSync(componentsDir)
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    const json = JSON.parse(readFileSync(path.join(componentsDir, file), "utf8")) as {
      name?: string;
      theme?: Record<string, unknown>;
    };
    if (!json.theme) continue;
    const summary: ComponentSummary = {
      component: json.name ?? file.replace(/\.json$/, ""),
      counts: emptyCounts(),
      findings: [],
    };
    for (const entry of themeEntries(json.theme)) {
      for (const result of classify(entry.text, spec)) {
        summary.counts[result.status] += 1;
        if (result.status !== "shared")
          summary.findings.push({ ...result, location: entry.location });
      }
    }
    summaries.push(summary);
  }
  return summaries;
}

// ---------- source mode ----------

export interface ClassString {
  line: number;
  component: string;
  attr: string;
  value: string;
}

/** Index of the character that closes the `{` at `open`, skipping strings, template literals and comments. */
function matchClose(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'" || c === "`") {
      i = readString(text, i).end - 1;
    } else if (c === "/" && text[i + 1] === "/") {
      const nl = text.indexOf("\n", i);
      i = nl < 0 ? text.length : nl;
    } else if (c === "/" && text[i + 1] === "*") {
      const close = text.indexOf("*/", i + 2);
      i = close < 0 ? text.length : close + 1;
    } else if (c === "{") {
      depth++;
    } else if (c === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return text.length - 1;
}

/** Reads a quoted or template string starting at `start`. Template `${...}` parts become a space. */
function readString(text: string, start: number): { text: string; end: number } {
  const quote = text[start];
  let out = "";
  let j = start + 1;
  while (j < text.length) {
    const c = text[j];
    if (c === "\\") {
      out += text[j + 1] ?? "";
      j += 2;
      continue;
    }
    if (c === quote) return { text: out, end: j + 1 };
    if (quote === "`" && c === "$" && text[j + 1] === "{") {
      j = matchClose(text, j + 1) + 1;
      out += " ";
      continue;
    }
    out += c;
    j++;
  }
  return { text: out, end: text.length };
}

function isObjectKey(text: string, start: number, end: number): boolean {
  let before = start - 1;
  while (before >= 0 && /\s/.test(text[before]!)) before--;
  let after = end;
  while (after < text.length && /\s/.test(text[after]!)) after++;
  return (
    (text[before] === "{" || text[before] === ",") && text[after] === ":" && text[after + 1] !== ":"
  );
}

/** The character before `start`, skipping whitespace (empty at the start of the expression). */
function previousChar(text: string, start: number): string {
  let before = start - 1;
  while (before >= 0 && /\s/.test(text[before]!)) before--;
  return before >= 0 ? text[before]! : "";
}

/**
 * The string values of a JavaScript expression. Object keys, comments and comparison operands (`x === "vertical"`) are
 * not values. `ui` takes only the values that sit where a class string can: after `:`, `?`, `[` or `,`. `class` takes every
 * other string, so a ternary or a call argument counts.
 */
export function stringValues(expression: string, mode: "ui" | "class" = "class"): string[] {
  const values: string[] = [];
  for (let i = 0; i < expression.length;) {
    const c = expression[i];
    if (c === '"' || c === "'" || c === "`") {
      const { text, end } = readString(expression, i);
      const prev = previousChar(expression, i);
      const comparison = prev === "=" || prev === "!";
      const uiValue = mode === "class" || (prev !== "" && ":?[,".includes(prev));
      if (!isObjectKey(expression, i, end) && !comparison && uiValue) values.push(text);
      i = end;
    } else if (c === "/" && expression[i + 1] === "/") {
      const nl = expression.indexOf("\n", i);
      i = nl < 0 ? expression.length : nl;
    } else if (c === "/" && expression[i + 1] === "*") {
      const close = expression.indexOf("*/", i + 2);
      i = close < 0 ? expression.length : close + 2;
    } else {
      i++;
    }
  }
  return values;
}

const isClassAttr = (attr: string): boolean => attr === "class" || attr === "className";

/** Finds RL component tags and returns their `ui`, `class` and `class:name` strings. */
export function extractClassStrings(text: string): ClassString[] {
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === "\n") lineStarts.push(i + 1);
  const lineOf = (index: number): number => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid]! <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };

  const out: ClassString[] = [];
  for (const tag of text.matchAll(/<(RL[A-Za-z0-9_]*)(?=[\s/>])/g)) {
    const component = tag[1]!;
    let pos = tag.index + tag[0].length;
    while (pos < text.length) {
      while (pos < text.length && /\s/.test(text[pos]!)) pos++;
      const c = text[pos];
      if (c === undefined || c === ">" || c === "/") break;
      if (c === "{") {
        pos = matchClose(text, pos) + 1;
        continue;
      }
      const name = /^[A-Za-z_$][\w$:.-]*/.exec(text.slice(pos, pos + 200))?.[0];
      if (name === undefined) {
        pos++;
        continue;
      }
      const attrLine = lineOf(pos);
      pos += name.length;
      while (pos < text.length && /\s/.test(text[pos]!)) pos++;
      if (text[pos] !== "=") {
        if (name.startsWith("class:"))
          out.push({ line: attrLine, component, attr: "class:", value: name.slice(6) });
        continue;
      }
      pos++;
      while (pos < text.length && /\s/.test(text[pos]!)) pos++;
      const q = text[pos];
      if (q === '"' || q === "'") {
        const end = text.indexOf(q, pos + 1);
        const value = text.slice(pos + 1, end < 0 ? text.length : end);
        if (isClassAttr(name)) out.push({ line: attrLine, component, attr: name, value });
        pos = end < 0 ? text.length : end + 1;
      } else if (q === "{") {
        const end = matchClose(text, pos);
        const expression = text.slice(pos + 1, end);
        if (name === "ui") {
          for (const value of stringValues(expression, "ui"))
            out.push({ line: attrLine, component, attr: "ui", value });
        } else if (name.startsWith("class:")) {
          out.push({ line: attrLine, component, attr: "class:", value: name.slice(6) });
        } else if (isClassAttr(name)) {
          for (const value of stringValues(expression))
            out.push({ line: attrLine, component, attr: name, value });
        }
        pos = end + 1;
      } else {
        break;
      }
    }
  }
  return out;
}

// ---------- CLI ----------

function formatCounts(counts: Record<Status, number>): string {
  return COUNTED.map((s) => `${s} ${counts[s]}`).join("  ");
}

function runThemes(): number {
  const spec = loadSpec();
  const summaries = lintThemes(spec);
  const total = emptyCounts();
  let tokens = 0;
  for (const summary of summaries) {
    for (const s of COUNTED) total[s] += summary.counts[s];
    const count = COUNTED.reduce((n, s) => n + summary.counts[s], 0);
    tokens += count;
    console.log(`${summary.component}  tokens ${count}  ${formatCounts(summary.counts)}`);
    for (const f of summary.findings) {
      console.log(`  ${f.status.padEnd(13)} ${f.token}  @ ${f.location}  (${f.reason})`);
    }
  }
  console.log(`\nTOTAL components ${summaries.length}  tokens ${tokens}`);
  console.log(`  ${formatCounts(total)}`);
  const failing = total.unresolved + total["arbitrary-bad"];
  console.log(
    failing > 0
      ? `FAIL: ${total.unresolved} unresolved, ${total["arbitrary-bad"]} arbitrary-bad`
      : "OK",
  );
  return failing > 0 ? 1 : 0;
}

function runSource(patterns: string[]): number {
  const spec = loadSpec();
  const files = new Set<string>();
  for (const pattern of patterns) {
    for (const file of globSync(pattern, { exclude: (p: string) => p.includes("node_modules") })) {
      if (/\.(tsx?|jsx?)$/.test(file)) files.add(path.resolve(file));
    }
  }
  if (files.size === 0) {
    console.error(`no TS/TSX files match: ${patterns.join(" ")}`);
    return 2;
  }
  const total = emptyCounts();
  let strings = 0;
  for (const file of [...files].sort()) {
    const rel = path.relative(process.cwd(), file).split(path.sep).join("/");
    for (const hit of extractClassStrings(readFileSync(file, "utf8"))) {
      strings += 1;
      for (const result of classify(hit.value, spec)) {
        total[result.status] += 1;
        if (result.status === "shared" || result.status === "arbitrary-ok") continue;
        const attr = hit.attr === "class:" ? `class:${result.token}` : hit.attr;
        console.log(
          `${rel}:${hit.line}  ${hit.component} ${attr}  ${result.status.padEnd(13)} ${result.token}  (${result.reason})`,
        );
      }
    }
  }
  console.log(`\nscanned ${files.size} files, ${strings} class strings`);
  console.log(`  ${formatCounts(total)}`);
  const failing = total.unresolved + total["web-only"] + total["arbitrary-bad"];
  console.log(failing > 0 ? "FAIL" : "OK");
  return failing > 0 ? 1 : 0;
}

const isMain =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "themes") process.exitCode = runThemes();
  else if (mode === "source" && rest.length > 0) process.exitCode = runSource(rest);
  else {
    console.error("usage: node scripts/lint-utilities.ts themes | source <glob...>");
    process.exitCode = 2;
  }
}
