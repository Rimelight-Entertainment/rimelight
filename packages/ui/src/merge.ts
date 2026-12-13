import {
  UTILITY_ARBITRARY,
  UTILITY_COLOUR_NAMES,
  UTILITY_GROUP_OVERRIDES,
  UTILITY_PATTERNS,
  UTILITY_SCALE_KEYS,
  type UtilityPattern,
} from "./utilities.generated";

// The web merge rule of spec/utilities.json (README 4.3). Two utilities conflict when their conflict key matches: the
// modifier chain, then `!` when important. Within a key, a later utility removes an earlier one of the same group, or of
// a group the later one lists in `overrides` (`p` removes `px`, `rounded` removes `rounded-t`). Unknown utilities pass
// through unchanged. Only the tables in utilities.generated.ts are read, so the browser bundle stays small.

const isArbitrary = (s: string): boolean => s.startsWith("[") && s.endsWith("]") && s.length > 2;

const COLOUR_NAMES = new Set(UTILITY_COLOUR_NAMES);
const SHADE = /-(50|100|200|300|400|500|600|700|800|900|950)$/;

// Exact names first, then regular expressions, then prefixes (longest first, so `border-x` wins over `border`).
const EXACT = new Map<string, UtilityPattern>();
const MATCHERS: Array<{ re: RegExp; pattern: UtilityPattern }> = [];
const PREFIXED: UtilityPattern[] = [];
for (const pattern of UTILITY_PATTERNS) {
  const exact = pattern.keyword ?? pattern.utility;
  if (exact !== undefined) {
    if (!EXACT.has(exact)) EXACT.set(exact, pattern);
  } else if (pattern.match !== undefined) {
    MATCHERS.push({ re: new RegExp(pattern.match), pattern });
  } else if (pattern.prefix !== undefined) {
    PREFIXED.push(pattern);
  }
}
PREFIXED.sort((a, b) => b.prefix!.length - a.prefix!.length);

// What an arbitrary value holds: a colour (`#hex`, `rgb(`, `oklch(`, `hsl(`, `var(`), a length, or a number.
function arbitraryKind(inner: string): "colour" | "length" | "number" | undefined {
  if (/^(#|rgb|hsl|oklch|var\()/.test(inner)) return "colour";
  if (/^-?\d*\.?\d+(px|%|rem|em|vh|vw)$/.test(inner) || inner.startsWith("calc(")) return "length";
  if (/^-?\d*\.?\d+$/.test(inner)) return "number";
  return undefined;
}

// Does the rest of a prefixed utility name a value this pattern accepts?
function accepts(pattern: UtilityPattern, rest: string): boolean {
  if (isArbitrary(rest)) {
    const kind = arbitraryKind(rest.slice(1, -1));
    if (!kind) return false;
    if (pattern.kind === "colour") return kind === "colour";
    return pattern.values !== undefined && UTILITY_ARBITRARY[pattern.values] === kind;
  }
  if (pattern.values !== undefined)
    return UTILITY_SCALE_KEYS[pattern.values]?.includes(rest) ?? false;
  if (pattern.kind === "colour") {
    const name = rest.replace(/\/\d+$/, "");
    return COLOUR_NAMES.has(name) || COLOUR_NAMES.has(name.replace(SHADE, ""));
  }
  return false;
}

/** The merge group of one utility (no modifiers, no `!`), or `undefined` when the table does not know it. */
export function utilityGroup(base: string): string | undefined {
  const group = lookupGroup(base);
  // An opacity suffix (`bg-tone/10`, `ring-tone/50`) does not change the group of a named utility.
  return group ?? (/\/\d+$/.test(base) ? lookupGroup(base.replace(/\/\d+$/, "")) : undefined);
}

function lookupGroup(base: string): string | undefined {
  const exact = EXACT.get(base);
  if (exact) return exact.group;
  for (const { re, pattern } of MATCHERS) if (re.test(base)) return pattern.group;
  for (const pattern of PREFIXED) {
    const prefix = pattern.prefix!;
    if (!base.startsWith(`${prefix}-`)) continue;
    const rest = base.slice(prefix.length + 1);
    if (accepts(pattern, rest)) return pattern.group;
  }
  return undefined;
}

// Splits on `:` outside brackets and parentheses, so `[&:not(:first-child)]:p-2` has one modifier.
function splitModifiers(cls: string): { modifiers: string[]; utility: string } {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < cls.length; i++) {
    const c = cls[i];
    if (c === "[" || c === "(") depth++;
    else if (c === "]" || c === ")") depth = Math.max(0, depth - 1);
    else if (c === ":" && depth === 0) {
      parts.push(cls.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(cls.slice(start));
  return { modifiers: parts.slice(0, -1), utility: parts[parts.length - 1]! };
}

interface Parsed {
  /** Conflict key: the modifier chain plus `!` when important. */
  key: string;
  /** Merge group, or `undefined` for an unknown utility. */
  group: string | undefined;
}

function parse(cls: string): Parsed {
  let { modifiers, utility } = splitModifiers(cls);
  const important = utility.endsWith("!");
  if (important) utility = utility.slice(0, -1);
  // Negative utilities (`-mt-px`) are looked up without the sign.
  const base = utility.startsWith("-") ? utility.slice(1) : utility;
  const key = `${modifiers.join(":")}${important ? "!" : ""}`;
  return { key, group: utilityGroup(base) };
}

/** Merges a class string: later utilities win per conflict key, and `!` keeps its own key. */
export function mergeClasses(input: string): string {
  let kept: Array<{ cls: string; key: string; group: string | undefined }> = [];
  for (const cls of input.split(/\s+/)) {
    if (!cls) continue;
    const { key, group } = parse(cls);
    if (group !== undefined) {
      const removes = UTILITY_GROUP_OVERRIDES[group] ?? [];
      kept = kept.filter(
        (e) =>
          e.group === undefined ||
          e.key !== key ||
          (e.group !== group && !removes.includes(e.group)),
      );
    }
    kept.push({ cls, key, group });
  }
  return kept.map((e) => e.cls).join(" ");
}
