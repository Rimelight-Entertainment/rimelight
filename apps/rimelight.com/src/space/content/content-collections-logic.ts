/** The page collections: each page belongs to one (migration 0016). Team and Department scopes hold wiki pages only. */
export const PAGE_COLLECTIONS = ["wiki", "blog", "docs", "legal"] as const;
export type PageCollection = (typeof PAGE_COLLECTIONS)[number];

/**
 * Pure helpers for the collections admin routes (CMS.6, decision 0049): body validation for the content_types table.
 * Kept apart from content-collections.ts so the tests load without the database module.
 *
 * Column mapping (packages/cms/src/schema/content_types.ts):
 *   slug -> slug (the URL; create sets it, update renames it), label -> name ({ en: label }), icon -> icon, color -> color,
 *   features -> features, fields -> field_schema ({ groups, fields }).
 *   labelPlural has no column of its own: it is kept in features.labelPlural (UNSURE: the CMS presets use labelPlural
 *   on the collection, but the content_types table has no column for it).
 */

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,99}$/;
/** The 400 message for a slug that fails SLUG_RE. Shared by create and the slug rename on update. */
export const SLUG_MESSAGE = "slug is lower-case letters, digits and hyphens, 1 to 100 characters.";
const LABEL_MAX = 100;
const ICON_MAX = 100;
const DEFAULT_ICON = "i-lucide-box";
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export type FieldSchema = { groups: Record<string, unknown>; fields: Record<string, unknown> };

/** Longest accepted features.routable path pattern. */
const ROUTABLE_MAX = 200;

/**
 * Checks the two features keys the native client sends. `routable` is a path pattern starting with "/" (placeholders
 * {slug} and {collection}, as the CMS entryUrl reads them), or a boolean (false hides nothing extra; true is the
 * default). `taxonomies` is an array of taxonomy names. Returns a 400 message, or null when both are well formed.
 * Whether the names exist is checked by the route, against the database (see unknownTaxonomyMessage).
 */
export function featuresProblem(features: Record<string, unknown>): string | null {
  if ("routable" in features) {
    const routable = features["routable"];
    if (typeof routable !== "boolean") {
      if (
        typeof routable !== "string" ||
        !routable.startsWith("/") ||
        routable.length > ROUTABLE_MAX
      ) {
        return `features.routable is a path pattern starting with / (such as /blog/{slug}), up to ${ROUTABLE_MAX} characters, or false.`;
      }
    }
  }
  if ("taxonomies" in features) {
    const names = features["taxonomies"];
    if (
      !Array.isArray(names) ||
      names.some((n) => typeof n !== "string" || n.trim() === "")
    ) {
      return "features.taxonomies is an array of taxonomy names.";
    }
  }
  return null;
}

/** The 400 message when a requested taxonomy name is not in the taxonomies table, or null when all of them are. */
export function unknownTaxonomyMessage(requested: string[], known: string[]): string | null {
  const have = new Set(known);
  const missing = [...new Set(requested)].filter((name) => !have.has(name));
  if (missing.length === 0) return null;
  return `Unknown taxonomy: ${missing.join(", ")}. Use a taxonomy from GET /v1/content/taxonomies.`;
}

/** A taxonomies row as the Space listing returns it: its name (the slug) and a plain label. */
export function taxonomyView(r: Record<string, unknown>) {
  const label = r["label"];
  let text = "";
  if (typeof label === "string") text = label;
  else if (isPlainObject(label)) {
    const first = label["en"] ?? Object.values(label).find((v) => typeof v === "string");
    text = typeof first === "string" ? first : "";
  }
  return { name: String(r["slug"]), label: text };
}

/** The validated values a route writes. Only the keys present in the body are set. */
export type CollectionValues = {
  collection?: PageCollection;
  slug?: string;
  name?: { en: string };
  icon?: string;
  color?: string | null;
  /** Keys merged into the stored features object (labelPlural included). */
  featuresPatch?: Record<string, unknown>;
  fieldSchema?: FieldSchema;
};

export type CollectionParse =
  | { ok: true; values: CollectionValues }
  | { ok: false; message: string };

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** A trimmed label of 1 to 100 characters, or null. */
function label(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const t = raw.trim();
  if (t.length < 1 || Array.from(t).length > LABEL_MAX) return null;
  return t;
}

/**
 * Validates a create (mode "create": slug and label are required, the rest default) or a partial update (mode
 * "update": only the sent keys are checked; a sent slug is the new slug, checked as on create). Returns a 400 message on the first
 * problem.
 */
export function parseCollectionBody(
  body: Record<string, unknown>,
  mode: "create" | "update",
): CollectionParse {
  const values: CollectionValues = {};
  const has = (k: string) => body[k] !== undefined;

  if (mode === "create") {
    const collection = body["collection"];
    if (
      typeof collection !== "string" ||
      !(PAGE_COLLECTIONS as readonly string[]).includes(collection)
    ) {
      return { ok: false, message: "collection is wiki, blog, docs or legal." };
    }
    values.collection = collection as PageCollection;
    const slug = body["slug"];
    if (typeof slug !== "string" || !SLUG_RE.test(slug)) {
      return { ok: false, message: SLUG_MESSAGE };
    }
    values.slug = slug;
  } else if (has("slug")) {
    const slug = body["slug"];
    if (typeof slug !== "string" || !SLUG_RE.test(slug)) {
      return { ok: false, message: SLUG_MESSAGE };
    }
    values.slug = slug;
  }

  if (mode === "create" || has("label")) {
    const text = label(body["label"]);
    if (text === null) return { ok: false, message: "label is 1 to 100 characters." };
    values.name = { en: text };
  }

  // labelPlural defaults to the label on create, so a create without it still has a plural form.
  if (has("labelPlural") || mode === "create") {
    const text = has("labelPlural") ? label(body["labelPlural"]) : (values.name?.en ?? null);
    if (text === null) return { ok: false, message: "labelPlural is 1 to 100 characters." };
    values.featuresPatch = { labelPlural: text };
  }

  if (has("icon") || mode === "create") {
    const icon = body["icon"] ?? DEFAULT_ICON;
    if (typeof icon !== "string" || icon.trim() === "" || icon.length > ICON_MAX) {
      return { ok: false, message: "icon is a non-empty string of up to 100 characters." };
    }
    values.icon = icon.trim();
  }

  if (has("color")) {
    const color = body["color"];
    if (color !== null && (typeof color !== "string" || !HEX_COLOR.test(color))) {
      return { ok: false, message: "color is a hex colour such as #3b82f6, or null." };
    }
    values.color = color as string | null;
  }

  if (has("features")) {
    if (!isPlainObject(body["features"])) return { ok: false, message: "features is an object." };
    const problem = featuresProblem(body["features"]);
    if (problem !== null) return { ok: false, message: problem };
    // The features object is merged over the labelPlural set above, so an explicit labelPlural is not lost.
    values.featuresPatch = { ...body["features"], ...values.featuresPatch };
  }

  if (has("fields")) {
    const f = body["fields"];
    if (!isPlainObject(f) || !isPlainObject(f["fields"])) {
      return { ok: false, message: "fields is an object with a fields map (and optional groups)." };
    }
    const groups = f["groups"] ?? {};
    if (!isPlainObject(groups)) return { ok: false, message: "fields.groups is an object." };
    values.fieldSchema = { groups, fields: f["fields"] };
  } else if (mode === "create") {
    values.fieldSchema = { groups: {}, fields: {} };
  }

  if (mode === "update" && Object.keys(values).length === 0) {
    return { ok: false, message: "Send at least one field to change." };
  }
  return { ok: true, values };
}

/** The message for a DELETE refused because pages of the type exist (409), or null when the delete may go ahead. */
export function pageTypeInUseMessage(pageCount: number): string | null {
  if (pageCount <= 0) return null;
  return `This page type has ${pageCount} page${pageCount === 1 ? "" : "s"}. Move or delete them first.`;
}

/**
 * A content_types row as the collection routes return it (list and admin routes). `labelPlural` is the stored
 * features.labelPlural, or the English label when none is stored. `routable` is the stored features.routable (a
 * path pattern or a boolean, true by default); `routablePath` is that pattern when it is a string, else null.
 */
export function pageTypeListItem(r: Record<string, unknown>) {
  const name = r["name"];
  const features = isPlainObject(r["features"]) ? r["features"] : {};
  const storedPlural = features["labelPlural"];
  const englishLabel = isPlainObject(name) && typeof name["en"] === "string" ? name["en"] : null;
  const routable = features["routable"] ?? true;
  return {
    collection: r["collection"],
    slug: r["slug"],
    name,
    description: r["description"] ?? null,
    icon: r["icon"],
    color: r["color"] ?? null,
    mode: r["mode"],
    features,
    fields: r["field_schema"] ?? { groups: {}, fields: {} },
    labelPlural:
      typeof storedPlural === "string" && storedPlural.trim() !== "" ? storedPlural : englishLabel,
    routable,
    routablePath: typeof routable === "string" ? routable : null,
  };
}
