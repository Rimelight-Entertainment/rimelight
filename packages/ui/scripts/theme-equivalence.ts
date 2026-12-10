// Theme equivalence checker (README 4.2 / phase 2). For every theme, every slot and every variant
// combination (base, each single option, each compound variant), it:
//   1. resolves the class string with the real resolver (defineTheme output from src/resolver.ts),
//   2. generates the CSS for those classes with UnoCSS and the project preset (src/preset.ts),
//   3. normalises the CSS (layers unwrapped, rules minified, deduplicated and sorted).
//
// Usage (from packages/ui):
//   node scripts/theme-equivalence.ts snapshot <out.json> [--rename map.json]
//   node scripts/theme-equivalence.ts compare <a.json> <b.json> [--rename map.json] [--details out.json]
//   node scripts/theme-equivalence.ts compare <a.json> <b.json> --effective [--rename map.json] [--details out.json]
//                 --effective compares the cascade winner per (context, property) of each class string instead of the
//                 raw CSS rules, so a dropped class that loses the cascade anyway is not a difference.
//
// Configs come from the spec theme blocks (packages/design/spec/components); resolvers from src/themes.generated.ts.
// --rename map.json: `{ "old-class": "new-class" }`. On snapshot it rewrites class tokens before generation. On
//                 compare it rewrites the first file's class strings and regenerates its CSS, so a pure rename is
//                 not reported as a change.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGenerator } from "unocss";
import { createServer, type ViteDevServer } from "vite-plus";
import solid from "@solidjs/vite-plugin";

const uiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const specDir = path.resolve(uiRoot, "..", "design", "spec", "components");
const generatedModule = path.join(uiRoot, "src", "themes.generated.ts");

type Props = Record<string, unknown>;
type Config = {
  slots: string[];
  base: Record<string, unknown>;
  variants: Record<string, Record<string, Record<string, unknown>>>;
  compoundVariants: Array<Record<string, unknown>>;
  defaultVariants: Record<string, unknown>;
};
type Resolver = ((props?: Props) => Record<string, string>) & { setup?: unknown };
type Preset = (options?: object) => unknown;

interface Snapshot {
  format: 1;
  configs: "spec";
  generator: string;
  rules: string[];
  themes: Record<string, Record<string, Record<string, number[]>>>;
  classes: Record<string, Record<string, Record<string, string>>>;
  unmatched: Record<string, string[]>;
}

// One Vite SSR server loads every src module. The sources use extensionless imports, which plain Node cannot resolve.
let serverPromise: Promise<ViteDevServer> | undefined;
function getServer(): Promise<ViteDevServer> {
  serverPromise ??= createServer({
    root: uiRoot,
    configFile: false,
    logLevel: "silent",
    appType: "custom",
    plugins: [
      solid({ ssr: true }) as any,
      {
        // runtime.ts imports the config from the package plugin's virtual module; the checker uses an empty config.
        name: "rimelight-checker-virtual",
        resolveId: (id: string) =>
          id === "virtual:rimelight-ui" ? "\0virtual:rimelight-ui" : null,
        load: (id: string) =>
          id === "\0virtual:rimelight-ui" ? "export const config = {};" : null,
      },
    ],
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  return serverPromise;
}

async function loadPreset(): Promise<Preset> {
  const server = await getServer();
  const mod = (await server.ssrLoadModule(path.join(uiRoot, "src", "preset.ts"))) as {
    rimelightUiPreset: Preset;
  };
  return mod.rimelightUiPreset;
}

async function loadPalettes(): Promise<string[]> {
  const server = await getServer();
  const mod = (await server.ssrLoadModule(
    path.join(uiRoot, "src", "constants", "palettes.ts"),
  )) as {
    PALETTES: Record<string, unknown>;
  };
  return Object.keys(mod.PALETTES);
}

// ---------- CSS normalisation ----------

// Splits minified CSS into top-level blocks (a block keeps any nested @media), unwrapping @layer.
function topLevelBlocks(css: string): string[] {
  const blocks: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === "{") {
      depth++;
    } else if (c === "}") {
      depth--;
      if (depth === 0) {
        const block = css.slice(start, i + 1).trim();
        if (block) blocks.push(block);
        start = i + 1;
      }
    }
  }
  const flat: string[] = [];
  for (const block of blocks) {
    if (block.startsWith("@layer")) {
      const open = block.indexOf("{");
      flat.push(...topLevelBlocks(block.slice(open + 1, -1)));
    } else {
      flat.push(block);
    }
  }
  return flat;
}

// ---------- configs and resolvers ----------

const componentNameFromExport = (exportName: string): string =>
  exportName.replace(/^RL/, "").replace(/Theme$/, "");

// Config from each spec file's theme block (packages/design/spec/components/<Name>.json).
async function loadConfigs(names: string[]): Promise<Record<string, Config | null>> {
  const out: Record<string, Config | null> = {};
  for (const n of names) {
    const file = path.join(specDir, `${n}.json`);
    const spec = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
    out[n] = spec?.theme ?? null;
  }
  return out;
}

// Resolvers from the generated module (src/themes.generated.ts), keyed by component name.
async function loadResolvers(): Promise<Record<string, Resolver>> {
  const server = await getServer();
  const resolvers: Record<string, Resolver> = {};
  const mod = (await server.ssrLoadModule(generatedModule)) as Record<string, unknown>;
  for (const [exportName, value] of Object.entries(mod)) {
    if (typeof value === "function" && "setup" in value && exportName.endsWith("Theme")) {
      resolvers[componentNameFromExport(exportName)] = value as Resolver;
    }
  }
  return resolvers;
}

// ---------- combinations ----------

const keyOf = (props: Props, keys: string[]): string =>
  keys.map((k) => `${k}=${String(props[k])}`).join(",") || "base";

// True when a variant option has at least one slot key. A slot key with an empty string is still an option: it is how a
// dead option (one whose classes lose the cascade) keeps its combination. `{}` has no slot and is not a combination.
function hasStyles(option: unknown): boolean {
  if (!option || typeof option !== "object") return false;
  return Object.keys(option).length > 0;
}

function combinations(config: Config, palettes: string[], autoColor: boolean) {
  const defaults: Props = { ...config.defaultVariants };
  const seen = new Map<string, Props>();
  const add = (props: Props, touched: string[]) => {
    const key = touched.length ? keyOf(props, touched) : "base";
    if (!seen.has(key)) seen.set(key, props);
  };
  add({ ...defaults }, []);
  for (const variant of Object.keys(config.variants)) {
    // `color: "auto"` is a string, not an option group: it is handled below.
    const group = config.variants[variant];
    if (!group || typeof group !== "object") continue;
    for (const option of Object.keys(group)) {
      // An option with no styles (`{}`) renders the same as the base, so it is not a combination.
      if (!hasStyles(group[option])) continue;
      add({ ...defaults, [variant]: option }, [variant]);
    }
  }
  // `color: "auto"` is not an object variant; the colour prop picks the palette.
  if (autoColor) for (const palette of palettes) add({ ...defaults, color: palette }, ["color"]);
  for (const cv of config.compoundVariants) {
    const matchers = Object.entries(cv).filter(([k]) => k !== "class");
    let combos: Props[] = [{ ...defaults }];
    for (const [k, v] of matchers) {
      const values = Array.isArray(v) ? v : [v];
      combos = combos.flatMap((base) => values.map((value) => ({ ...base, [k]: value })));
    }
    for (const props of combos)
      add(
        props,
        matchers.map(([k]) => k),
      );
  }
  return [...seen.entries()].map(([key, props]) => ({ key, props }));
}

// ---------- snapshot ----------

async function snapshot(outFile: string, rename?: Record<string, string>) {
  const rimelightUiPreset = await loadPreset();
  const palettes = await loadPalettes();
  const resolvers = await loadResolvers();
  const names = Object.keys(resolvers).sort();
  const configs = await loadConfigs(names);

  const generator = await createGenerator({ presets: [rimelightUiPreset()] as any });
  const ruleIndex = new Map<string, number>();
  const rules: string[] = [];
  const tokenCache = new Map<string, number[]>();
  const unmatched: Record<string, string[]> = {};
  const themes: Snapshot["themes"] = {};
  const classes: Snapshot["classes"] = {};

  const rulesFor = async (token: string): Promise<number[]> => {
    const cached = tokenCache.get(token);
    if (cached) return cached;
    const { css } = await generator.generate(token, { preflights: false, minify: true });
    const ids: number[] = [];
    for (const block of topLevelBlocks(css)) {
      let idx = ruleIndex.get(block);
      if (idx === undefined) {
        idx = rules.length;
        rules.push(block);
        ruleIndex.set(block, idx);
      }
      ids.push(idx);
    }
    const unique = [...new Set(ids)].sort((a, b) => a - b);
    tokenCache.set(token, unique);
    return unique;
  };

  for (const name of names) {
    const config = configs[name];
    const resolver = resolvers[name]!;
    themes[name] = {};
    classes[name] = {};
    if (!config) {
      unmatched[`theme:${name}`] = ["no config found"];
      continue;
    }
    // A palette variable on the root means the resolver is in colour-auto mode.
    const autoColor = Object.values(resolver({ ...config.defaultVariants, color: "primary" })).some(
      (c) => String(c).includes("rl-color-primary"),
    );
    for (const { key, props } of combinations(config, palettes, autoColor)) {
      const slots = resolver(props);
      themes[name]![key] = {};
      classes[name]![key] = {};
      for (const slot of Object.keys(slots).sort()) {
        const classString = String(slots[slot] ?? "")
          .split(/\s+/)
          .filter(Boolean)
          .map((t) => rename?.[t] ?? t)
          .join(" ");
        classes[name]![key]![slot] = classString;
        const ids: number[] = [];
        for (const token of classString.split(" ").filter(Boolean)) {
          const tokenIds = await rulesFor(token);
          if (!tokenIds.length) (unmatched[token] ??= []).push(`${name}/${key}/${slot}`);
          ids.push(...tokenIds);
        }
        themes[name]![key]![slot] = [...new Set(ids)].sort((a, b) => a - b);
      }
    }
  }

  const snap: Snapshot = {
    format: 1,
    configs: "spec",
    generator: "unocss 66.13.0 + rimelightUiPreset()",
    rules,
    themes,
    classes,
    unmatched,
  };
  writeFileSync(outFile, JSON.stringify(snap));
  let combos = 0;
  for (const t of Object.values(themes)) combos += Object.keys(t).length;
  console.log(
    `snapshot ${outFile}: ${names.length} themes, ${combos} combinations, ${rules.length} distinct rules, ` +
      `${Object.keys(unmatched).length} unmatched tokens`,
  );
}

// ---------- compare ----------

const load = (file: string): Snapshot => JSON.parse(readFileSync(file, "utf8")) as Snapshot;

interface SlotDiff {
  theme: string;
  slot?: string;
  combo?: string;
  issue?: string;
  combinations?: number;
  onlyInA?: string[];
  onlyInB?: string[];
}

type RuleSets = Record<string, Record<string, Record<string, Set<string>>>>;

// Rule sets per theme/combination/slot. With a rename map, the class strings are rewritten and regenerated.
async function ruleSets(
  snap: Snapshot,
  rename: Record<string, string> | undefined,
  rimelightUiPreset: Preset,
): Promise<RuleSets> {
  const out: RuleSets = {};
  if (!rename) {
    for (const [theme, combos] of Object.entries(snap.themes)) {
      out[theme] = {};
      for (const [combo, slots] of Object.entries(combos)) {
        out[theme]![combo] = {};
        for (const [slot, ids] of Object.entries(slots)) {
          out[theme]![combo]![slot] = new Set(ids.map((i) => snap.rules[i]!));
        }
      }
    }
    return out;
  }
  const generator = await createGenerator({ presets: [rimelightUiPreset()] as any });
  const cache = new Map<string, Set<string>>();
  const tokenRules = async (token: string): Promise<Set<string>> => {
    let set = cache.get(token);
    if (!set) {
      const { css } = await generator.generate(token, { preflights: false, minify: true });
      set = new Set(topLevelBlocks(css));
      cache.set(token, set);
    }
    return set;
  };
  for (const [theme, combos] of Object.entries(snap.classes)) {
    out[theme] = {};
    for (const [combo, slots] of Object.entries(combos)) {
      out[theme]![combo] = {};
      for (const [slot, classString] of Object.entries(slots)) {
        const set = new Set<string>();
        for (const raw of classString.split(" ").filter(Boolean)) {
          for (const r of await tokenRules(rename[raw] ?? raw)) set.add(r);
        }
        out[theme]![combo]![slot] = set;
      }
    }
  }
  return out;
}

async function compare(aFile: string, bFile: string, renameFile?: string, detailsFile?: string) {
  const rimelightUiPreset = await loadPreset();
  const a = load(aFile);
  const b = load(bFile);
  const rename = renameFile
    ? (JSON.parse(readFileSync(renameFile, "utf8")) as Record<string, string>)
    : undefined;
  const sa = await ruleSets(a, rename, rimelightUiPreset);
  const sb = await ruleSets(b, undefined, rimelightUiPreset);

  const slotDiffs: SlotDiff[] = [];
  const classDiffs: Array<Record<string, unknown>> = [];
  let differingCombos = 0;
  let totalCombos = 0;
  const themesWithDiffs = new Set<string>();
  const themeNames = [...new Set([...Object.keys(sa), ...Object.keys(sb)])].sort();
  for (const theme of themeNames) {
    if (!sa[theme] || !sb[theme]) {
      slotDiffs.push({ theme, issue: sa[theme] ? "theme missing in B" : "theme missing in A" });
      themesWithDiffs.add(theme);
      continue;
    }
    const ca = sa[theme]!;
    const cb = sb[theme]!;
    const perSlot = new Map<
      string,
      { combos: Set<string>; onlyA: Set<string>; onlyB: Set<string> }
    >();
    for (const combo of new Set([...Object.keys(ca), ...Object.keys(cb)])) {
      totalCombos++;
      const sla = ca[combo];
      const slb = cb[combo];
      if (!sla || !slb) {
        slotDiffs.push({
          theme,
          combo,
          issue: sla ? "combination missing in B" : "combination missing in A",
        });
        differingCombos++;
        themesWithDiffs.add(theme);
        continue;
      }
      let differs = false;
      for (const slot of new Set([...Object.keys(sla), ...Object.keys(slb)])) {
        const x = sla[slot] ?? new Set<string>();
        const y = slb[slot] ?? new Set<string>();
        const onlyA = [...x].filter((r) => !y.has(r));
        const onlyB = [...y].filter((r) => !x.has(r));
        if (!onlyA.length && !onlyB.length) continue;
        differs = true;
        const entry = perSlot.get(slot) ?? {
          combos: new Set(),
          onlyA: new Set(),
          onlyB: new Set(),
        };
        entry.combos.add(combo);
        onlyA.forEach((r) => entry.onlyA.add(r));
        onlyB.forEach((r) => entry.onlyB.add(r));
        perSlot.set(slot, entry);
      }
      if (differs) {
        differingCombos++;
        themesWithDiffs.add(theme);
      }
      const ka = a.classes[theme]?.[combo] ?? {};
      const kb = b.classes[theme]?.[combo] ?? {};
      for (const slot of new Set([...Object.keys(ka), ...Object.keys(kb)])) {
        const ta = new Set((ka[slot] ?? "").split(" ").filter(Boolean));
        const tb = new Set((kb[slot] ?? "").split(" ").filter(Boolean));
        const removed = [...ta].filter((t) => !tb.has(t));
        const added = [...tb].filter((t) => !ta.has(t));
        if (removed.length || added.length) classDiffs.push({ theme, combo, slot, removed, added });
      }
    }
    for (const [slot, e] of [...perSlot.entries()].sort(([x], [y]) => x.localeCompare(y))) {
      slotDiffs.push({
        theme,
        slot,
        combinations: e.combos.size,
        onlyInA: [...e.onlyA].sort(),
        onlyInB: [...e.onlyB].sort(),
      });
    }
  }

  console.log(`compare ${aFile} vs ${bFile}`);
  console.log(`  combinations: ${totalCombos}, with CSS differences: ${differingCombos}`);
  console.log(`  themes with CSS differences: ${themesWithDiffs.size} of ${themeNames.length}`);
  for (const theme of [...themesWithDiffs].sort()) {
    const slots = slotDiffs.filter((d) => d.theme === theme && d.slot);
    const issues = slotDiffs.filter((d) => d.theme === theme && d.issue);
    const detail = slots.map((d) => `${d.slot}(${d.combinations})`).join(" ");
    console.log(
      `    ${theme}: ${detail}${issues.length ? ` [${issues.map((i) => i.issue).join("; ")}]` : ""}`,
    );
  }
  console.log(`  class strings changed: ${classDiffs.length} combination/slot entries`);
  if (detailsFile) {
    writeFileSync(detailsFile, JSON.stringify({ slotDiffs, classDiffs }, null, 2));
    console.log(`  details written to ${detailsFile}`);
  }
}

// ---------- effective compare ----------
// The raw compare above asks whether a rule is present on each side. The effective compare asks whether the CSS a
// class list produces wins the same way: for each (context, property) it keeps the cascade winner. A context is the
// media query plus the selector state (the selector with its base class removed, so `:hover`, `:focus-visible`,
// `:where(.group):hover ...` are separate contexts). Within a context the winner is the !important declaration, then
// the higher specificity, then the later rule in UnoCSS output order. A dropped class that loses the cascade anyway
// therefore produces no difference.

interface CssDecl {
  prop: string;
  value: string;
  important: boolean;
}
interface CssRule {
  ctx: string;
  spec: number[];
  order: number;
  decls: CssDecl[];
}

// Top-level `;` split that ignores parentheses and quotes (values such as `var(--a,)` or url("a;b") stay whole).
function splitDecls(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === ";" && depth === 0) {
      out.push(body.slice(start, i));
      start = i + 1;
    }
  }
  out.push(body.slice(start));
  return out.map((d) => d.trim()).filter(Boolean);
}

// Shorthands with one value expand to their longhands, so a longhand rule later in the cascade beats the shorthand for
// that longhand only (`gap-0` then `gap-x-2`: column-gap is 2, row-gap is 0).
const LONGHANDS: Record<string, string[]> = {
  gap: ["row-gap", "column-gap"],
  padding: ["padding-top", "padding-right", "padding-bottom", "padding-left"],
  "padding-block": ["padding-top", "padding-bottom"],
  "padding-inline": ["padding-left", "padding-right"],
  margin: ["margin-top", "margin-right", "margin-bottom", "margin-left"],
  "margin-block": ["margin-top", "margin-bottom"],
  "margin-inline": ["margin-left", "margin-right"],
  inset: ["top", "right", "bottom", "left"],
  "inset-block": ["top", "bottom"],
  "inset-inline": ["left", "right"],
};

// The value with every function call collapsed, innermost first, so `calc(var(--a) * 2)` reads as one token.
function withoutFunctions(value: string): string {
  let out = value;
  while (/\([^()]*\)/.test(out)) out = out.replace(/\([^()]*\)/g, "x");
  return out;
}

function parseDecls(body: string): CssDecl[] {
  const decls: CssDecl[] = [];
  for (const raw of splitDecls(body)) {
    const colon = raw.indexOf(":");
    if (colon === -1) continue;
    const prop = raw.slice(0, colon).trim();
    let value = raw.slice(colon + 1).trim();
    let important = false;
    const bang = value.match(/\s*!\s*important$/i);
    if (bang) {
      important = true;
      value = value.slice(0, bang.index).trim();
    }
    const longhands = LONGHANDS[prop];
    // a single value (calc() and var() count as one) expands; a multi-value shorthand stays as written
    if (longhands && !/\s/.test(withoutFunctions(value))) {
      for (const l of longhands) decls.push({ prop: l, value, important });
      continue;
    }
    decls.push({ prop, value, important });
  }
  return decls;
}

// Selector specificity [ids, classes/attributes/pseudo-classes, elements]. `:where()` counts nothing; the other
// functional pseudo-classes are counted by their own text, which is close enough for the generated utilities.
function specificityOf(selector: string): number[] {
  let s = selector.replace(/\\./g, "x").replace(/"[^"]*"|'[^']*'/g, "");
  while (/:where\([^()]*\)/.test(s)) s = s.replace(/:where\([^()]*\)/, "");
  const ids = (s.match(/#/g) ?? []).length;
  const pseudoElements = (s.match(/::/g) ?? []).length;
  const withoutElements = s.replace(/::/g, "");
  const classes =
    (withoutElements.match(/\./g) ?? []).length +
    (withoutElements.match(/\[/g) ?? []).length +
    (withoutElements.match(/:/g) ?? []).length;
  const elements = pseudoElements + (s.match(/(^|[\s>+~,(])[a-zA-Z][\w-]*/g) ?? []).length;
  return [ids, classes, elements];
}

// Splits a selector list on its top-level commas (commas inside [], () or quotes stay).
function splitSelectorList(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const c = list[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "\\") i++;
    else if (c === '"' || c === "'") quote = c;
    else if (c === "[" || c === "(") depth++;
    else if (c === "]" || c === ")") depth--;
    else if (c === "," && depth === 0) {
      out.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(list.slice(start).trim());
  return out.filter(Boolean);
}

// Splits a selector into its base class (the escaped class token that starts it) and the state that follows.
function splitSelector(selector: string): { base: string; state: string } {
  if (!selector.startsWith(".")) return { base: "", state: selector };
  let i = 1;
  while (i < selector.length) {
    const c = selector[i]!;
    if (c === "\\") i += 2;
    else if (":[ >+~,".includes(c)) break;
    else i++;
  }
  return { base: selector.slice(0, i), state: selector.slice(i) };
}

// Flattens generated CSS into rules in output order. Each rule keeps its wrapping at-rules as its context.
// `@property` registrations are not element declarations: they go to `registrations` (name -> body).
function parseCssRules(css: string): { rules: CssRule[]; registrations: Map<string, string> } {
  const rules: CssRule[] = [];
  const registrations = new Map<string, string>();
  const walk = (block: string, wrap: string) => {
    const open = block.indexOf("{");
    const header = block.slice(0, open).trim();
    const body = block.slice(open + 1, block.lastIndexOf("}"));
    if (header.startsWith("@property ")) {
      registrations.set(header.slice("@property ".length).trim(), body);
      return;
    }
    if (header.startsWith("@")) {
      const inner = topLevelBlocks(body);
      const nested = wrap + header + "|";
      if (inner.length === 0) {
        rules.push({ ctx: nested, spec: [0, 0, 0], order: rules.length, decls: parseDecls(body) });
      }
      for (const b of inner) walk(b, nested);
      return;
    }
    // UnoCSS groups rules that share declarations (`.a:hover, .b {…}`): each selector is its own context.
    for (const selector of splitSelectorList(header)) {
      const { state } = splitSelector(selector);
      rules.push({
        ctx: `${wrap}${state}`,
        spec: specificityOf(selector),
        order: rules.length,
        decls: parseDecls(body),
      });
    }
  };
  for (const block of topLevelBlocks(css)) walk(block, "");
  return { rules, registrations };
}

// Winner per (context, property) for one class string, generated as a single stylesheet so UnoCSS orders the rules.
async function effectiveWinners(
  generator: Awaited<ReturnType<typeof createGenerator>>,
  classString: string,
): Promise<{ winners: Map<string, string>; registrations: Map<string, string> }> {
  const winners = new Map<string, { value: string; rank: number[] }>();
  if (!classString.trim()) return { winners: new Map(), registrations: new Map() };
  const { css } = await generator.generate(classString, { preflights: false, minify: true });
  const parsed = parseCssRules(css);
  for (const rule of parsed.rules) {
    rule.decls.forEach((d, i) => {
      const key = `${rule.ctx}\u0001${d.prop}`;
      const rank = [d.important ? 1 : 0, ...rule.spec, rule.order, i];
      const cur = winners.get(key);
      if (!cur || compareRanks(rank, cur.rank) > 0) {
        winners.set(key, {
          value: d.value + (d.important ? " !important" : ""),
          rank,
        });
      }
    });
  }
  return {
    winners: new Map([...winners].map(([k, v]) => [k, v.value])),
    registrations: parsed.registrations,
  };
}

function compareRanks(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

export interface EffectiveDiff {
  theme: string;
  combo: string;
  slot: string;
  context: string;
  property: string;
  a: string | null;
  b: string | null;
}

async function effectiveCompare(
  aFile: string,
  bFile: string,
  renameFile: string | undefined,
  detailsFile: string | undefined,
) {
  const rimelightUiPreset = await loadPreset();
  const a = load(aFile);
  const b = load(bFile);
  const rename = renameFile
    ? (JSON.parse(readFileSync(renameFile, "utf8")) as Record<string, string>)
    : {};
  const generator = await createGenerator({ presets: [rimelightUiPreset()] as any });
  const cache = new Map<string, ReturnType<typeof effectiveWinners>>();
  const winnersOf = (classString: string) => {
    let p = cache.get(classString);
    if (!p) {
      p = effectiveWinners(generator, classString);
      cache.set(classString, p);
    }
    return p;
  };
  const renamed = (classString: string) =>
    classString
      .split(" ")
      .filter(Boolean)
      .map((t) => rename[t] ?? t)
      .join(" ");

  const diffs: EffectiveDiff[] = [];
  // Registration-only differences (an @property the other side does not register): reported, not counted as winners.
  const registrationDiffs: Array<{
    theme: string;
    combo: string;
    slot: string;
    name: string;
    a: string | null;
    b: string | null;
  }> = [];
  const themeNames = [...new Set([...Object.keys(a.classes), ...Object.keys(b.classes)])].sort();
  let combos = 0;
  let combosWithDiffs = 0;
  let combosOnlyOneSide = 0;
  let combosOnlyOneSideWithDiffs = 0;
  const themesWithDiffs = new Set<string>();
  const notCompared: string[] = [];

  for (const theme of themeNames) {
    const ca = a.classes[theme] ?? {};
    const cb = b.classes[theme] ?? {};
    // A theme with no combinations on one side has no spec theme there (its *.theme.ts is still the source).
    if (!Object.keys(ca).length || !Object.keys(cb).length) {
      notCompared.push(theme);
      continue;
    }
    for (const combo of new Set([...Object.keys(ca), ...Object.keys(cb)])) {
      combos++;
      const onlyOneSide = !(combo in ca) || !(combo in cb);
      if (onlyOneSide) combosOnlyOneSide++;
      let differs = false;
      if (onlyOneSide) {
        diffs.push({
          theme,
          combo,
          slot: "*",
          context: "<combination>",
          property: "*",
          a: combo in ca ? "present" : null,
          b: combo in cb ? "present" : null,
        });
        differs = true;
      }
      const sa = ca[combo] ?? {};
      const sb = cb[combo] ?? {};
      for (const slot of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
        const ra = await winnersOf(renamed(sa[slot] ?? ""));
        const rb = await winnersOf(sb[slot] ?? "");
        for (const key of new Set([...ra.winners.keys(), ...rb.winners.keys()])) {
          const va = ra.winners.get(key) ?? null;
          const vb = rb.winners.get(key) ?? null;
          if (va === vb) continue;
          const [context, property] = key.split("\u0001") as [string, string];
          diffs.push({ theme, combo, slot, context, property, a: va, b: vb });
          differs = true;
        }
        for (const name of new Set([...ra.registrations.keys(), ...rb.registrations.keys()])) {
          const va = ra.registrations.get(name) ?? null;
          const vb = rb.registrations.get(name) ?? null;
          if (va === vb) continue;
          registrationDiffs.push({ theme, combo, slot, name, a: va, b: vb });
        }
      }
      if (differs) {
        combosWithDiffs++;
        themesWithDiffs.add(theme);
        if (onlyOneSide) combosOnlyOneSideWithDiffs++;
      }
    }
  }

  const byTheme = new Map<string, number>();
  for (const d of diffs) byTheme.set(d.theme, (byTheme.get(d.theme) ?? 0) + 1);
  console.log(`effective compare ${aFile} vs ${bFile}`);
  console.log(`  combinations: ${combos} (${combosOnlyOneSide} present on one side only)`);
  console.log(`  combinations with effective differences: ${combosWithDiffs}`);
  console.log(`  effective differences (theme/combo/slot/context/property): ${diffs.length}`);
  console.log(
    `  registration-only differences (@property, not winners): ${registrationDiffs.length}`,
  );
  console.log(`  themes with effective differences: ${themesWithDiffs.size}`);
  console.log(
    `  themes not compared (no spec theme on one side): ${notCompared.join(", ") || "none"}`,
  );
  for (const [theme, n] of [...byTheme.entries()].sort(([x], [y]) => x.localeCompare(y))) {
    console.log(`    ${theme}: ${n}`);
  }
  if (detailsFile) {
    writeFileSync(detailsFile, JSON.stringify({ diffs, registrationDiffs }, null, 2));
    console.log(`  details written to ${detailsFile}`);
  }
}

// ---------- CLI ----------

if (import.meta.main) {
  const args = process.argv.slice(2);
  const flag = (name: string): string | undefined => {
    const i = args.indexOf(name);
    return i === -1 ? undefined : args[i + 1];
  };
  const readRename = (file?: string) =>
    file ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, string>) : undefined;
  // Boolean flags take no value, so the positional after them is still a file.
  const BOOLEAN_FLAGS = new Set(["--effective"]);
  const values = args.filter(
    (a, i) =>
      !a.startsWith("--") && !(args[i - 1]?.startsWith("--") && !BOOLEAN_FLAGS.has(args[i - 1]!)),
  );
  const [cmd, first, second] = values;
  try {
    if (cmd === "snapshot" && first) {
      await snapshot(first, readRename(flag("--rename")));
    } else if (cmd === "compare" && first && second && args.includes("--effective")) {
      await effectiveCompare(first, second, flag("--rename"), flag("--details"));
    } else if (cmd === "compare" && first && second) {
      await compare(first, second, flag("--rename"), flag("--details"));
    } else {
      console.error(
        "usage: theme-equivalence.ts snapshot <out.json> [--rename map.json]\n" +
          "       theme-equivalence.ts compare <a.json> <b.json> [--effective] [--rename map.json] [--details out.json]",
      );
      process.exitCode = 2;
    }
  } finally {
    if (serverPromise) await (await serverPromise).close();
  }
}
