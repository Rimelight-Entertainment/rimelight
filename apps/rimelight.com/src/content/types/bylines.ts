export type BylineRole =
  | "written_by"
  | "reviewed_by"
  | "edited_by"
  | "illustrated_by"
  | "translated_by"
  | "curated_by";

export interface BylineCredit {
  userId: string;
  role: BylineRole;
  customTitle?: string;
  displayOrder?: number;
}

/** Custom byline field kinds. `select` requires `options`. */
export type BylineFieldType = "string" | "text" | "url" | "boolean" | "select";

/** A single scalar field value. */
export type BylineFieldValue = string | boolean;

/**
 * Stored value in `bylines.fields[slug]`. Translatable fields store one value per locale
 * (`{ en: "...", es: "..." }`); other fields store the value directly.
 */
export type BylineFieldStored = BylineFieldValue | Record<string, BylineFieldValue>;
