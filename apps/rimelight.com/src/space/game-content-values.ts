/**
 * Record contents as people and AI tools read them: fields, options and cases by code name, other records by key, decimals
 * as decimals and durations in seconds. Contents are stored by id (Space's PROJECT.md, 5.2), so these functions translate
 * both ways. Whether a value may be released is checked by the Rust core in Space and `gtc`, not here.
 */

import { importPage, isLocaleCode, normalizePage } from "./content/collab/index.ts";
import type { PageFields } from "./game-content-logic.ts";

export type ContentField = {
  id: string;
  name: string;
  label: string;
  kind: string;
  help?: string;
  unit?: string;
  required?: boolean;
  translated?: boolean;
  repeat?: "list" | "kept_list" | "table";
  places?: number;
  shape?: string;
  to?: string[];
  items_of?: string;
  option?: { id: string; name: string; label: string }[];
};
export type ContentType = {
  id: string;
  name: string;
  class: string;
  label: string;
  key?: string;
  preview?: boolean;
  field?: ContentField[];
  case?: { id: string; name: string; label: string; field?: ContentField[] }[];
};
type Json = Record<string, unknown>;
export type Contents = {
  id: string;
  type: string;
  key: string;
  code?: number;
  retired?: boolean;
  values: Json;
} & Json;

/** The types of a game, and the keys of its records by id. */
export type Names = { types: ContentType[]; keys: ReadonlyMap<string, string> };

/** A value that can't be stored. The message is a sentence. */
export class ValueError extends Error {}

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Orders texts as their UTF-8 bytes would be. Plain comparison puts some characters, such as emoji, elsewhere. */
function byCodePoint(a: string, b: string): number {
  const [left, right] = [Array.from(a), Array.from(b)];
  const at = left.findIndex((char, i) => char !== right[i]);
  if (at < 0) return left.length - right.length;
  return right[at] === undefined ? 1 : left[at]!.codePointAt(0)! - right[at].codePointAt(0)!;
}

/** The one exact text of a value, as the Rust core writes it: sorted keys, no spaces, and whole numbers only. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (isObject(value)) {
    const keys = Object.keys(value).filter((key) => value[key] !== undefined);
    if (!keys.every((key) => key.isWellFormed())) {
      throw new ValueError("A name has a broken character.");
    }
    keys.sort(byCodePoint);
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
  }
  if (typeof value === "number" && !Number.isSafeInteger(value)) {
    throw new ValueError(`${value} is not a whole number.`);
  }
  if (typeof value === "string" && !value.isWellFormed()) {
    throw new ValueError("A text has a broken character.");
  }
  return JSON.stringify(Object.is(value, -0) ? 0 : (value ?? null));
}

const placesOf = (field: ContentField): number =>
  field.kind === "duration"
    ? 3
    : field.kind === "decimal" || field.kind === "percent"
      ? (field.places ?? 0)
      : 0;

const isNumber = (field: ContentField): boolean =>
  ["integer", "decimal", "percent", "duration"].includes(field.kind);

const shapeOf = (names: Names, field: ContentField): ContentType | undefined =>
  names.types.find((type) => type.name === field.shape);

function readOne(names: Names, field: ContentField, value: unknown): unknown {
  const key = (id: unknown): unknown => names.keys.get(String(id)) ?? id;
  if (value === null) return null;
  if (field.kind === "struct" && isObject(value)) {
    return readFields(names, shapeOf(names, field)?.field, value);
  }
  if (field.kind === "variant" && isObject(value)) {
    const found = shapeOf(names, field)?.case?.find((c) => c.id === value["case"]);
    if (!found) return value;
    return { case: found.name, ...readFields(names, found.field, value["values"]) };
  }
  if (isNumber(field) && typeof value === "number") return value / 10 ** placesOf(field);
  if (field.translated && isObject(value)) {
    const check = value["check"];
    return Array.isArray(check) && check.length > 0
      ? { ...(value["text"] as Json), to_check: check }
      : value["text"];
  }
  if (field.kind === "enum") return field.option?.find((o) => o.id === value)?.name ?? value;
  if (field.kind === "ref") return key(value);
  if (field.kind === "item" && isObject(value)) return { ...value, record: key(value["record"]) };
  return value;
}

/** A stored value of a field with names in it. */
function readValue(names: Names, field: ContentField, value: unknown): unknown {
  if (field.repeat === undefined || !Array.isArray(value)) return readOne(names, field, value);
  if (field.repeat === "table") return value.map((row) => readOne(names, field, row));
  return value.map((item: Json) => ({ ...item, value: readOne(names, field, item["value"]) }));
}

/** Stored values by field name. Values whose field is gone are left out. */
export function readFields(
  names: Names,
  fields: ContentField[] | undefined,
  values: unknown,
): Json {
  const stored = isObject(values) ? values : {};
  const found = (fields ?? []).filter((field) => stored[field.id] !== undefined);
  return Object.fromEntries(
    found.map((field) => [field.name, readValue(names, field, stored[field.id])]),
  );
}

const SOURCE = "en";

/** The texts of a translated field after a change. New English marks the translations it leaves as they are. */
export function writeText(
  field: { name: string },
  value: unknown,
  old: unknown,
): { text: Record<string, string>; check?: string[] } {
  const given = typeof value === "string" ? { [SOURCE]: value } : value;
  if (!isObject(given)) throw new ValueError(`${field.name}: give a text for each language.`);
  const before = isObject(old) ? old : {};
  const text = { ...(before["text"] as Record<string, string> | undefined) };
  let check = new Set(before["check"] as string[] | undefined);
  const english = given[SOURCE];
  if (english !== undefined && english !== text[SOURCE]) {
    check = new Set(Object.keys(text).filter((language) => language !== SOURCE));
  }
  for (const [language, words] of Object.entries(given)) {
    if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(language) || typeof words !== "string") {
      throw new ValueError(`${field.name}: "${language}" needs to be a language with its text.`);
    }
    check.delete(language);
    if (words === "") delete text[language];
    else text[language] = words;
  }
  const left = [...check].filter((language) => text[language] !== undefined).sort();
  return left.length > 0 ? { text, check: left } : { text };
}

/** The blocks of a page as they are stored: in one form, each with an id of its own, and with whole numbers. */
export function pageText(value: unknown): Json[] {
  if (!Array.isArray(value)) throw new ValueError("give a list of blocks");
  const ids = new Set<unknown>();
  const whole = (part: unknown): unknown => {
    if (typeof part === "number") return Math.round(part);
    if (Array.isArray(part)) return part.map(whole);
    if (!isObject(part)) return part;
    return Object.fromEntries(Object.entries(part).map(([key, inner]) => [key, whole(inner)]));
  };
  const known = (block: unknown): unknown => {
    if (!isObject(block)) return block;
    const { id, children, props = {}, ...rest } = block;
    const own = typeof id === "string" && BLOCK_ID.test(id) && !ids.has(id);
    const mine = own ? id : crypto.randomUUID();
    ids.add(mine);
    const inner = Array.isArray(children) ? { children: children.map(known) } : {};
    return { ...rest, id: mine, props: whole(props), ...inner };
  };
  const page = { meta: {}, content: { blocks: value.map(known), properties: {} } };
  importPage(page);
  return normalizePage(page).content.blocks as Json[];
}

const BLOCK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type PageJson = { meta: Json; content: Json };

/** What the live document of a page holds: its title, the summary as the description, and its blocks. */
export function pageOf(record: Contents, fields: PageFields): PageJson {
  const words = (id: string): Json => {
    const text = (record.values[id] as Json | undefined)?.["text"];
    return isObject(text) && Object.keys(text).length > 0 ? text : { [SOURCE]: "" };
  };
  const { title, summary, blocks } = fields;
  return {
    meta: { title: words(title), ...(summary !== null && { description: words(summary) }) },
    content: { blocks: record.values[blocks] ?? [], properties: {} },
  };
}

/** The record with what the live document holds now. What didn't change stays exactly as it is stored. */
export function withPage(record: Contents, fields: PageFields, page: PageJson): Contents {
  const values = { ...record.values };
  const put = (id: string, given: unknown): void => {
    const old = values[id] as { text?: Record<string, string> } | undefined;
    const [was, now] = [old?.text ?? {}, isObject(given) ? given : {}];
    const languages = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter(isLocaleCode);
    const changed = languages.filter((language) => (was[language] ?? "") !== (now[language] ?? ""));
    if (changed.length === 0) return;
    const texts = Object.fromEntries(changed.map((language) => [language, now[language] ?? ""]));
    const next = writeText({ name: "text" }, texts, old);
    if (Object.keys(next.text).length > 0) values[id] = next;
    else delete values[id];
  };
  put(fields.title, page.meta["title"]);
  if (fields.summary !== null) put(fields.summary, page.meta["description"]);
  const blocks = pageText(page.content["blocks"]);
  if (blocks.length === 0) delete values[fields.blocks];
  else if (canonicalJson(blocks) !== canonicalJson(values[fields.blocks])) {
    values[fields.blocks] = blocks;
  }
  return { ...record, values };
}

function writeOne(names: Names, field: ContentField, value: unknown, old: unknown): unknown {
  const fail = (what: string): never => {
    throw new ValueError(`${field.name}: ${what}`);
  };
  const record = (key: unknown): string => {
    for (const [id, known] of names.keys) if (known === key || id === key) return id;
    return fail(`there is no record ${String(key)}`);
  };
  switch (field.kind) {
    case "struct": {
      if (!isObject(value)) return fail("give an object with its fields");
      return writeFields(names, shapeOf(names, field)?.field, value, old);
    }
    case "variant": {
      if (!isObject(value)) return fail('give an object with a "case" and its fields');
      const { case: name, ...rest } = value;
      const found = shapeOf(names, field)?.case?.find((c) => c.name === name);
      if (!found) return fail(`there is no case ${String(name)}`);
      const before = isObject(old) && old["case"] === found.id ? old["values"] : undefined;
      return { case: found.id, values: writeFields(names, found.field, rest, before) };
    }
    case "integer":
    case "decimal":
    case "percent":
    case "duration": {
      if (typeof value !== "number") return fail("give a number");
      const steps = Math.round(value * 10 ** placesOf(field));
      if (!Number.isSafeInteger(steps) || steps / 10 ** placesOf(field) !== value) {
        return fail(`it can have at most ${placesOf(field)} decimal places`);
      }
      return steps;
    }
    case "boolean":
      return typeof value === "boolean" ? value : fail("give true or false");
    case "enum":
      return (
        field.option?.find((o) => o.name === value || o.id === value)?.id ??
        fail(`choose one of ${(field.option ?? []).map((o) => o.name).join(", ")}`)
      );
    case "ref":
      return record(value);
    case "item":
      return isObject(value)
        ? { record: record(value["record"]), item: value["item"] }
        : typeof value === "string"
          ? value
          : fail("give the id of an item");
    case "blocks":
      try {
        return pageText(value);
      } catch (err) {
        return fail(err instanceof Error ? err.message : "give a list of blocks");
      }
    default:
      if (field.translated) return writeText(field, value, old);
      return typeof value === "string" ? value : fail("give a text");
  }
}

function writeValue(names: Names, field: ContentField, value: unknown, old: unknown): unknown {
  if (field.repeat === undefined) return writeOne(names, field, value, old);
  if (!Array.isArray(value)) throw new ValueError(`${field.name}: give a list.`);
  if (field.repeat === "table") {
    const rows = Array.isArray(old) ? old : [];
    return value.map((row, i) => writeOne(names, field, row, rows[i]));
  }
  const before = new Map((Array.isArray(old) ? (old as Json[]) : []).map((i) => [i["id"], i]));
  return value.map((item: unknown) => {
    if (!isObject(item) || !("value" in item)) {
      throw new ValueError(`${field.name}: every item needs a "value".`);
    }
    const id = item["id"] ?? crypto.randomUUID();
    const known = before.get(id);
    if (item["id"] !== undefined && !known) {
      throw new ValueError(
        `${field.name}: there is no item ${JSON.stringify(id)}. Leave out the id of a new one.`,
      );
    }
    // Its mark stays: who may see something isn't changed here.
    return { ...known, id, value: writeOne(names, field, item["value"], known?.["value"]) };
  });
}

/** Changes the given fields of stored values, by field name. Null empties a field; the others stay as they are. */
export function writeFields(
  names: Names,
  fields: ContentField[] | undefined,
  given: Json,
  old: unknown,
): Json {
  const out: Json = { ...(isObject(old) ? old : {}) };
  for (const [name, value] of Object.entries(given)) {
    const field = fields?.find((f) => f.name === name);
    if (!field) throw new ValueError(`There is no field ${name}.`);
    if (value === null) delete out[field.id];
    else out[field.id] = writeValue(names, field, value, out[field.id]);
  }
  return out;
}
