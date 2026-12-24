import type { Localized } from "./types/pages.ts";

/**
 * Labels, colours and addresses of content entries. Pure, so the website's pages, its public read API and tests all
 * use the same rules.
 */

/** The label in `locale`, then `en`, then the first value present. */
export function resolveLabel(label: unknown, locale = "en"): string {
  if (!label) return "";
  if (typeof label === "string") return label;
  const map = label as Localized;
  return map[locale] ?? map["en"] ?? Object.values(map)[0] ?? "";
}

/** Distinct, mid-lightness hues that read on both light and dark backgrounds. */
const PALETTE = [
  "#e5484d", // red
  "#f76b15", // orange
  "#ffb224", // amber
  "#46a758", // green
  "#12a594", // teal
  "#0090ff", // blue
  "#3e63dd", // indigo
  "#8e4ec6", // violet
  "#d6409f", // pink
  "#a18072", // bronze
  "#00a2c7", // cyan
  "#978365", // gold
] as const;

/** Small, stable string hash (FNV-1a). */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The colour of a page type: its explicit colour, or a palette colour derived from the slug (stable everywhere). */
export function collectionColor(slug: string, explicit?: string | null): string {
  if (explicit) return explicit;
  return PALETTE[hash(slug || "page") % PALETTE.length]!;
}

/** The address of an entry from its page type's `routable` pattern. A pattern that is not a string gives the default. */
export function entryHref(pattern: unknown, entry: { slug: string; collection: string }): string {
  if (typeof pattern !== "string") return `/${entry.collection}/${entry.slug}`;
  return pattern.replace("{slug}", entry.slug).replace("{collection}", entry.collection);
}
