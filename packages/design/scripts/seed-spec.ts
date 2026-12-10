// Seeds one spec file per component into spec/components/<Name>.json (README 4.1 shape).
//
// Sources:
//   packages/ui/src/meta/generated.ts  web props, slots, emits and theme (meta extractor output)
//   components.yaml                    per-platform status, Slint props, notes, category, aliases
//
// Usage (from packages/design):  node scripts/seed-spec.ts
// Output is deterministic: fixed top-level key order, 2-space indent, trailing newline.

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { componentMeta } from "../../ui/src/meta/generated.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const DESIGN = join(HERE, "..");
const OUT = join(DESIGN, "spec", "components");
const YAML = join(DESIGN, "components.yaml");

// README section 7: yaml concept (Slint name) -> canonical name, which is also the file name.
const CANONICAL: Record<string, string> = {
  Dialog: "Modal",
  Divider: "Separator",
  Menu: "DropdownMenu",
  Combobox: "InputMenu",
  Multiselect: "InputMenu",
  Field: "FormField",
  EmptyState: "Empty",
  ErrorState: "Error",
  Breadcrumbs: "Breadcrumb",
  NumberInput: "InputNumber",
  SearchField: "Search",
  ScrollView: "ScrollArea",
  ResizablePanel: "Splitter",
  SplitPane: "Splitter",
  // Sheet is Slideover (edge panel) or Drawer (phone bottom sheet); section 7 names both.
  // It is recorded on Slideover only; the choice is per use and needs owner review.
  Sheet: "Slideover",
};

// ---------------------------------------------------------------------------
// Minimal parser for the flow-style values in components.yaml
// (`web: { status: done, props: [a, b] }`, `aliases: [x]`, `notes: "text"`).
// ---------------------------------------------------------------------------

type Flow = string | Flow[] | { [key: string]: Flow };

function parseFlow(src: string): Flow {
  let i = 0;
  const skip = (): void => {
    while (i < src.length && /\s/.test(src[i])) i++;
  };
  const plain = (stops: string): string => {
    const start = i;
    while (i < src.length && !stops.includes(src[i])) i++;
    return src.slice(start, i).trim();
  };
  const quoted = (): string => {
    const start = ++i;
    while (i < src.length && src[i] !== '"') i += src[i] === "\\" ? 2 : 1;
    const raw = src.slice(start, i);
    i++;
    return JSON.parse(`"${raw}"`) as string;
  };
  const value = (stops: string): Flow => {
    skip();
    if (src[i] === "{") return map();
    if (src[i] === "[") return seq();
    if (src[i] === '"') return quoted();
    return plain(stops);
  };
  const map = (): Record<string, Flow> => {
    const obj: Record<string, Flow> = {};
    i++;
    for (;;) {
      skip();
      if (i >= src.length) throw new Error(`unterminated flow map: ${src}`);
      if (src[i] === "}") {
        i++;
        break;
      }
      if (src[i] === ",") {
        i++;
        continue;
      }
      const key = plain(":");
      i++;
      obj[key] = value(",}");
    }
    return obj;
  };
  const seq = (): Flow[] => {
    const arr: Flow[] = [];
    i++;
    for (;;) {
      skip();
      if (i >= src.length) throw new Error(`unterminated flow sequence: ${src}`);
      if (src[i] === "]") {
        i++;
        break;
      }
      if (src[i] === ",") {
        i++;
        continue;
      }
      arr.push(value(",]"));
    }
    return arr;
  };
  return value("");
}

const asObj = (v: Flow | undefined): Record<string, Flow> =>
  v && typeof v === "object" && !Array.isArray(v) ? v : {};
const asStr = (v: Flow | undefined): string => (typeof v === "string" ? v : "");
const asList = (v: Flow | undefined): string[] => (Array.isArray(v) ? v.map((x) => String(x)) : []);

interface YamlPlatform {
  status: string;
  path: string;
  props: string[];
}

interface YamlRow {
  name: string;
  aliases: string[];
  category: string;
  web: YamlPlatform;
  slint: YamlPlatform;
  notes: string;
}

function toPlatform(v: Flow | undefined): YamlPlatform {
  const o = asObj(v);
  return { status: asStr(o.status), path: asStr(o.path), props: asList(o.props) };
}

function parseYaml(text: string): YamlRow[] {
  const blocks: { name: string; keys: Record<string, string> }[] = [];
  let current: { name: string; keys: Record<string, string> } | undefined;
  let key = "";
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("- name:")) {
      current = { name: line.slice("- name:".length).trim(), keys: {} };
      blocks.push(current);
      key = "";
      continue;
    }
    if (!current || line.startsWith("#") || line.trim() === "") continue;
    const m = /^  ([A-Za-z-]+):(.*)$/.exec(line);
    if (m) {
      key = m[1];
      current.keys[key] = m[2].trim();
    } else if (line.startsWith("    ") && key) {
      current.keys[key] += ` ${line.trim()}`;
    }
  }
  return blocks.map((b) => ({
    name: b.name,
    aliases: asList(parseFlow(b.keys.aliases ?? "")),
    category: asStr(parseFlow(b.keys.category ?? "")),
    web: toPlatform(parseFlow(b.keys.web ?? "")),
    slint: toPlatform(parseFlow(b.keys.slint ?? "")),
    notes: asStr(parseFlow(b.keys.notes ?? "")),
  }));
}

// ---------------------------------------------------------------------------
// Meta (web) side
// ---------------------------------------------------------------------------

interface MetaProp {
  name: string;
  type: string;
  default?: string;
  required: boolean;
  description: string;
}
interface MetaSlot {
  name: string;
  bindings: Record<string, string>;
  description: string;
}
interface MetaEmit {
  name: string;
  type: string;
  description: string;
}
interface MetaComponent {
  name: string;
  props: MetaProp[];
  slots: MetaSlot[];
  emits: MetaEmit[];
  theme: unknown;
}

// Spec type from a TypeScript type string. Only unambiguous cases are mapped; anything else is
// "string" (the raw TS type is kept in tsType so reviewers can reconcile).
function specType(ts: string): string | { enum: string[] } {
  const parts = ts
    .split("|")
    .map((p) => p.trim())
    .filter((p) => p !== "undefined");
  if (parts.length === 1 && parts[0] === "string") return "string";
  if (parts.length === 1 && parts[0] === "boolean") return "bool";
  if (parts.length > 0 && parts.every((p) => /^(["']).*\1$/.test(p))) {
    return { enum: parts.map((p) => p.slice(1, -1)) };
  }
  return "string";
}

// Meta default is the TS source text of the default value.
function parseDefault(raw: string | undefined): string | number | boolean | null {
  if (raw === undefined || raw === "undefined") return null;
  const quoted = /^(["'])(.*)\1$/.exec(raw);
  if (quoted) return quoted[2];
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return raw;
}

// Counts props whose TS type had no mapping and fell back to "string".
let fallbackTypes = 0;

function mapProp(p: MetaProp) {
  const type = specType(p.type);
  const exact = p.type.split("|").map((s) => s.trim()).filter((s) => s !== "undefined");
  if (type === "string" && !(exact.length === 1 && exact[0] === "string")) fallbackTypes++;
  return {
    name: p.name,
    type,
    default: parseDefault(p.default),
    description: p.description,
    tsType: p.type,
  };
}

function yamlStatus(s: string): "planned" | "done" {
  return s === "done" ? "done" : "planned";
}

function firstSentence(notes: string): string {
  const m = /^(.+?[.!?])(\s|$)/.exec(notes);
  return (m ? m[1] : notes).trim();
}

// ---------------------------------------------------------------------------
// Merge
// ---------------------------------------------------------------------------

interface Concept {
  name: string;
  rows: YamlRow[];
  aliases: Set<string>;
  meta: MetaComponent | undefined;
}

const rows = parseYaml(readFileSync(YAML, "utf8"));
const metaList = Object.values(componentMeta) as MetaComponent[];

const concepts = new Map<string, Concept>();
const concept = (name: string): Concept => {
  let c = concepts.get(name);
  if (!c) {
    c = { name, rows: [], aliases: new Set(), meta: undefined };
    concepts.set(name, c);
  }
  return c;
};

for (const m of metaList) concept(m.name).meta = m;
for (const r of rows) {
  const canon = CANONICAL[r.name] ?? r.name;
  const c = concept(canon);
  c.rows.push(r);
  if (canon !== r.name) c.aliases.add(r.name);
}

function buildSpec(c: Concept) {
  const platforms = {
    web: c.meta ? "done" : c.rows.some((r) => yamlStatus(r.web.status) === "done") ? "done" : "planned",
    slint: c.rows.some((r) => yamlStatus(r.slint.status) === "done") ? "done" : "planned",
  };
  const notes = c.rows.map((r) => r.notes).filter((n) => n !== "");
  const slintProps = [...new Set(c.rows.flatMap((r) => r.slint.props))];
  return {
    name: c.name,
    category: c.rows[0]?.category || null,
    platforms,
    excluded: null,
    description: notes.length > 0 ? firstSentence(notes[0]) : "",
    aliases: [...c.aliases].sort(),
    props: c.meta ? c.meta.props.map(mapProp) : [],
    slots: c.meta
      ? c.meta.slots.map((s) => ({ name: s.name, description: s.description, bindings: s.bindings }))
      : [],
    events: c.meta ? c.meta.emits.map((e) => ({ name: e.name, type: e.type, description: e.description })) : [],
    theme: c.meta ? c.meta.theme : null,
    seed: { slintProps, notes: notes.join("\n\n") },
  };
}

// ---------------------------------------------------------------------------
// Write
// ---------------------------------------------------------------------------

mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (f.endsWith(".json")) rmSync(join(OUT, f));

const specs = [...concepts.values()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
let noDefault = 0;
for (const c of specs) {
  const spec = buildSpec(c);
  for (const p of spec.props) if (p.default === null) noDefault++;
  writeFileSync(join(OUT, `${c.name}.json`), `${JSON.stringify(spec, null, 2)}\n`);
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const yamlOnly = specs.filter((c) => c.meta === undefined).map((c) => c.name);
const metaOnly = specs.filter((c) => c.rows.length === 0).map((c) => c.name);
const aliasesAbsent = Object.keys(CANONICAL).filter((k) => !rows.some((r) => r.name === k));
const badStatus = rows.flatMap((r) =>
  [r.web.status, r.slint.status].filter((s) => s !== "done" && s !== "none").map((s) => `${r.name}:${s}`),
);

console.log(`wrote ${specs.length} files to ${join("spec", "components")}`);
console.log(`yaml rows: ${rows.length}, meta components: ${metaList.length}`);
console.log(`aliased into canonical files: ${[...concepts.values()].reduce((n, c) => n + c.aliases.size, 0)}`);
console.log(`yaml concepts missing from meta (${yamlOnly.length}): ${yamlOnly.join(", ")}`);
console.log(`meta components missing from yaml (${metaOnly.length}): ${metaOnly.join(", ")}`);
console.log(`CANONICAL entries with no yaml row (${aliasesAbsent.length}): ${aliasesAbsent.join(", ")}`);
console.log(`props typed "string" by fallback: ${fallbackTypes}; props with no default: ${noDefault}`);
if (badStatus.length > 0) console.log(`unexpected yaml statuses (mapped to planned): ${badStatus.join(", ")}`);
process.exitCode = 0;
