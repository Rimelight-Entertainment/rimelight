import { inlineToPlainText, isInlineNode } from "../richtext";
import type { FieldDefinition, ResolvedCollection } from "./types";
import { resolveLabel } from "./define";

export interface FieldError {
  field: string;
  message: string;
}

const isEmpty = (v: unknown) =>
  v === undefined ||
  v === null ||
  v === "" ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "object" && !Array.isArray(v) && Object.keys(v as object).length === 0);

/**
 * Resolves a `min`/`max` bound. A number is literal; a string names a sibling number prop, and an
 * unset or non-numeric sibling leaves the bound open.
 */
function resolveBound(bound: number | string | undefined, properties: Record<string, unknown>) {
  if (typeof bound === "number") return bound;
  if (typeof bound === "string") {
    const sibling = properties[bound];
    return typeof sibling === "number" ? sibling : undefined;
  }
  return undefined;
}

function checkScalar(
  _key: string,
  field: FieldDefinition,
  value: unknown,
  properties: Record<string, unknown>,
): string | null {
  const min = resolveBound(field.min, properties);
  const max = resolveBound(field.max, properties);
  switch (field.type) {
    case "number": {
      if (typeof value !== "number" || Number.isNaN(value)) return "must be a number";
      if (min !== undefined && value < min) return `must be ≥ ${min}`;
      if (max !== undefined && value > max) return `must be ≤ ${max}`;
      return null;
    }
    case "list": {
      if (!Array.isArray(value)) return "must be a list";
      if (min !== undefined && value.length < min) return `must have at least ${min} items`;
      if (max !== undefined && value.length > max) return `must have at most ${max} items`;
      if (field.itemFields) {
        for (const item of value) {
          if (typeof item !== "object" || item === null || Array.isArray(item))
            return "must contain objects";
          for (const [itemKey, itemField] of Object.entries(field.itemFields)) {
            const itemValue = (item as Record<string, unknown>)[itemKey];
            if (isEmpty(itemValue)) {
              if (itemField.required) return `item is missing ${itemKey}`;
              continue;
            }
            const problem = checkScalar(
              itemKey,
              itemField,
              itemValue,
              item as Record<string, unknown>,
            );
            if (problem) return `item ${itemKey} ${problem}`;
          }
        }
      }
      return null;
    }
    case "values": {
      if (!Array.isArray(value) || !value.every((v) => typeof v === "number" && !Number.isNaN(v)))
        return "must be a list of numbers";
      if (field.of) {
        const list = properties[field.of];
        if (Array.isArray(list) && list.length !== value.length)
          return `must have one value per item in ${field.of}`;
      }
      if (max !== undefined && value.length > max) return `must have at most ${max} values`;
      return null;
    }
    case "boolean":
      return typeof value === "boolean" ? null : "must be true or false";
    case "currency": {
      const v = value as { amount?: unknown; currency?: unknown };
      if (typeof v !== "object" || typeof v?.amount !== "number")
        return "must be { amount, currency }";
      if (v.amount < 0) return "must not be negative";
      return null;
    }
    case "select":
      if (field.options && !field.options.some((o) => o.value === value))
        return "is not a valid option";
      return null;
    case "multiselect":
    case "tags":
    case "references":
      if (!Array.isArray(value)) return "must be a list";
      if (field.type === "multiselect" && field.options) {
        const bad = value.find((v) => !field.options!.some((o) => o.value === v));
        if (bad !== undefined) return `contains an invalid option "${String(bad)}"`;
      }
      return null;
    case "date":
    case "datetime":
      return Number.isNaN(Date.parse(String(value))) ? "must be a date" : null;
    case "url":
      try {
        new URL(String(value), "https://x.invalid");
        return null;
      } catch {
        return "must be a URL";
      }
    case "email":
      return /^[^@\s]+@[^@\s]+$/.test(String(value)) ? null : "must be an email address";
    case "richtext": {
      if (!Array.isArray(value) || !value.every(isInlineNode))
        return "must be rich text (inline nodes)";
      const length = inlineToPlainText(value).length;
      if (max !== undefined && length > max) return `must be at most ${max} characters`;
      return null;
    }
    case "json":
    case "media":
    case "reference":
      return null;
    default: {
      if (typeof value !== "string") return "must be text";
      if (field.pattern && !new RegExp(field.pattern).test(value)) return "has an invalid format";
      if (max !== undefined && value.length > max) return `must be at most ${max} characters`;
      return null;
    }
  }
}

/**
 * Validates entry properties against a collection's fields. Unknown keys are allowed (legacy
 * content carries extra properties); only declared fields are checked.
 */
export function validateProperties(
  collection: ResolvedCollection,
  properties: Record<string, unknown>,
  { partial = false }: { partial?: boolean } = {},
): FieldError[] {
  const errors: FieldError[] = [];
  for (const [key, field] of Object.entries(collection.fields)) {
    const value = properties[key];
    if (isEmpty(value)) {
      if (field.required && !partial) {
        errors.push({ field: key, message: `${resolveLabel(field.label) || key} is required` });
      }
      continue;
    }
    const values =
      field.translatable && typeof value === "object" && !Array.isArray(value)
        ? Object.values(value as Record<string, unknown>)
        : [value];
    for (const v of values) {
      if (isEmpty(v)) continue;
      const problem = checkScalar(key, field, v, properties);
      if (problem) {
        errors.push({ field: key, message: `${resolveLabel(field.label) || key} ${problem}` });
        break;
      }
    }
  }
  return errors;
}
