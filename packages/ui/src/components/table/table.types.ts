import type { JSX } from "@solidjs/web";
import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLTableTheme } from "../../themes.generated";
/** Props of RLTableRow: one table row as composed parts. */
export type RLTableRowProps = InferThemeProps<typeof RLTableTheme> & {
  /** Draws the 1px divider under the row. */
  divider?: boolean;
  children?: JSX.Element;
};

/** Props of RLTableCell: one cell of a row. */
export type RLTableCellProps = InferThemeProps<typeof RLTableTheme> & {
  /** Text the cell shows. It is cut short with an ellipsis when it does not fit. */
  text?: string;
  /** Header look: caption size in the muted colour. */
  header?: boolean;
  children?: JSX.Element;
};

export interface TableColumnMeta {
  class?: {
    td?: string | ((row: WebTableRow) => string);
    th?: string | ((column: WebTableColumn) => string);
  };
  colspan?: {
    td?: number | string | ((row: WebTableRow) => number | string);
  };
  rowspan?: {
    td?: number | string | ((row: WebTableRow) => number | string);
  };
}

export type AnyData = Record<string, any>;

export type GroupedItem<T = any> =
  | { type: "group"; group: TableGroup<T>; depth: number }
  | { type: "row"; row: WebTableRow<T> };

export type TableAggregationFn<T = any> =
  | "count"
  | "sum"
  | "min"
  | "max"
  | "extent"
  | "mean"
  | "median"
  | "unique"
  | "uniqueCount"
  | ((values: any[], rows: WebTableRow<T>[]) => any);

import type { MenuItem } from "../dropdown-menu/dropdown-menu.types";

/**
 * Web-only column: the TanStack generic. It extends the spec's declarative `TableColumn` (the shape Slint shares)
 * and adds the DOM and TanStack parts, which have no meaning in a native table. `header` widens the spec's string.
 */
export interface WebTableColumn<T = any> extends Omit<TableColumn, "header"> {
  id?: string;
  accessorKey?: keyof T | string;
  accessorFn?: (row: T) => any;
  header?: string | ((props: { column: WebTableColumn<T>; table: TableApi<T> }) => any);
  cell?: (props: {
    row: WebTableRow<T>;
    value: any;
    editing: boolean;
    renderValue: () => any;
    setEditing?: (editing: boolean) => void;
    column: WebTableColumn<T>;
    table: TableApi<T>;
  }) => any;
  actions?: ((row: WebTableRow<T>) => MenuItem[] | MenuItem[][]) | MenuItem[] | MenuItem[][];
  items?: ((row: WebTableRow<T>) => MenuItem[] | MenuItem[][]) | MenuItem[] | MenuItem[][];
  aggregatedCell?: (props: {
    row: WebTableRow<T>;
    value: any;
    editing: boolean;
    renderValue: () => any;
    setEditing?: (editing: boolean) => void;
    column: WebTableColumn<T>;
    table: TableApi<T>;
  }) => any;
  footer?: string | ((props: { column: WebTableColumn<T>; table: TableApi<T> }) => any);
  meta?: TableColumnMeta;
  enableSorting?: boolean;
  enableHiding?: boolean;
  enablePinning?: boolean;
  aggregationFn?: TableAggregationFn<T>;
  size?: number | string;
  minSize?: number | string;
  maxSize?: number | string;
}

/**
 * Web-only row: the TanStack row. It extends the spec's declarative `TableDataRow` and adds the row API.
 */
export interface WebTableRow<T = any> extends TableDataRow {
  id: string;
  original: T;
  index: number;
  depth: number;
  groupingColumnId?: string;
  groupingValue?: any;
  getValue: (key: string) => any;
  getIsSelected: () => boolean;
  getIsSomeSelected: () => boolean;
  toggleSelected: (value?: boolean) => void;
  getIsExpanded: () => boolean;
  toggleExpanded: (value?: boolean) => void;
  getToggleExpandedHandler: () => (e?: Event) => void;
  getToggleSelectedHandler: () => (e?: Event) => void;
  getIsPinned: () => boolean | "top" | "bottom";
  pin: (position: boolean | "top" | "bottom") => void;
  getIsGrouped: () => boolean;
  getCanExpand: () => boolean;
  subRows?: WebTableRow<T>[];
}

export interface TableGroup<T = any> {
  id: string;
  columnId: string;
  value: any;
  depth?: number;
  rows: WebTableRow<T>[];
}

export interface TableMeta<T = any> {
  class?: {
    tr?: string | ((row: WebTableRow<T>) => string);
  };
}

export interface TableSortingItem {
  id: string;
  desc: boolean;
}

export type SortingState = TableSortingItem[];

export interface TableColumnFilter {
  id: string;
  value: any;
}

export type ColumnFiltersState = TableColumnFilter[];

export interface TableRowPinningState {
  top?: string[];
  bottom?: string[];
}

export interface TableColumnPinningState {
  left?: string[];
  right?: string[];
}

export type TableColumnSizingState = Record<string, number>;
export type TableColumnOrderState = string[];
export type TableEditingCellState = { rowId: string; columnId: string } | null;

export interface TableExportOptions {
  filename?: string;
  selectedOnly?: boolean;
  columns?: string[];
}

export interface TablePaginationState {
  pageIndex: number;
  pageSize: number;
}

export interface TableVirtualizeOptions {
  estimateSize?: number | ((index: number) => number);
  overscan?: number;
  scrollMargin?: number;
  getScrollElement?: () => HTMLElement | null;
}

/**
 * Imperative API exposed by RLTable via the `onApi` callback.
 */
export interface TableApi<T = any> {
  tableRef: HTMLTableElement | null;
  getFilteredRows(): WebTableRow<T>[];
  getFlatRows(): WebTableRow<T>[];
  getSortedRows(): WebTableRow<T>[];
  getSelectedRows(): WebTableRow<T>[];
  getFilteredSelectedRowModel(): { rows: WebTableRow<T>[]; flatRows: WebTableRow<T>[] };
  getFilteredRowModel(): { rows: WebTableRow<T>[]; flatRows: WebTableRow<T>[] };
  getAllColumns(): WebTableColumn<T>[];
  getColumn(id: string): WebTableColumn<T> | undefined;
  getIsAllRowsSelected(): boolean;
  getIsSomeRowsSelected(): boolean;
  toggleAllRowsSelected(selected?: boolean): void;
  getIsAllPageRowsSelected(): boolean;
  getIsSomePageRowsSelected(): boolean;
  toggleAllPageRowsSelected(selected?: boolean): void;
  setGlobalFilter(value: string): void;
  setColumnFilter(id: string, value: any): void;
  setColumnVisibility(id: string, visible: boolean): void;
  setColumnPinning(pinning: TableColumnPinningState): void;
  setRowPinning(pinning: TableRowPinningState): void;
  setSorting(state: SortingState): void;
  setPagination(state: TablePaginationState): void;
  setPageIndex(pageIndex: number): void;
  setPageSize(pageSize: number): void;
  // Resizing & Ordering
  setColumnSizing(id: string, size: number): void;
  resetColumnSizing(): void;
  setColumnOrder(order: TableColumnOrderState): void;
  resetColumnOrder(): void;
  // Exporting
  exportToCsv(options?: TableExportOptions): string;
  exportToJson(options?: TableExportOptions): string;
  // Faceted statistics
  getFacetedUniqueValues(columnId: string): Map<any, number>;
  getFacetedMinMaxValues(columnId: string): [number, number] | undefined;
  // Inline editing support
  setEditingCell(cell: TableEditingCellState): void;
  getEditingCell(): TableEditingCellState;
  getState(): {
    sorting: SortingState;
    globalFilter: string;
    columnFilters: ColumnFiltersState;
    columnVisibility: Record<string, boolean>;
    columnPinning: TableColumnPinningState;
    columnSizing: TableColumnSizingState;
    columnOrder: TableColumnOrderState;
    rowSelection: Record<string, boolean>;
    expanded: Record<string, boolean>;
    rowPinning: TableRowPinningState;
    pagination: TablePaginationState;
    editingCell: TableEditingCellState;
  };
}

export type RLTableProps<T = unknown> = Omit<InferThemeProps<typeof RLTableTheme>, "onSelect"> & {
  /**
   * Data rows. Auto-infers columns from the first row's keys when `columns` is omitted.
   */
  data?: T[] | undefined;
  /**
   * Column definitions.
   */
  columns?: WebTableColumn<T>[] | undefined;
  /**
   * Accessible table caption (visually hidden or styled).
   */
  caption?: string | undefined;
  /**
   * Table-level metadata, e.g. a per-row `class.tr` function.
   */
  meta?: TableMeta<T> | undefined;
  /**
   * Stick the header, footer, or both when the table scrolls.
   */
  sticky?: boolean | "header" | "footer" | undefined;
  /**
   * Enable virtualization for large datasets.
   */
  virtualize?: boolean | TableVirtualizeOptions | undefined;
  /**
   * Show a loading progress bar.
   */
  loading?: boolean | undefined;
  /**
   * Color of the loading bar. @default 'primary'
   */
  loadingColor?:
    | "primary"
    | "secondary"
    | "success"
    | "info"
    | "warning"
    | "error"
    | "neutral"
    | undefined;
  /**
   * Animation of the loading bar. @default 'carousel'
   */
  loadingAnimation?: "carousel" | "carousel-inverse" | "swing" | "elastic" | undefined;
  /**
   * Empty-state text. @default 'No data available'
   */
  empty?: string | undefined;
  /**
   * Alternate row background colors.
   */
  striped?: boolean | undefined;
  /**
   * Show borders on every cell.
   */
  bordered?: boolean | undefined;
  /**
   * Highlight row on hover.
   */
  hoverable?: boolean | undefined;
  /**
   * Global text filter across all columns.
   */
  globalFilter?: string | undefined;
  /**
   * Per-column filter state.
   */
  columnFilters?: ColumnFiltersState | undefined;
  /**
   * Column visibility map — `{ [columnId]: boolean }`.
   */
  columnVisibility?: Record<string, boolean> | undefined;
  /**
   * Sticky column pinning — `{ left?: string[], right?: string[] }`.
   */
  columnPinning?: TableColumnPinningState | undefined;
  /**
   * Active sort state.
   */
  sorting?: SortingState | undefined;
  /**
   * Column IDs to group rows by (first entry is used).
   */
  grouping?: string[] | undefined;
  /**
   * Row pinning — `{ top?: string[], bottom?: string[] }`.
   */
  rowPinning?: TableRowPinningState | undefined;
  /**
   * Row selection map — `{ [rowId]: boolean }`.
   */
  rowSelection?: Record<string, boolean> | undefined;
  /**
   * Expanded rows map — `{ [rowId]: boolean }`.
   */
  expanded?: Record<string, boolean> | undefined;
  /**
   * Pagination state.
   */
  pagination?: TablePaginationState | undefined;
  /**
   * Extract sub-rows for tree/hierarchical data.
   */
  getSubRows?: ((row: T, index: number) => T[] | undefined) | undefined;
  /**
   * Custom predicate to determine whether a row can be expanded. Defaults to checking if subRows
   * exist.
   */
  getRowCanExpand?: ((row: WebTableRow<T>) => boolean) | undefined;
  /**
   * Custom row ID extractor. Defaults to `row.id ?? String(index)`.
   */
  getRowId?: ((row: T, index: number) => string) | undefined;
  /**
   * Called when a data row is clicked (skips clicks on interactive elements).
   */
  onSelect?: ((e: Event, row: WebTableRow<T>) => void) | undefined;
  /**
   * Called when the pointer enters or leaves a row (`null` on leave).
   */
  onHover?: ((e: Event, row: WebTableRow<T> | null) => void) | undefined;
  /**
   * Called on row right-click.
   */
  onContextmenu?: ((e: Event, row: WebTableRow<T>) => void) | undefined;
  // Controlled-mode callbacks — provide these to take ownership of state externally
  onSortingChange?: ((state: SortingState) => void) | undefined;
  onColumnFiltersChange?: ((state: ColumnFiltersState) => void) | undefined;
  onGlobalFilterChange?: ((value: string) => void) | undefined;
  onColumnVisibilityChange?: ((state: Record<string, boolean>) => void) | undefined;
  onColumnPinningChange?: ((state: TableColumnPinningState) => void) | undefined;
  onRowSelectionChange?: ((state: Record<string, boolean>) => void) | undefined;
  onUpdateExpanded?: ((state: Record<string, boolean>) => void) | undefined;
  onRowPinningChange?: ((state: TableRowPinningState) => void) | undefined;
  onPaginationChange?: ((state: TablePaginationState) => void) | undefined;
  /**
   * Enable interactive drag resizing for columns.
   */
  enableColumnResizing?: boolean | undefined;
  /**
   * Column resize mode: "onChange" updates dynamically during drag, "onEnd" updates when mouse is
   * released. @default 'onChange'
   */
  columnResizeMode?: "onChange" | "onEnd" | undefined;
  /**
   * Controlled column sizing state — `{ [columnId]: widthInPixels }`.
   */
  columnSizing?: TableColumnSizingState | undefined;
  onColumnSizingChange?: ((state: TableColumnSizingState) => void) | undefined;
  /**
   * Enable drag-and-drop column reordering.
   */
  enableColumnReordering?: boolean | undefined;
  /**
   * Controlled column order state — `[columnId1, columnId2, ...]`.
   */
  columnOrder?: TableColumnOrderState | undefined;
  onColumnOrderChange?: ((state: TableColumnOrderState) => void) | undefined;
  /**
   * Enable drag-and-drop row reordering.
   */
  enableRowReordering?: boolean | undefined;
  /**
   * Called when a row is reordered via drag-and-drop.
   */
  onRowReorder?: ((newOrder: T[], fromIndex: number, toIndex: number) => void) | undefined;
  /** Whether a data row can be dragged (sets `draggable`). */
  rowDraggable?: ((row: WebTableRow<T>) => boolean) | undefined;
  /** Extra class names for a data row (for example a drop-target highlight). */
  rowClass?: ((row: WebTableRow<T>) => string | undefined) | undefined;
  onRowDragStart?: ((e: DragEvent, row: WebTableRow<T>) => void) | undefined;
  onRowDragOver?: ((e: DragEvent, row: WebTableRow<T>) => void) | undefined;
  onRowDragLeave?: ((e: DragEvent, row: WebTableRow<T>) => void) | undefined;
  onRowDrop?: ((e: DragEvent, row: WebTableRow<T>) => void) | undefined;
  /**
   * Active cell being edited — `{ rowId: string, columnId: string } | null`.
   */
  editingCell?: TableEditingCellState | undefined;
  onEditingCellChange?: ((cell: TableEditingCellState) => void) | undefined;
  /**
   * Render a built-in search input in the toolbar.
   */
  searchable?: boolean | undefined;
  /**
   * Placeholder for the built-in search input. @default 'Filter table...'
   */
  searchPlaceholder?: string | undefined;
  /**
   * Render a column-visibility dropdown in the toolbar.
   */
  showColumnsToggle?: boolean | undefined;
  /**
   * Render an export dropdown (CSV, JSON) in the toolbar. @default false
   */
  exportable?: boolean | undefined;
  /**
   * Default filename prefix for exported files. @default 'export'
   */
  exportFilename?: string | undefined;
  /**
   * Row actions dropdown definition. Generates an Actions column automatically.
   */
  actions?:
    | ((row: WebTableRow<T>) => MenuItem[] | MenuItem[][])
    | MenuItem[]
    | MenuItem[][]
    | undefined;
  /**
   * Handler receiving the imperative table API once it is created.
   */
  onApi?: (api: TableApi<T>) => void | TableApi<T>;
  /**
   * Content rendered in the toolbar, after the built-in search and menus.
   */
  toolbarSlot?: SlotRenderer<{ table: TableApi<T> }>;
  /**
   * Caption rendered inside the table element. Overrides `caption`.
   */
  captionSlot?: SlotRenderer<{ table: TableApi<T> }>;
  /**
   * Header for each group row. Receives the group and the visible column count.
   */
  groupHeaderSlot?: SlotRenderer<{ group: TableGroup<T>; colSpan: number; table: TableApi<T> }>;
  /**
   * Detail content rendered beneath an expanded row.
   */
  expandedSlot?: SlotRenderer<{ row: WebTableRow<T>; table: TableApi<T> }>;
  /**
   * Replaces the default loading indicator.
   */
  loadingSlot?: SlotRenderer<{ table: TableApi<T> }>;
  /**
   * Replaces the default empty state.
   */
  emptySlot?: SlotRenderer<{ table: TableApi<T> }>;
  /**
   * Rendered before the first body row.
   */
  bodyTopSlot?: SlotRenderer<{ table: TableApi<T> }>;
  /**
   * Rendered after the last body row.
   */
  bodyBottomSlot?: SlotRenderer<{ table: TableApi<T> }>;
  /**
   * Renders one cell of a column that has no `cell` renderer of its own. Receives the row, the column and the cell value.
   */
  cellSlot?: (ctx: {
    row: WebTableRow<T>;
    column: WebTableColumn<T>;
    value: unknown;
    table: TableApi<T>;
  }) => import("@solidjs/web").JSX.Element;
};

// BEGIN GENERATED from spec/components/Table.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Table`, generated from spec/components/Table.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TableProps {
  /**
   * Accessible caption of the table.
   * @default ""
   */
  caption?: string | undefined;
  /**
   * Column id being sorted. Controlled with `onUpdateSortColumn`.
   * @default ""
   */
  sortColumn?: string | undefined;
  /**
   * Sort direction.
   * @default false
   */
  sortDescending?: boolean | undefined;
  /**
   * Selected row ids. Controlled with `onUpdateSelected`. Web: rowSelection record.
   * @default []
   */
  selected?: string[] | undefined;
  /**
   * Alternating row background.
   * @default false
   */
  striped?: boolean | undefined;
  /**
   * Cell borders.
   * @default false
   */
  bordered?: boolean | undefined;
  /**
   * Highlights the row under the pointer.
   * @default true
   */
  hoverable?: boolean | undefined;
  /**
   * Keeps the header and/or footer visible while scrolling.
   * @default "none"
   */
  sticky?: "none" | "header" | "footer" | "both" | undefined;
  /**
   * Shows the loading state instead of rows.
   * @default false
   */
  loading?: boolean | undefined;
  /**
   * Text when there are no rows.
   * @default "No data available"
   */
  empty?: string | undefined;
  /**
   * Shows a filter field in the toolbar.
   * @default false
   */
  searchable?: boolean | undefined;
  /**
   * Placeholder of the filter field.
   * @default "Filter table..."
   */
  searchPlaceholder?: string | undefined;
  /**
   * Renders only visible rows. Slint ListView does this natively.
   * @default false
   */
  virtualize?: boolean | undefined;
  /**
   * Group by column ids.
   * Not on Slint yet (planned).
   * @default []
   */
  grouping?: string[] | undefined;
  /**
   * Pinned columns.
   * Not on Slint yet (planned).
   * @default {}
   */
  columnPinning?: object | undefined;
  /**
   * Pinned rows.
   * Not on Slint yet (planned).
   * @default {}
   */
  rowPinning?: object | undefined;
  /**
   * Drag column edges.
   * Not on Slint yet (planned).
   * @default false
   */
  columnResizing?: boolean | undefined;
  /**
   * Drag columns to reorder.
   * Not on Slint yet (planned).
   * @default false
   */
  columnReordering?: boolean | undefined;
  /**
   * Drag rows to reorder.
   * Not on Slint yet (planned).
   * @default false
   */
  rowReordering?: boolean | undefined;
  /**
   * Editable cells.
   * Not on Slint yet (planned).
   * @default false
   */
  editing?: boolean | undefined;
  /**
   * CSV and JSON export menu.
   * Not on Slint yet (planned).
   * @default false
   */
  exportable?: boolean | undefined;
  /**
   * Show or hide columns.
   * Not on Slint yet (planned).
   * @default {}
   */
  columnVisibility?: object | undefined;
  /**
   * Page index and size. Use the Pagination component beside the table instead.
   * Not on Slint yet (planned).
   * @default {}
   */
  pagination?: object | undefined;
  /**
   * Imperative API.
   * Web only: Web only: an imperative handle has no Slint equivalent.
   * @default ""
   */
  onApi?: (() => unknown) | undefined;
  /**
   * Replaces the toolbar above the table.
   */
  toolbarSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the empty text.
   */
  emptySlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the loading state.
   */
  loadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Renders one cell of a column. Context: the row and column.
   */
  cellSlot?: ((item: TableCellData) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Content under an expanded row. Web only until decided (review O-12).
   */
  expandedSlot?: ((item: TableDataRow) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * A row was picked.
   */
  onSelect?: ((id: string) => void) | undefined;
  /**
   * A row was activated (Enter or double click).
   */
  onRowActivate?: ((id: string) => void) | undefined;
  /**
   * The user asked to sort.
   */
  onUpdateSortColumn?: ((column: string, descending: boolean) => void) | undefined;
  /**
   * The selection changed.
   */
  onUpdateSelected?: ((ids: string[]) => void) | undefined;
  /**
   * A row was right clicked.
   */
  onContextMenu?: ((id: string) => void) | undefined;
}

export interface TableColumn {
  /**
   * Unique column id.
   * @default ""
   */
  id?: string | undefined;
  /**
   * Header text.
   * @default ""
   */
  header?: string | undefined;
  /**
   * Row field the cell shows as text.
   * @default ""
   */
  field?: string | undefined;
  /**
   * Width in px. 0 sizes to content.
   * @default 0
   */
  width?: number | undefined;
  /**
   * The column can be sorted.
   * @default false
   */
  sortable?: boolean | undefined;
}

export interface TableDataRow {
  /**
   * Unique row id, used by `selected` and events.
   * @default ""
   */
  id?: string | undefined;
  /**
   * Cell texts in column order (Slint). Web reads the data object by accessor; the spec maps both.
   * @default []
   */
  cells?: string[] | undefined;
  /**
   * Row cannot be selected.
   * @default false
   */
  disabled?: boolean | undefined;
}

export interface TableCellData {
  /**
   * Column the cell belongs to.
   * @default ""
   */
  columnId?: string | undefined;
  /**
   * Text the cell shows (the rendered value of the row field).
   * @default ""
   */
  value?: string | undefined;
  /**
   * The cell is being edited.
   * @default false
   */
  editing?: boolean | undefined;
}
// END GENERATED from spec/components/Table.json
