import type { TableDataRow, TableGroup } from "./table.types";

/** A data row with its id and its position in the data. */
export type Entry<T> = { id: string; index: number; row: TableDataRow & T };
/** A rendered line of the body: a group header or a row. */
export type Item<T> =
  | { kind: "group"; group: TableGroup; depth: number; members: Array<TableDataRow & T> }
  | { kind: "row"; entry: Entry<T> };

/**
 * Reads a named field from an untyped row item. Returns `undefined` for
 * non-object items or missing keys.
 */
export function readField(item: unknown, key: string): unknown {
  if (typeof item !== "object" || item === null) return undefined;
  return (item as Record<string, unknown>)[key];
}
