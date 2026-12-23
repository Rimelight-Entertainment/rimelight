import type {
  RLTableProps,
  TableApi,
  TableColumn,
  TableColumnFilter,
  TableColumnPinning,
  TableDataRow,
  TableEditingCellState,
  TableExportOptions,
  TableFooterContext,
  TablePagination,
  TableRowPinning,
  TableSort,
  TableCellRef,
  TableVisibleRow,
  AnyData,
} from "./table.types";
import { RLTableTheme } from "../../themes.generated";
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { isServer, type JSX } from "@solidjs/web";
import { RLInput } from "../input/RLInput";
import { RLDropdownMenu } from "../dropdown-menu/RLDropdownMenu";
import type { CheckState, MenuItem } from "../dropdown-menu/dropdown-menu.types";
import { RLIcon } from "../icon/RLIcon";
import { RLButton } from "../button/RLButton";
import { uiT } from "../../locale";
import { renderSlot } from "../../slot";
import type { Entry, Item } from "./table.helpers";
export * from "./table.types";

const DEFAULT_ROW_HEIGHT = 48;
const DEFAULT_OVERSCAN = 8;
const DEFAULT_COLUMN_WIDTH = 150;
const MIN_COLUMN_WIDTH = 40;
const MAX_COLUMN_WIDTH = 2000;
/** Indent of one tree level, in rem, on the first cell. */
const TREE_STEP_REM = 1.5;

function isRowItem<T>(item: Item<T>): item is { kind: "row"; entry: Entry<T> } {
  return item.kind === "row";
}

function getNestedValue(obj: AnyData, key: string): any {
  if (!obj || typeof obj !== "object") return undefined;
  if (key.includes(".")) {
    return key.split(".").reduce((acc: any, k) => acc?.[k], obj);
  }
  return obj[key];
}

// Formats a cell value as text. Objects are serialized rather than rendered as "[object Object]".
/** Text of a cell value: primitives as written, objects serialized, empty for null and undefined. */
function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint")
    return String(value);
  if (typeof value === "object" && value !== null) return JSON.stringify(value);
  return "";
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Joins the string parts of a class value list; empty parts are dropped. */
function cls(...parts: unknown[]): string {
  return parts.filter((p): p is string => typeof p === "string" && p.length > 0).join(" ");
}

/** Orders two values for sorting. Nulls sort last, whatever the direction. */
function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return b === undefined || b === null ? 0 : 1;
  if (b === undefined || b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  const na = Number(a);
  const nb = Number(b);
  return !isNaN(na) && !isNaN(nb) ? na - nb : textOf(a).localeCompare(textOf(b));
}

/** The numbers of a list of values (numbers and numeric strings). */
function numbersOf(values: unknown[]): number[] {
  const result: number[] = [];
  for (const v of values) {
    const n =
      typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
    if (!Number.isNaN(n)) result.push(n);
  }
  return result;
}

function formatNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

/** The footer value of a column over its rows. `none` and empty columns have no value. */
function aggregate(kind: string, values: unknown[]): string {
  if (kind === "count") {
    return String(values.filter((v) => v !== undefined && v !== null && v !== "").length);
  }
  const nums = numbersOf(values);
  if (nums.length === 0) return "";
  switch (kind) {
    case "sum":
      return formatNumber(nums.reduce((acc, n) => acc + n, 0));
    case "avg":
      return formatNumber(nums.reduce((acc, n) => acc + n, 0) / nums.length);
    case "min":
      return formatNumber(Math.min(...nums));
    case "max":
      return formatNumber(Math.max(...nums));
    default:
      return "";
  }
}

/** A state the caller controls with its prop. Until the prop is set, the table keeps its own copy. */
function controlled<V>(get: () => V | undefined, initial: V) {
  const [internal, setInternal] = createSignal<{ v: V }>({ v: initial });
  const value = (): V => {
    const p = get();
    return p !== undefined ? p : internal().v;
  };
  const set = (next: V) => setInternal({ v: next });
  return [value, set] as const;
}

const OMIT_KEYS = [
  "data",
  "columns",
  "caption",
  "sorting",
  "search",
  "searchable",
  "searchPlaceholder",
  "selected",
  "striped",
  "bordered",
  "hoverable",
  "sticky",
  "loading",
  "loadingColor",
  "loadingAnimation",
  "empty",
  "virtualize",
  "rowMenu",
  "rowDraggable",
  "rowReordering",
  "grouping",
  "collapsedGroups",
  "columnPinning",
  "rowPinning",
  "columnResizing",
  "columnOrder",
  "columnReordering",
  "editing",
  "editingCell",
  "exportable",
  "exportFilename",
  "columnVisibility",
  "columnVisibilityMenu",
  "columnFilters",
  "pagination",
  "onApi",
  "toolbarSlot",
  "captionSlot",
  "bodyTopSlot",
  "bodyBottomSlot",
  "emptySlot",
  "loadingSlot",
  "rowsSlot",
  "footerSlot",
  "visibleRows",
  "visibleColumns",
  "columnWidths",
  "groupValues",
  "groupCounts",
  "onSelect",
  "onUpdateSearch",
  "onRowMenuRequested",
  "onRowActionSelected",
  "onExpandToggled",
  "onRowDropped",
  "onRowHovered",
  "onRowDragStarted",
  "onRowDragOver",
  "onRowDragLeft",
  "onColumnResized",
  "onVisibleRangeChanged",
  "onRowActivate",
  "onUpdateSorting",
  "onUpdateCollapsedGroups",
  "onUpdateSelected",
  "onUpdateColumnOrder",
  "onUpdateColumnFilters",
  "onUpdateColumnPinning",
  "onUpdateRowPinning",
  "onUpdatePagination",
  "onUpdateColumnVisibility",
  "onUpdateEditingCell",
  "onCellEdited",
  "onExportRequested",
  "onContextMenu",
] as const;

export const RLTable = <T extends object = TableDataRow>(props: RLTableProps<T>): JSX.Element => {
  let tableElementRef: HTMLTableElement | null = null;
  let containerRef: HTMLDivElement | null = null;

  // â”€â”€â”€ State: each value is the prop when set, else the table's own copy â”€â”€â”€â”€â”€
  const [sorting, setSortingState] = controlled<TableSort[]>(() => props.sorting, []);
  const [search, setSearchState] = controlled<string>(() => props.search, "");
  const [selected, setSelectedState] = controlled<string[]>(() => props.selected, []);
  const [collapsedGroups, setCollapsedGroupsState] = controlled<string[]>(
    () => props.collapsedGroups,
    [],
  );
  const [columnOrder, setColumnOrderState] = controlled<string[]>(() => props.columnOrder, []);
  const [hiddenColumns, setHiddenColumnsState] = controlled<string[]>(
    () => props.columnVisibility,
    [],
  );
  const [columnFilters, setColumnFiltersState] = controlled<TableColumnFilter[]>(
    () => props.columnFilters,
    [],
  );
  const [columnPinning, setColumnPinningState] = controlled<TableColumnPinning>(
    () => props.columnPinning,
    {},
  );
  const [rowPinning, setRowPinningState] = controlled<TableRowPinning>(() => props.rowPinning, {});
  const [pagination, setPaginationState] = controlled<TablePagination | undefined>(
    () => props.pagination,
    undefined,
  );
  const paginationState = () => {
    const page = pagination();
    return page && { pageIndex: page.pageIndex ?? 0, pageSize: page.pageSize ?? 0 };
  };
  const [editingCellRef, setEditingCellRefState] = controlled<TableCellRef>(
    () => props.editingCell,
    {},
  );

  // Drag state
  const [draggedRowId, setDraggedRowId] = createSignal<string | null>(null);
  const [dropTargetRow, setDropTargetRow] = createSignal<{
    id: string;
    position: "top" | "bottom";
  } | null>(null);
  const [draggedColId, setDraggedColId] = createSignal<string | null>(null);
  const [dropTargetCol, setDropTargetCol] = createSignal<{
    id: string;
    position: "left" | "right";
  } | null>(null);
  const [resizingColId, setResizingColId] = createSignal<string | null>(null);
  let anchorRowId: string | null = null;

  // â”€â”€â”€ Columns â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const colId = (col: TableColumn): string => col.id || col.field || "";
  const colField = (col: TableColumn): string => col.field || col.id || "";

  const columns = createMemo<TableColumn[]>(() => {
    if (props.columns && props.columns.length > 0) return props.columns;
    const first = props.data?.[0];
    if (first && typeof first === "object") {
      return Object.keys(first).map((key) => ({
        id: key,
        field: key,
        header: capitalize(key),
        sortable: true,
      }));
    }
    return [];
  });

  const findColumn = (id: string): TableColumn | undefined =>
    columns().find((c) => colId(c) === id);

  /** Columns in display order: `columnOrder` first, the rest in definition order. */
  const orderedColumns = createMemo<TableColumn[]>(() => {
    const cols = columns();
    const order = columnOrder();
    if (order.length === 0) return cols;
    const byId = new Map<string, TableColumn>(cols.map((c) => [colId(c), c]));
    const result: TableColumn[] = [];
    for (const id of order) {
      const col = byId.get(id);
      if (col) {
        result.push(col);
        byId.delete(id);
      }
    }
    for (const col of byId.values()) result.push(col);
    return result;
  });

  const orderedColumnIds = (): string[] => orderedColumns().map(colId);

  const visibleColumns = createMemo(() => {
    const hidden = new Set(hiddenColumns());
    return orderedColumns().filter((col) => !hidden.has(colId(col)));
  });

  const pinWidth = (id: string): number => {
    const col = findColumn(id);
    return col && col.width && col.width > 0 ? col.width : DEFAULT_COLUMN_WIDTH;
  };

  const columnOffsets = createMemo(() => {
    const pin = columnPinning();
    const left: Record<string, number> = {};
    const right: Record<string, number> = {};
    let offset = 0;
    for (const id of pin.left ?? []) {
      left[id] = offset;
      offset += pinWidth(id);
    }
    offset = 0;
    for (const id of [...(pin.right ?? [])].reverse()) {
      right[id] = offset;
      offset += pinWidth(id);
    }
    return { left, right };
  });

  // â”€â”€â”€ Rows â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const rowIdOf = (row: T, index: number): string => {
    const id = (row as TableDataRow).id;
    return id !== undefined && id !== null && id !== "" ? String(id) : String(index);
  };

  const entries = createMemo<Entry<T>[]>(() =>
    (props.data ?? []).map((row, index) => ({
      id: rowIdOf(row, index),
      index,
      row: row as TableDataRow & T,
    })),
  );

  /** Rows after the filter field and the column filters. */
  const filteredEntries = createMemo(() => {
    let list = entries();
    const q = search().toLowerCase().trim();
    if (q) {
      list = list.filter((e) =>
        Object.values(e.row as AnyData).some((val) =>
          String(val ?? "")
            .toLowerCase()
            .includes(q),
        ),
      );
    }
    for (const filter of columnFilters()) {
      const value = (filter.value ?? "").toLowerCase();
      if (!filter.column || !value) continue;
      const col = findColumn(filter.column);
      const field = col ? colField(col) : filter.column;
      list = list.filter((e) =>
        textOf(getNestedValue(e.row as AnyData, field))
          .toLowerCase()
          .includes(value),
      );
    }
    return list;
  });

  /** Rows sorted by every sort key in priority order. */
  const sortedEntries = createMemo(() => {
    const all = filteredEntries();
    const specs = sorting()
      .filter((s) => !!s.column)
      .map((s) => {
        const col = findColumn(s.column ?? "");
        return { field: col ? colField(col) : (s.column ?? ""), desc: !!s.descending };
      });
    if (specs.length === 0) return all;
    return [...all].sort((a, b) => {
      for (const { field, desc } of specs) {
        const valA = getNestedValue(a.row as AnyData, field);
        const valB = getNestedValue(b.row as AnyData, field);
        const cmp = compareValues(valA, valB);
        if (cmp === 0) continue;
        // Nulls sort last whatever the direction.
        if (valA === undefined || valA === null || valB === undefined || valB === null) return cmp;
        return desc ? -cmp : cmp;
      }
      return 0;
    });
  });

  // â”€â”€â”€ Grouping: one level per `grouping` id, nested by depth â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // A collapsed group keeps its header (with its full row count) and hides its rows and sub-groups.
  function groupEntries(
    list: Entry<T>[],
    groupCols: string[],
    collapsed: string[],
    depth = 0,
    parentPath = "",
  ): Item<T>[] {
    const colKey = groupCols[depth];
    if (colKey === undefined || list.length === 0) {
      return list.map((entry): Item<T> => ({ kind: "row", entry }));
    }
    const col = findColumn(colKey);
    const field = col ? colField(col) : colKey;
    const groupMap = new Map<string, Entry<T>[]>();
    for (const entry of list) {
      const val = textOf(getNestedValue(entry.row as AnyData, field));
      const bucket = groupMap.get(val);
      if (bucket) bucket.push(entry);
      else groupMap.set(val, [entry]);
    }
    const result: Item<T>[] = [];
    for (const [val, subEntries] of groupMap) {
      const groupId = `group-${parentPath}${colKey}-${val}`;
      result.push({
        kind: "group",
        group: { columnId: colKey, value: val, depth, count: subEntries.length },
        depth,
        members: subEntries.map((e) => e.row),
      });
      if (!collapsed.includes(val)) {
        result.push(...groupEntries(subEntries, groupCols, collapsed, depth + 1, `${groupId}/`));
      }
    }
    return result;
  }

  const groupedItems = createMemo<Item<T>[]>(() => {
    const sorted = sortedEntries();
    const grp = props.grouping ?? [];
    if (grp.length === 0) return sorted.map((entry): Item<T> => ({ kind: "row", entry }));
    return groupEntries(sorted, grp, collapsedGroups());
  });

  // â”€â”€â”€ Row pinning â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const pinnedItems = createMemo<Item<T>[]>(() => {
    const items = groupedItems();
    const pin = rowPinning();
    if ((!pin.top || pin.top.length === 0) && (!pin.bottom || pin.bottom.length === 0)) {
      return items;
    }
    const topItems: Item<T>[] = [];
    const midItems: Item<T>[] = [];
    const botItems: Item<T>[] = [];
    for (const item of items) {
      if (isRowItem(item)) {
        if (pin.top?.includes(item.entry.id)) topItems.push(item);
        else if (pin.bottom?.includes(item.entry.id)) botItems.push(item);
        else midItems.push(item);
      } else {
        midItems.push(item);
      }
    }
    return [...topItems, ...midItems, ...botItems];
  });

  // â”€â”€â”€ Pagination: a page size of 0 (or unset) shows every row â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const paginatedItems = createMemo<Item<T>[]>(() => {
    const items = pinnedItems();
    const pag = pagination();
    const pageSize = pag?.pageSize ?? 0;
    if (!pag || pageSize <= 0) return items;
    const rowItems = items.filter(isRowItem);
    const lastPage = Math.max(0, Math.ceil(rowItems.length / pageSize) - 1);
    const pageIndex = Math.min(Math.max(0, pag.pageIndex ?? 0), lastPage);
    const pageRows = rowItems.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
    if ((props.grouping ?? []).length > 0) {
      const pageObjects = new Set<TableDataRow & T>(pageRows.map((i) => i.entry.row));
      return items.filter((item) =>
        item.kind === "group"
          ? item.members.some((r) => pageObjects.has(r))
          : pageObjects.has(item.entry.row),
      );
    }
    return pageRows;
  });

  /** Row ids in the order they are on the page, for shift-click ranges. */
  const pageRowIds = (): string[] =>
    paginatedItems()
      .filter(isRowItem)
      .map((i) => i.entry.id);

  /** Every drawn item in display order, for the `rows` slot: the paged rows and group headers, not virtualized. */
  const visibleRows = createMemo<TableVisibleRow<T>[]>(() =>
    paginatedItems().map((item): TableVisibleRow<T> =>
      item.kind === "row"
        ? {
            kind: "row",
            id: item.entry.id,
            index: item.entry.index,
            depth: item.entry.row.depth ?? 0,
            row: item.entry.row as T,
          }
        : {
            kind: "group",
            depth: item.depth,
            collapsed: collapsedGroups().includes(item.group.value ?? ""),
            group: item.group,
          },
    ),
  );

  // â”€â”€â”€ Virtualization â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [scrollTop, setScrollTop] = createSignal(0);

  const virtualizedView = createMemo(() => {
    const items = paginatedItems();
    if (!props.virtualize) return { items, padTop: 0, padBottom: 0, startIndex: 0 };
    const rowH = DEFAULT_ROW_HEIGHT;
    const containerHeight = containerRef?.clientHeight || 400;
    const totalCount = items.length;
    const startIndex = Math.max(0, Math.floor(scrollTop() / rowH) - DEFAULT_OVERSCAN);
    const visibleCount = Math.ceil(containerHeight / rowH) + DEFAULT_OVERSCAN * 2;
    const endIndex = Math.min(totalCount, startIndex + visibleCount);
    return {
      items: items.slice(startIndex, endIndex),
      padTop: startIndex * rowH,
      padBottom: Math.max(0, (totalCount - endIndex) * rowH),
      startIndex,
    };
  });

  createEffect(
    () => (props.virtualize ? virtualizedView() : undefined),
    (view) => {
      if (!view) return;
      if (view.items.length === 0) props.onVisibleRangeChanged?.(0, -1);
      else props.onVisibleRangeChanged?.(view.startIndex, view.startIndex + view.items.length - 1);
    },
  );

  // The drawn width of each column, by column id, read from the header cells. The web table lays its columns out
  // itself, so these are measured; a column not measured yet falls back to its declared width.
  const [measuredWidths, setMeasuredWidths] = createSignal<Record<string, number>>({});
  const measureColumns = () => {
    if (!tableElementRef) return;
    const next: Record<string, number> = {};
    tableElementRef.querySelectorAll<HTMLElement>("thead th[data-col-id]").forEach((th) => {
      next[th.dataset["colId"] ?? ""] = th.offsetWidth;
    });
    setMeasuredWidths(next);
  };
  createEffect(
    () => orderedColumnIds().join("\u0000") + "|" + hiddenColumns().join("\u0000"),
    () => queueMicrotask(measureColumns),
  );

  // The `rows` slot's `columnWidths`: the width of each visible column, in display order (Slint's readout).
  const columnWidths = createMemo((): number[] => {
    const measured = measuredWidths();
    return visibleColumns().map(
      (col) =>
        measured[colId(col)] ?? (col.width && col.width > 0 ? col.width : DEFAULT_COLUMN_WIDTH),
    );
  });

  // Unconditional on purpose. Solid's server onSettled only reserves a hydration child id
  // (it never runs the callback), and the client onSettled also reserves one. Calling it
  // only on the client desyncs ids and causes "Hydration key miss" after the table root.
  onSettled(() => {
    measureColumns();
    const observer = new ResizeObserver(measureColumns);
    if (tableElementRef) observer.observe(tableElementRef);

    const scrollEl = props.virtualize ? containerRef : undefined;
    const handleScroll = () => {
      if (scrollEl) setScrollTop(scrollEl.scrollTop);
    };
    scrollEl?.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      observer.disconnect();
      scrollEl?.removeEventListener("scroll", handleScroll);
    };
  });

  // â”€â”€â”€ Sorting, selection, search, filters â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // A click on a group header collapses or expands that group (its value is the key), and reports the new list.
  const toggleGroup = (value: string) => {
    const current = collapsedGroups();
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    setCollapsedGroupsState(next);
    props.onUpdateCollapsedGroups?.(next);
  };

  const setSorting = (next: TableSort[]) => {
    setSortingState(next);
    props.onUpdateSorting?.(next);
  };

  /** Header click: none â†’ ascending â†’ descending â†’ none. Shift adds or advances a key. */
  const toggleSort = (id: string, multi: boolean) => {
    const current = sorting();
    const existing = current.find((s) => s.column === id);
    let next: TableSort[];
    if (!existing) {
      const item: TableSort = { column: id, descending: false };
      next = multi ? [...current, item] : [item];
    } else if (!existing.descending) {
      const item: TableSort = { column: id, descending: true };
      next = multi ? current.map((s) => (s.column === id ? item : s)) : [item];
    } else {
      next = multi ? current.filter((s) => s.column !== id) : [];
    }
    setSorting(next);
  };

  const setSelection = (ids: string[]) => {
    setSelectedState(ids);
    props.onUpdateSelected?.(ids);
  };

  /** Ids of the rows under a tree row: the following rows with a greater depth. */
  const descendantIds = (entry: Entry<T>): string[] => {
    const all = entries();
    const depth = entry.row.depth ?? 0;
    const ids: string[] = [];
    for (let i = entry.index + 1; i < all.length; i++) {
      const next = all[i];
      if (!next || (next.row.depth ?? 0) <= depth) break;
      ids.push(next.id);
    }
    return ids;
  };

  const pickRow = (
    entry: Entry<T>,
    e: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean },
  ) => {
    if (entry.row.disabled) return;
    const shift = e.shiftKey;
    const ctrl = e.ctrlKey || e.metaKey;
    props.onSelect?.(entry.id, shift, ctrl);

    const current = selected();
    const family = [entry.id, ...descendantIds(entry)];
    let next: string[];
    if (shift && anchorRowId !== null) {
      const ids = pageRowIds();
      const from = ids.indexOf(anchorRowId);
      const to = ids.indexOf(entry.id);
      const range =
        from === -1 || to === -1 ? family : ids.slice(Math.min(from, to), Math.max(from, to) + 1);
      next = ctrl ? [...new Set([...current, ...range])] : range;
    } else if (ctrl) {
      next = current.includes(entry.id)
        ? current.filter((id) => !family.includes(id))
        : [...new Set([...current, ...family])];
    } else {
      next = family;
    }
    anchorRowId = entry.id;
    setSelection(next);
  };

  const setSearch = (value: string) => {
    setSearchState(value);
    props.onUpdateSearch?.(value);
  };

  const setColumnFilter = (column: string, value: string) => {
    const rest = columnFilters().filter((f) => f.column !== column);
    const next = value ? [...rest, { column, value }] : rest;
    setColumnFiltersState(next);
    props.onUpdateColumnFilters?.(next);
  };

  // â”€â”€â”€ Visibility, pinning, order, sizing, pagination â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const setColumnVisibility = (id: string, visible: boolean) => {
    if (findColumn(id)?.hideable === false) return;
    const hidden = new Set(hiddenColumns());
    if (visible) hidden.delete(id);
    else hidden.add(id);
    const next = [...hidden];
    setHiddenColumnsState(next);
    props.onUpdateColumnVisibility?.(next);
  };

  const setColumnPinning = (pinning: TableColumnPinning) => {
    const pinnable = (ids?: string[]) =>
      (ids ?? []).filter((id) => findColumn(id)?.pinnable !== false);
    const next: TableColumnPinning = {
      left: pinnable(pinning.left),
      right: pinnable(pinning.right),
    };
    setColumnPinningState(next);
    props.onUpdateColumnPinning?.(next);
  };

  const setRowPinning = (pinning: TableRowPinning) => {
    setRowPinningState(pinning);
    props.onUpdateRowPinning?.(pinning);
  };

  const setColumnOrder = (order: string[]) => {
    setColumnOrderState(order);
    props.onUpdateColumnOrder?.(order);
  };

  const setPagination = (next: TablePagination | undefined) => {
    setPaginationState(next);
    props.onUpdatePagination?.(next ?? { pageIndex: 0, pageSize: 0 });
  };

  // â”€â”€â”€ Editing â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const editingCell = (): TableEditingCellState => {
    const ref = editingCellRef();
    return ref.rowId ? { rowId: ref.rowId, columnId: ref.columnId ?? "" } : null;
  };

  const setEditingCell = (cell: TableEditingCellState) => {
    const ref: TableCellRef = cell
      ? { rowId: cell.rowId, columnId: cell.columnId }
      : { rowId: "", columnId: "" };
    setEditingCellRefState(ref);
    props.onUpdateEditingCell?.(ref);
  };

  const setCellEditing = (rowId: string, columnId: string, editing: boolean) => {
    if (!props.editing) return;
    setEditingCell(editing ? { rowId, columnId } : null);
  };

  const commitEdit = (rowId: string, columnId: string, text: string) => {
    props.onCellEdited?.(rowId, columnId, text);
    setCellEditing(rowId, columnId, false);
  };

  // â”€â”€â”€ Column resizing â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const startResize = (e: PointerEvent, col: TableColumn) => {
    e.preventDefault();
    e.stopPropagation();
    const id = colId(col);
    const startX = e.clientX;
    const thElement = (e.target as HTMLElement).closest("th");
    const initialWidth =
      col.width && col.width > 0 ? col.width : (thElement?.offsetWidth ?? DEFAULT_COLUMN_WIDTH);
    const min = col.minWidth && col.minWidth > 0 ? col.minWidth : MIN_COLUMN_WIDTH;
    const max = col.maxWidth && col.maxWidth > 0 ? col.maxWidth : MAX_COLUMN_WIDTH;
    setResizingColId(id);

    const onPointerMove = (moveEv: PointerEvent) => {
      const width = Math.max(min, Math.min(max, initialWidth + (moveEv.clientX - startX)));
      props.onColumnResized?.(id, width);
    };
    const onPointerUp = () => {
      setResizingColId(null);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  // â”€â”€â”€ Export â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const exportColumns = (options?: TableExportOptions) =>
    visibleColumns().filter((col) => {
      if (options?.columns && options.columns.length > 0)
        return options.columns.includes(colId(col));
      return true;
    });

  const exportRows = (options?: TableExportOptions): T[] => {
    const ids = new Set(selected());
    return sortedEntries()
      .filter((e) => !options?.selectedOnly || ids.has(e.id))
      .map((e) => e.row as T);
  };

  const download = (content: string, type: string, filename: string, ext: string) => {
    if (isServer) return;
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(ext) ? filename : `${filename}${ext}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportToCsv = (options?: TableExportOptions): string => {
    const cols = exportColumns(options);
    const escapeCsv = (val: unknown): string => {
      const str = textOf(val);
      if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const lines: string[] = [cols.map((c) => escapeCsv(c.header ?? colId(c))).join(",")];
    for (const row of exportRows(options)) {
      lines.push(cols.map((c) => escapeCsv(getNestedValue(row as AnyData, colField(c)))).join(","));
    }
    const content = lines.join("\r\n");
    if (options?.filename) {
      download(content, "text/csv;charset=utf-8;", options.filename, ".csv");
    }
    return content;
  };

  const exportToJson = (options?: TableExportOptions): string => {
    const cols = exportColumns(options);
    const jsonArray = exportRows(options).map((row) => {
      const obj: Record<string, unknown> = {};
      for (const col of cols) {
        obj[colId(col)] = getNestedValue(row as AnyData, colField(col));
      }
      return obj;
    });
    const content = JSON.stringify(jsonArray, null, 2);
    if (options?.filename) {
      download(content, "application/json;charset=utf-8;", options.filename, ".json");
    }
    return content;
  };

  /** The toolbar buttons. The caller gets `onExportRequested`; without it the table downloads the file. */
  const requestExport = (format: "csv" | "json") => {
    const filename = props.exportFilename ?? "export";
    if (props.onExportRequested) {
      props.onExportRequested(format, filename);
      return;
    }
    if (format === "csv") exportToCsv({ filename });
    else exportToJson({ filename });
  };

  // â”€â”€â”€ Footer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const footerValue = (col: TableColumn): string => {
    if (col.footer) return col.footer;
    const kind = col.aggregation ?? "none";
    if (kind === "none") return "";
    const values = filteredEntries().map((e) => getNestedValue(e.row as AnyData, colField(col)));
    return aggregate(kind, values);
  };

  // â”€â”€â”€ Imperative API â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const tableApi: TableApi<T> = {
    get tableRef() {
      return tableElementRef;
    },
    getFilteredRows: () => filteredEntries().map((e) => e.row as T),
    getSortedRows: () => sortedEntries().map((e) => e.row as T),
    getSelectedRows: () => {
      const ids = new Set(selected());
      return entries()
        .filter((e) => ids.has(e.id))
        .map((e) => e.row as T);
    },
    getColumns: () => columns(),
    getVisibleColumns: () => visibleColumns(),
    getColumn: (id: string) => findColumn(id),
    toggleAllRowsSelected: (value?: boolean) => {
      const selectable = filteredEntries().filter((e) => !e.row.disabled);
      const all = selectable.length > 0 && selectable.every((e) => selected().includes(e.id));
      const target = value !== undefined ? value : !all;
      setSelection(target ? selectable.map((e) => e.id) : []);
    },
    setSearch,
    setSorting,
    setColumnFilter,
    setColumnVisibility,
    setColumnPinning,
    setRowPinning,
    setColumnOrder,
    setColumnSizing: (column: string, width: number) => props.onColumnResized?.(column, width),
    setPagination,
    setPageIndex: (pageIndex: number) => {
      const cur = pagination() ?? { pageIndex: 0, pageSize: 0 };
      setPagination({ ...cur, pageIndex });
    },
    setPageSize: (pageSize: number) => {
      const cur = pagination() ?? { pageIndex: 0, pageSize: 0 };
      setPagination({ ...cur, pageSize });
    },
    exportToCsv,
    exportToJson,
    getFacetedUniqueValues: (columnId: string) => {
      const col = findColumn(columnId);
      const field = col ? colField(col) : columnId;
      const map = new Map<unknown, number>();
      for (const e of filteredEntries()) {
        const val = getNestedValue(e.row as AnyData, field);
        map.set(val, (map.get(val) || 0) + 1);
      }
      return map;
    },
    getFacetedMinMaxValues: (columnId: string) => {
      const col = findColumn(columnId);
      const field = col ? colField(col) : columnId;
      const nums = numbersOf(filteredEntries().map((e) => getNestedValue(e.row as AnyData, field)));
      return nums.length > 0
        ? ([Math.min(...nums), Math.max(...nums)] as [number, number])
        : undefined;
    },
    setEditingCell,
    getEditingCell: () => editingCell(),
    selectRow: (id: string, options?: { shift?: boolean; ctrl?: boolean }) => {
      const entry = entries().find((e) => e.id === id);
      if (!entry) return;
      pickRow(entry, {
        shiftKey: options?.shift ?? false,
        ctrlKey: options?.ctrl ?? false,
        metaKey: false,
      });
    },
    toggleExpand: (id: string) => props.onExpandToggled?.(id),
    getState: () => ({
      sorting: sorting(),
      search: search(),
      selected: selected(),
      columnFilters: columnFilters(),
      columnVisibility: Object.fromEntries(hiddenColumns().map((id) => [id, false])),
      columnPinning: {
        left: columnPinning().left ?? [],
        right: columnPinning().right ?? [],
      },
      rowPinning: { top: rowPinning().top ?? [], bottom: rowPinning().bottom ?? [] },
      columnOrder: columnOrder(),
      pagination: paginationState(),
      editingCell: editingCell(),
    }),
  };

  if (typeof props.onApi === "function") {
    props.onApi(tableApi);
  }

  // â”€â”€â”€ Theme â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const stickyVariant = (): boolean | "header" | "footer" => {
    switch (props.sticky) {
      case "header":
        return "header";
      case "footer":
        return "footer";
      case "both":
        return true;
      default:
        return false;
    }
  };

  const { Tag, classes, rest, slots, theme } = RLTableTheme.setup(props, {
    as: "div",
    omit: OMIT_KEYS,
    slots: [
      "toolbarSlot",
      "captionSlot",
      "bodyTopSlot",
      "bodyBottomSlot",
      "emptySlot",
      "loadingSlot",
      "rowsSlot",
      "footerSlot",
    ] as const,
    variants: () => ({
      externalScroll: false,
      pinned: false,
      loadingBar: props.loading,
      sticky: stickyVariant(),
    }),
  });

  const hasFooter = createMemo(
    () =>
      !!slots.footerSlot() ||
      visibleColumns().some((c) => !!c.footer || (!!c.aggregation && c.aggregation !== "none")),
  );

  const showToolbar = createMemo(
    () =>
      props.searchable || props.exportable || props.columnVisibilityMenu || !!slots.toolbarSlot(),
  );

  const columnMenuItems = createMemo<MenuItem[]>(() =>
    columns()
      .filter((col) => col.hideable !== false)
      .map((col) => {
        const id = colId(col);
        return {
          id,
          label: capitalize(col.header ?? id),
          kind: "checkbox" as const,
          checked: (hiddenColumns().includes(id) ? "unchecked" : "checked") as CheckState,
          onUpdateChecked: (checked: CheckState) => setColumnVisibility(id, checked === "checked"),
        };
      }),
  );

  const colWidth = (col: TableColumn) =>
    col.width && col.width > 0 ? `${col.width}px` : undefined;
  const colMinWidth = (col: TableColumn) =>
    col.minWidth && col.minWidth > 0 ? `${col.minWidth}px` : undefined;
  const colMaxWidth = (col: TableColumn) =>
    col.maxWidth && col.maxWidth > 0 ? `${col.maxWidth}px` : undefined;
  const pinLeft = (id: string) =>
    id in columnOffsets().left ? `${columnOffsets().left[id]}px` : undefined;
  const pinRight = (id: string) =>
    id in columnOffsets().left || !(id in columnOffsets().right)
      ? undefined
      : `${columnOffsets().right[id]}px`;
  const isPinned = (id: string) => id in columnOffsets().left || id in columnOffsets().right;

  // Drop position is a state on the row or header cell, and a line element carries it too.
  const dropAttrs = (pos?: string) => ({
    "data-drop-top": pos === "top" ? "" : undefined,
    "data-drop-bottom": pos === "bottom" ? "" : undefined,
    "data-drop-left": pos === "left" ? "" : undefined,
    "data-drop-right": pos === "right" ? "" : undefined,
  });

  /** A dragged row can drop here: any row with `rowReordering`, else a row with `dropTarget`. */
  const rowCanDrop = (entry: Entry<T>) =>
    draggedRowId() !== null &&
    draggedRowId() !== entry.id &&
    (!!props.rowReordering || !!entry.row.dropTarget);

  const startRowDrag = (id: string, e: DragEvent) => {
    setDraggedRowId(id);
    e.dataTransfer?.setData("text/plain", id);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
    props.onRowDragStarted?.(id);
  };

  const bodyColSpan = () =>
    Math.max(1, visibleColumns().length + (props.rowMenu ? 1 : 0) + (props.rowReordering ? 1 : 0));

  const pointerInTable = (el: Element) => {
    const rect = el.getBoundingClientRect();
    const tableRect = tableElementRef?.getBoundingClientRect();
    return {
      x: rect.left - (tableRect?.left ?? 0),
      y: rect.bottom - (tableRect?.top ?? 0),
    };
  };

  const tableOffset = (clientX: number, clientY: number) => {
    const rect = tableElementRef?.getBoundingClientRect();
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) };
  };

  const renderEditor = (entry: Entry<T>, id: string, value: unknown) => (
    <input
      type="text"
      class={classes().search}
      data-slot="editor"
      aria-label={`${uiT("table.edit")} ${id}`}
      value={textOf(value)}
      ref={(el: HTMLInputElement) => queueMicrotask(() => el.focus())}
      onClick={(e: MouseEvent) => e.stopPropagation()}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitEdit(entry.id, id, (e.currentTarget as HTMLInputElement).value);
        } else if (e.key === "Escape") {
          e.preventDefault();
          setCellEditing(entry.id, id, false);
        }
      }}
      onBlur={() => {
        if (editingCell()?.rowId === entry.id && editingCell()?.columnId === id) {
          setCellEditing(entry.id, id, false);
        }
      }}
    />
  );

  const renderCell = (entry: Entry<T>, col: TableColumn, first: boolean) => {
    const id = colId(col);
    const value = getNestedValue(entry.row as AnyData, colField(col));
    const isEditing = () => editingCell()?.rowId === entry.id && editingCell()?.columnId === id;

    let content: JSX.Element;
    if (isEditing()) {
      content = renderEditor(entry, id, value);
    } else {
      content = (
        <Show when={value !== undefined && value !== null} fallback="â€”">
          <span class={classes().cellText}>{textOf(value)}</span>
        </Show>
      );
    }

    return (
      <div
        class={classes().cell}
        style={{
          "--rl-cell-indent": first ? `${(entry.row.depth ?? 0) * TREE_STEP_REM}rem` : undefined,
        }}
      >
        <Show when={first && entry.row.expandable}>
          <RLButton
            type="button"
            variant="ghost"
            color="neutral"
            class={classes().actionsTrigger}
            aria-label={entry.row.expanded ? uiT("table.collapse") : uiT("table.expand")}
            aria-expanded={entry.row.expanded ? "true" : "false"}
            onClick={(e: MouseEvent) => {
              e.stopPropagation();
              props.onExpandToggled?.(entry.id);
            }}
          >
            <RLIcon
              name={entry.row.expanded ? "chevron-down" : "chevron-right"}
              class={classes().actionsIcon}
            />
          </RLButton>
        </Show>
        <Show when={first && entry.row.icon}>
          <RLIcon
            name={entry.row.icon ?? ""}
            class={classes().reorderIcon}
            {...(entry.row.iconColor ? { style: { color: entry.row.iconColor } } : {})}
          />
        </Show>
        {content}
      </div>
    );
  };

  const renderRowMenu = (entry: Entry<T>) => {
    const triggerClass = classes().actionsTrigger;
    const openRequest = (e: MouseEvent) => {
      e.stopPropagation();
      const at = pointerInTable(e.currentTarget as Element);
      props.onRowMenuRequested?.(entry.id, at.x, at.y);
    };
    const actions = entry.row.actions ?? [];
    if (actions.length === 0) {
      return (
        <RLButton
          type="button"
          variant="ghost"
          color="neutral"
          class={triggerClass}
          data-slot="trigger"
          aria-label={uiT("table.moreActions")}
          onClick={openRequest}
        >
          <RLIcon name="ellipsis-vertical" class={classes().actionsIcon} />
        </RLButton>
      );
    }
    const items: MenuItem[] = actions.map((action) => ({
      id: action.id,
      label: action.label,
      icon: action.icon || undefined,
      disabled: action.disabled,
      color: action.destructive ? "error" : undefined,
      onSelect: () => props.onRowActionSelected?.(entry.id, action.id ?? ""),
    }));
    let anchor: HTMLSpanElement | undefined;
    return (
      <span ref={(el) => (anchor = el)} class={classes().actionsAnchor}>
        <RLDropdownMenu
          aria-label={uiT("table.rowActions")}
          items={items}
          body={{ align: "end" }}
          onUpdateOpen={(open) => {
            if (!open || !anchor) return;
            const at = pointerInTable(anchor);
            props.onRowMenuRequested?.(entry.id, at.x, at.y);
          }}
        />
      </span>
    );
  };

  const renderBodyCells = (entry: Entry<T>) => (
    <>
      <Show when={props.rowReordering}>
        <td class={classes().td} data-slot="td" data-col-id="reorder">
          <div class={classes().reorderCell}>
            <span
              class={classes().dragHandle}
              data-slot="drag-handle"
              draggable="true"
              onDragStart={(e: DragEvent) => startRowDrag(entry.id, e)}
              onDragEnd={() => {
                setDraggedRowId(null);
                setDropTargetRow(null);
              }}
            >
              <RLIcon name="grip-vertical" class={classes().reorderIcon} />
            </span>
          </div>
        </td>
      </Show>
      <For each={visibleColumns()}>
        {(col, i) => {
          const id = colId(col);
          const span = () => entry.row.spans?.find((s) => s.columnId === id);
          const rowDropPos = () =>
            dropTargetRow()?.id === entry.id && rowCanDrop(entry)
              ? dropTargetRow()?.position
              : undefined;
          return (
            <td
              class={cls(classes().td, isPinned(id) ? classes().pinnedCell : "", col.cellClass)}
              style={{
                "--rl-col-width": colWidth(col),
                "--rl-col-min-width": colMinWidth(col),
                "--rl-col-max-width": colMaxWidth(col),
                "--rl-pin-left": pinLeft(id),
                "--rl-pin-right": pinRight(id),
                "--rl-col-align": col.align,
              }}
              colspan={span()?.colspan}
              rowspan={span()?.rowspan}
              data-slot="td"
              data-col-id={id}
              onDblClick={() => setCellEditing(entry.id, id, true)}
            >
              {renderCell(entry, col, i() === 0)}
              <Show when={i() === 0 ? rowDropPos() : undefined}>
                {(pos) => (
                  <span
                    class={classes().line}
                    data-slot="line"
                    aria-hidden="true"
                    {...dropAttrs(pos())}
                  />
                )}
              </Show>
            </td>
          );
        }}
      </For>
      <Show when={props.rowMenu}>
        <td class={classes().td} data-slot="td" data-col-id="actions">
          <div class={classes().actionsCell}>{renderRowMenu(entry)}</div>
        </td>
      </Show>
    </>
  );

  const renderFooterCell = (col: TableColumn) => {
    const id = colId(col);
    const value = footerValue(col);
    const footerRender = slots.footerSlot();
    const content =
      typeof footerRender === "function"
        ? footerRender({ columnId: id, value, column: col } satisfies TableFooterContext)
        : value;
    return (
      <td
        class={cls(classes().td, isPinned(id) ? classes().pinnedCell : "")}
        style={{ "--rl-pin-left": pinLeft(id), "--rl-pin-right": pinRight(id) }}
        data-slot="td"
        data-col-id={id}
      >
        {content}
      </td>
    );
  };

  return (
    <Tag class={classes().root} data-slot="root" data-theme={theme()} {...rest}>
      <Show when={showToolbar()}>
        <div class={classes().toolbar} data-slot="toolbar">
          <Show when={props.searchable}>
            <RLInput
              type="search"
              placeholder={props.searchPlaceholder ?? uiT("table.searchPlaceholder")}
              leadingIcon="search"
              class={classes().search}
              value={search()}
              onInput={(e) => setSearch(e.currentTarget.value)}
            />
          </Show>

          {renderSlot(slots.toolbarSlot(), { table: tableApi })}

          <div class={classes().toolbarActions}>
            <Show when={props.exportable}>
              <RLButton
                type="button"
                variant="ghost"
                color="neutral"
                size="sm"
                data-slot="export-csv"
                onClick={() => requestExport("csv")}
              >
                {uiT("table.exportCsv")}
              </RLButton>
              <RLButton
                type="button"
                variant="ghost"
                color="neutral"
                size="sm"
                data-slot="export-json"
                onClick={() => requestExport("json")}
              >
                {uiT("table.exportJson")}
              </RLButton>
            </Show>
            <Show when={props.columnVisibilityMenu}>
              <RLDropdownMenu
                label={uiT("table.columns")}
                icon="columns"
                items={columnMenuItems()}
                body={{ align: "end" }}
                size="sm"
              />
            </Show>
          </div>
        </div>
      </Show>

      <div
        ref={(el) => (containerRef = el)}
        class={props.virtualize ? classes().virtualScroller : classes().scroller}
      >
        <table ref={(el) => (tableElementRef = el)} class={classes().base} data-slot="base">
          <colgroup>
            <Show when={props.rowReordering}>
              <col style={{ "--rl-col-width": "36px" }} />
            </Show>
            <For each={visibleColumns()}>
              {(col) => {
                const id = colId(col);
                return (
                  <col
                    data-col-id={id}
                    class={classes().col}
                    style={{
                      "--rl-col-width": colWidth(col),
                      "--rl-col-min-width": colMinWidth(col),
                      "--rl-col-max-width": colMaxWidth(col),
                      "--rl-pin-left": pinLeft(id),
                      "--rl-pin-right": pinRight(id),
                    }}
                  />
                );
              }}
            </For>
            <Show when={props.rowMenu}>
              <col style={{ "--rl-col-width": "80px" }} />
            </Show>
          </colgroup>

          <Show when={props.caption || slots.captionSlot()}>
            <caption class={classes().caption} data-slot="caption">
              <Show when={slots.captionSlot()} fallback={props.caption}>
                {renderSlot(slots.captionSlot(), { table: tableApi })}
              </Show>
            </caption>
          </Show>

          {/* â”€â”€ thead â”€â”€ */}
          <Show when={visibleColumns().length > 0}>
            <thead class={classes().thead} data-slot="thead">
              <tr class={classes().tr} data-slot="tr">
                <Show when={props.rowReordering}>
                  <th scope="col" class={classes().th} data-slot="th" />
                </Show>
                <For each={visibleColumns()}>
                  {(col) => {
                    const id = colId(col);
                    const sortEntry = () => sorting().find((s) => s.column === id);
                    const sortDir = () => {
                      const s = sortEntry();
                      return s ? (s.descending ? "desc" : "asc") : "none";
                    };
                    const dropPosition = () =>
                      dropTargetCol()?.id === id && draggedColId() !== id
                        ? dropTargetCol()?.position
                        : undefined;
                    const label = () => col.header ?? capitalize(id);

                    return (
                      <th
                        scope="col"
                        aria-sort={
                          sortDir() === "none"
                            ? undefined
                            : sortDir() === "asc"
                              ? "ascending"
                              : "descending"
                        }
                        class={cls(
                          classes().th,
                          isPinned(id) ? classes().pinnedCell : "",
                          col.headerClass,
                        )}
                        style={{
                          "--rl-col-width": colWidth(col),
                          "--rl-col-min-width": colMinWidth(col),
                          "--rl-col-max-width": colMaxWidth(col),
                          "--rl-pin-left": pinLeft(id),
                          "--rl-pin-right": pinRight(id),
                          "--rl-col-align": col.align,
                        }}
                        data-col-id={id}
                        data-slot="th"
                        {...dropAttrs(dropPosition())}
                        onDragOver={(e) => {
                          if (!props.columnReordering || !draggedColId()) return;
                          e.preventDefault();
                          const th = e.currentTarget as HTMLElement;
                          const rect = th.getBoundingClientRect();
                          const pos = e.clientX < rect.left + rect.width / 2 ? "left" : "right";
                          const cur = dropTargetCol();
                          if (!cur || cur.id !== id || cur.position !== pos) {
                            setDropTargetCol({ id, position: pos });
                          }
                        }}
                        onDragLeave={() => {
                          if (dropTargetCol()?.id === id) setDropTargetCol(null);
                        }}
                        onDrop={(e) => {
                          const sourceId = draggedColId();
                          if (!props.columnReordering || !sourceId) return;
                          e.preventDefault();
                          const target = dropTargetCol();
                          setDraggedColId(null);
                          setDropTargetCol(null);
                          if (!target || sourceId === target.id) return;
                          const ids = orderedColumnIds();
                          const fromIdx = ids.indexOf(sourceId);
                          const toIdx = ids.indexOf(target.id);
                          if (fromIdx === -1 || toIdx === -1) return;
                          let dest = toIdx + (target.position === "right" ? 1 : 0);
                          if (fromIdx < dest) dest -= 1;
                          const next = [...ids];
                          next.splice(fromIdx, 1);
                          next.splice(dest, 0, sourceId);
                          setColumnOrder(next);
                        }}
                      >
                        <div class={classes().headerContent}>
                          <Show when={props.columnReordering}>
                            <span
                              class={classes().dragHandle}
                              data-slot="drag-handle"
                              draggable="true"
                              onDragStart={(e) => {
                                setDraggedColId(id);
                                e.dataTransfer?.setData("text/plain", id);
                                if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
                              }}
                              onDragEnd={() => {
                                setDraggedColId(null);
                                setDropTargetCol(null);
                              }}
                            >
                              <RLIcon name="grip-vertical" class={classes().dragHandleIcon} />
                            </span>
                          </Show>

                          <div class={classes().headerText}>
                            <Show when={col.sortable} fallback={<span>{label()}</span>}>
                              <RLButton
                                type="button"
                                variant="ghost"
                                color="neutral"
                                class={classes().sortButton}
                                aria-label={`${uiT("table.sortBy")} ${label()}`}
                                onClick={(e: MouseEvent) => toggleSort(id, e.shiftKey)}
                              >
                                <span>{label()}</span>
                                <RLIcon
                                  name={
                                    sortDir() === "asc"
                                      ? "arrow-up-narrow-wide"
                                      : sortDir() === "desc"
                                        ? "arrow-down-wide-narrow"
                                        : "arrow-up-down"
                                  }
                                  class={
                                    sortDir() === "none"
                                      ? classes().sortIcon
                                      : classes().sortIconActive
                                  }
                                />
                              </RLButton>
                            </Show>
                          </div>
                        </div>

                        <Show when={dropPosition() === "left" || dropPosition() === "right"}>
                          <span
                            class={classes().line}
                            data-slot="line"
                            aria-hidden="true"
                            {...dropAttrs(dropPosition())}
                          />
                        </Show>

                        {/* Column Resizer Handle */}
                        <Show when={props.columnResizing}>
                          <div
                            class={classes().resizer}
                            data-slot="resizer"
                            role="separator"
                            aria-orientation="vertical"
                            aria-label={uiT("table.resizeColumn")}
                            data-resizing={resizingColId() === id ? "" : undefined}
                            onPointerDown={(e) => startResize(e, col)}
                          />
                        </Show>
                      </th>
                    );
                  }}
                </For>
                <Show when={props.rowMenu}>
                  <th scope="col" class={classes().th} data-slot="th" data-col-id="actions" />
                </Show>
              </tr>
              <Show when={props.loading}>
                <tr aria-hidden="true">
                  <td
                    colspan={bodyColSpan()}
                    class={classes().padRow}
                    style={{ "--rl-pad": "0px" }}
                  >
                    <span class={classes().loadingLine} data-slot="loading-line" />
                  </td>
                </tr>
              </Show>
            </thead>
          </Show>

          {/* â”€â”€ tbody â”€â”€ */}
          <tbody class={classes().tbody} data-slot="tbody">
            {renderSlot(slots.bodyTopSlot(), { table: tableApi })}

            <Show
              when={!props.loading}
              fallback={
                <tr>
                  <td colspan={bodyColSpan()} class={classes().loading} data-slot="loading">
                    <Show
                      when={slots.loadingSlot()}
                      fallback={
                        <div class={classes().loadingContent}>
                          <RLIcon name="loader-circle" class={classes().loadingIcon} />
                          <span>{uiT("table.loading")}</span>
                        </div>
                      }
                    >
                      {renderSlot(slots.loadingSlot(), { table: tableApi })}
                    </Show>
                  </td>
                </tr>
              }
            >
              <Show
                when={paginatedItems().length > 0}
                fallback={
                  <tr>
                    <td colspan={bodyColSpan()} class={classes().empty} data-slot="empty">
                      <Show
                        when={slots.emptySlot()}
                        fallback={
                          <div class={classes().emptyContent}>
                            <RLIcon name="inbox" class={classes().emptyIcon} />
                            <p class={classes().emptyText}>{props.empty ?? uiT("table.empty")}</p>
                          </div>
                        }
                      >
                        {renderSlot(slots.emptySlot(), { table: tableApi })}
                      </Show>
                    </td>
                  </tr>
                }
              >
                <Show
                  when={slots.rowsSlot()}
                  fallback={
                    <>
                      {/* Virtual Top Spacer */}
                      <Show when={props.virtualize && virtualizedView().padTop > 0}>
                        <tr>
                          <td
                            colspan={bodyColSpan()}
                            class={classes().padRow}
                            style={{ "--rl-pad": `${virtualizedView().padTop}px` }}
                          />
                        </tr>
                      </Show>

                      <For each={virtualizedView().items}>
                        {(item) => {
                          if (item.kind === "group") {
                            const { group, depth } = item;
                            const isCollapsed = () => collapsedGroups().includes(group.value ?? "");
                            return (
                              <tr
                                class={classes().trGroup}
                                data-slot="tr-group"
                                data-depth={depth}
                                data-collapsed={isCollapsed() ? "" : undefined}
                              >
                                <td
                                  colspan={bodyColSpan()}
                                  class={classes().tdGroup}
                                  style={{ "--rl-depth-pad": `${depth * 1.5 + 1}rem` }}
                                  data-slot="td-group"
                                  onClick={() => toggleGroup(group.value ?? "")}
                                >
                                  <span
                                    class={classes().groupHeader}
                                    role="button"
                                    tabindex={0}
                                    aria-expanded={isCollapsed() ? "false" : "true"}
                                    aria-label={`${isCollapsed() ? uiT("table.expand") : uiT("table.collapse")} ${group.value}`}
                                    onKeyDown={(e: KeyboardEvent) => {
                                      if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        toggleGroup(group.value ?? "");
                                      }
                                    }}
                                  >
                                    <RLIcon
                                      name={isCollapsed() ? "chevron-right" : "chevron-down"}
                                      class={classes().groupIcon}
                                    />
                                    <RLIcon name="layers" class={classes().groupIcon} />
                                    <span class={classes().groupLabel}>{group.columnId}:</span>
                                    <span class={classes().groupValue}>{group.value}</span>
                                    <span class={classes().groupCount}>{group.count}</span>
                                  </span>
                                </td>
                              </tr>
                            );
                          }

                          const { entry } = item;
                          const { row } = entry;
                          const rowDropPos = () =>
                            dropTargetRow()?.id === entry.id && rowCanDrop(entry)
                              ? dropTargetRow()?.position
                              : undefined;
                          const isSelected = () => selected().includes(entry.id);
                          const pinState = () =>
                            rowPinning().top?.includes(entry.id)
                              ? "top"
                              : rowPinning().bottom?.includes(entry.id)
                                ? "bottom"
                                : undefined;

                          return (
                            <>
                              <tr
                                class={cls(classes().tr, row.class)}
                                data-slot="tr"
                                data-row-id={entry.id}
                                data-depth={row.depth ?? 0}
                                data-disabled={row.disabled ? "" : undefined}
                                aria-selected={isSelected() ? "true" : "false"}
                                aria-expanded={
                                  row.expandable ? (row.expanded ? "true" : "false") : undefined
                                }
                                data-pinned={pinState()}
                                data-selected={isSelected() ? "" : undefined}
                                data-expanded={row.expandable && row.expanded ? "" : undefined}
                                data-even={entry.index % 2 === 1 ? "" : undefined}
                                tabindex={
                                  props.onRowActivate || props.onExpandToggled ? 0 : undefined
                                }
                                {...dropAttrs(rowDropPos())}
                                draggable={props.rowDraggable && !row.disabled ? "true" : undefined}
                                onDragStart={(e) => {
                                  if (!props.rowDraggable || row.disabled) return;
                                  startRowDrag(entry.id, e);
                                }}
                                onDragOver={(e) => {
                                  if (!rowCanDrop(entry)) return;
                                  e.preventDefault();
                                  props.onRowDragOver?.(entry.id);
                                  const tr = e.currentTarget as HTMLElement;
                                  const rect = tr.getBoundingClientRect();
                                  const pos =
                                    e.clientY < rect.top + rect.height / 2 ? "top" : "bottom";
                                  const cur = dropTargetRow();
                                  if (!cur || cur.id !== entry.id || cur.position !== pos) {
                                    setDropTargetRow({ id: entry.id, position: pos });
                                  }
                                }}
                                onDragLeave={() => {
                                  props.onRowDragLeft?.(entry.id);
                                  if (dropTargetRow()?.id === entry.id) setDropTargetRow(null);
                                }}
                                onDragEnd={() => {
                                  setDraggedRowId(null);
                                  setDropTargetRow(null);
                                }}
                                onDrop={(e) => {
                                  const from = draggedRowId();
                                  if (from === null || !rowCanDrop(entry)) return;
                                  e.preventDefault();
                                  setDraggedRowId(null);
                                  setDropTargetRow(null);
                                  props.onRowDropped?.(from, entry.id);
                                }}
                                onClick={(e) => {
                                  const target = e.target as HTMLElement;
                                  if (
                                    target.closest(
                                      "a, button, input, select, textarea, [role=button]",
                                    )
                                  )
                                    return;
                                  pickRow(entry, e);
                                }}
                                onDblClick={() => props.onRowActivate?.(entry.id)}
                                onMouseEnter={() => props.onRowHovered?.(entry.id, true)}
                                onMouseLeave={() => props.onRowHovered?.(entry.id, false)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") props.onRowActivate?.(entry.id);
                                  else if (e.key === "F2" && props.editing) {
                                    const first = visibleColumns()[0];
                                    if (first) setCellEditing(entry.id, colId(first), true);
                                  } else if (
                                    e.key === "ArrowRight" &&
                                    row.expandable &&
                                    !row.expanded
                                  )
                                    props.onExpandToggled?.(entry.id);
                                  else if (e.key === "ArrowLeft" && row.expandable && row.expanded)
                                    props.onExpandToggled?.(entry.id);
                                }}
                                onContextMenu={(e) => {
                                  const at = tableOffset(e.clientX, e.clientY);
                                  props.onContextMenu?.(entry.id, at.x, at.y);
                                }}
                              >
                                {renderBodyCells(entry)}
                              </tr>
                            </>
                          );
                        }}
                      </For>

                      {/* Virtual Bottom Spacer */}
                      <Show when={props.virtualize && virtualizedView().padBottom > 0}>
                        <tr>
                          <td
                            colspan={bodyColSpan()}
                            class={classes().padRow}
                            style={{ "--rl-pad": `${virtualizedView().padBottom}px` }}
                          />
                        </tr>
                      </Show>
                    </>
                  }
                >
                  {slots.rowsSlot()?.({
                    visibleRows: visibleRows(),
                    columns: visibleColumns(),
                    columnWidths: columnWidths(),
                    table: tableApi,
                  })}
                </Show>
              </Show>
            </Show>

            {renderSlot(slots.bodyBottomSlot(), { table: tableApi })}
          </tbody>

          {/* â”€â”€ tfoot â”€â”€ */}
          <Show when={hasFooter()}>
            <tfoot class={classes().tfoot} data-slot="tfoot">
              <tr class={classes().tr} data-slot="tr">
                <Show when={props.rowReordering}>
                  <td class={classes().td} data-slot="td" />
                </Show>
                <For each={visibleColumns()}>{(col) => renderFooterCell(col)}</For>
                <Show when={props.rowMenu}>
                  <td class={classes().td} data-slot="td" />
                </Show>
              </tr>
            </tfoot>
          </Show>
        </table>
      </div>
    </Tag>
  );
};
