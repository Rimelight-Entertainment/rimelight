import type { InlineNode, LocalizedRichText, RichText } from "./types/inline";

/**
 * Helpers for rich text values (`InlineNode[]` or a per-locale map of them). Pure functions,
 * shared by the renderers, the table of contents and the Markdown export.
 */

const INLINE_TYPES = new Set(["text", "link", "mention", "emoji", "icon", "value"]);

const isInlineNode = (v: unknown): v is InlineNode =>
  !!v && typeof v === "object" && INLINE_TYPES.has((v as any).type);

/** `{ en: [...], es: [...] }` rather than a node array. */
function isLocalizedRichText(value: unknown): value is LocalizedRichText {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.values(value).every((v) => Array.isArray(v))
  );
}

/** Normalizes anything text-like into nodes: arrays pass through, strings become one text node. */
function toRichText(value: unknown): RichText {
  if (Array.isArray(value)) return value.filter(isInlineNode);
  if (typeof value === "string") return value ? [{ type: "text", text: value }] : [];
  if (typeof value === "number") return [{ type: "text", text: String(value) }];
  return [];
}

/** The nodes for `locale` (falling back to `fallback`, then the first locale present). */
export function resolveRichText(value: unknown, locale = "en", fallback = "en"): RichText {
  if (isLocalizedRichText(value)) {
    const nodes = value[locale]?.length
      ? value[locale]
      : value[fallback]?.length
        ? value[fallback]
        : Object.values(value)[0];
    return toRichText(nodes);
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    // A localized plain-string map ({ en: "…" }).
    const rec = value as Record<string, unknown>;
    return toRichText(rec[locale] ?? rec[fallback] ?? Object.values(rec)[0]);
  }
  return toRichText(value);
}

function inlineToPlainText(nodes: readonly InlineNode[]): string {
  return nodes
    .map((n) => {
      switch (n.type) {
        case "text":
          return n.text ?? "";
        case "link":
          return inlineToPlainText(n.children ?? []);
        case "mention":
          return n.title || n.slug || "";
        case "emoji":
          return n.emoji ?? "";
        case "value":
          return n.text ?? "";
        default:
          return "";
      }
    })
    .join("");
}

/** Plain text of any rich (or plain / localized) text value. */
export function richTextToPlain(value: unknown, locale = "en"): string {
  return inlineToPlainText(resolveRichText(value, locale));
}

export const isRichTextEmpty = (value: unknown, locale = "en"): boolean =>
  richTextToPlain(value, locale).trim() === "" &&
  !resolveRichText(value, locale).some((n) => n.type === "icon");
