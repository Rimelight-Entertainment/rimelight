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

export type AnyData = Record<string, any>;

export interface TableColumnPinningState {
  left?: string[];
  right?: string[];
}

export interface TableRowPinningState {
  top?: string[];
  bottom?: string[];
}

export interface TablePaginationState {
  pageIndex: number;
  pageSize: number;
}

export type TableEditingCellState = { rowId: string; columnId: string } | null;

export interface TableExportOptions {
  filename?: string;
  selectedOnly?: boolean;
  columns?: string[];
}

/**
 * One drawn item of `visibleRows`, in display order: a data row, or the header of a group when `grouping` is set.
 * `depth` is the row's tree depth (a group's nesting depth); `row.expanded` tells an expanded row apart.
 */
export type TableVisibleRow<T = TableDataRow> =
  | { kind: "row"; id: string; index: number; depth: number; row: T }
  | { kind: "group"; depth: number; collapsed: boolean; group: TableGroup };

/** Context of the `rows` slot: every drawn item, the visible columns and the imperative API. */
export interface TableRowsContext<T = TableDataRow> {
  /** Rows and group headers in display order, after the filter, sort, grouping, pinning and paging. */
  visibleRows: TableVisibleRow<T>[];
  /** The visible columns, in display order. */
  columns: TableColumn[];
  /** The drawn width of each visible column, in px, in display order (see `columns`). */
  columnWidths: number[];
  /** The imperative API: `selectRow` and `toggleExpand` select and expand rows from a custom row. */
  table: TableApi<T>;
}

/** Context of the `footer` slot: the footer data and the column it belongs to. */
export type TableFooterContext = TableFooterData & { column: TableColumn };

/** Imperative API of RLTable, given to `onApi`. Rows are the data rows as passed in. */
export interface TableApi<T = TableDataRow> {
  tableRef: HTMLTableElement | null;
  /** Rows after the filter field and the column filters, before the sort and paging. */
  getFilteredRows(): T[];
  /** Rows after the filters and the sort, before paging. */
  getSortedRows(): T[];
  getSelectedRows(): T[];
  getColumns(): TableColumn[];
  getVisibleColumns(): TableColumn[];
  getColumn(id: string): TableColumn | undefined;
  toggleAllRowsSelected(selected?: boolean): void;
  setSearch(value: string): void;
  setSorting(sorting: TableSort[]): void;
  /** Sets the filter of one column; an empty value removes it. */
  setColumnFilter(column: string, value: string): void;
  setColumnVisibility(id: string, visible: boolean): void;
  setColumnPinning(pinning: TableColumnPinningState): void;
  setRowPinning(pinning: TableRowPinningState): void;
  setColumnOrder(order: string[]): void;
  /** Reports a column width to `onColumnResized`; the caller sets the column. */
  setColumnSizing(column: string, width: number): void;
  setPagination(state: TablePaginationState | undefined): void;
  setPageIndex(pageIndex: number): void;
  setPageSize(pageSize: number): void;
  exportToCsv(options?: TableExportOptions): string;
  exportToJson(options?: TableExportOptions): string;
  getFacetedUniqueValues(columnId: string): Map<unknown, number>;
  getFacetedMinMaxValues(columnId: string): [number, number] | undefined;
  setEditingCell(cell: TableEditingCellState): void;
  getEditingCell(): TableEditingCellState;
  /** Selects row `id` as a click does: `shift` selects the range from the anchor, `ctrl` toggles the row. Reports `onSelect`. */
  selectRow(id: string, options?: { shift?: boolean; ctrl?: boolean }): void;
  /** Expands or collapses row `id`, as its chevron does. Reports `onExpandToggled`; the caller sets the row's `expanded`. */
  toggleExpand(id: string): void;
  getState(): {
    sorting: TableSort[];
    search: string;
    selected: string[];
    columnFilters: TableColumnFilter[];
    columnVisibility: Record<string, boolean>;
    columnPinning: TableColumnPinningState;
    rowPinning: TableRowPinningState;
    columnOrder: string[];
    pagination: TablePaginationState | undefined;
    editingCell: TableEditingCellState;
  };
}

/**
 * Props of RLTable. The spec's props, events and slots (see the generated `TableProps` below) with
 * the web-only parts: the row and column data, the typed slots and the imperative `onApi`.
 */
export type RLTableProps<T extends object = TableDataRow> = Omit<
  InferThemeProps<typeof RLTableTheme>,
  keyof TableProps | "pinned" | "externalScroll" | "loadingBar"
> &
  Omit<
    TableProps,
    | "data"
    | "columns"
    | "onApi"
    | "rowsSlot"
    | "footerSlot"
    | "toolbarSlot"
    | "captionSlot"
    | "bodyTopSlot"
    | "bodyBottomSlot"
    | "emptySlot"
    | "loadingSlot"
  > & {
    /** Data rows. `field` on a column names the row key the cell shows. */
    data?: T[] | undefined;
    /** Column definitions. When omitted, the columns come from the first row's keys. */
    columns?: TableColumn[] | undefined;
    /** Color of the loading bar. @default 'primary' */
    loadingColor?:
      | "primary"
      | "secondary"
      | "success"
      | "info"
      | "warning"
      | "error"
      | "neutral"
      | undefined;
    /** Animation of the loading bar. @default 'carousel' */
    loadingAnimation?: "carousel" | "carousel-inverse" | "swing" | "elastic" | undefined;
    /** Imperative API, given once the table is created. */
    onApi?: ((api: TableApi<T>) => void) | undefined;
    /** Content of the toolbar, after the built-in filter field and menus. */
    toolbarSlot?: SlotRenderer<{ table: TableApi<T> }>;
    /** Replaces the caption text. */
    captionSlot?: SlotRenderer<{ table: TableApi<T> }>;
    /** Rows drawn before the data rows. */
    bodyTopSlot?: SlotRenderer<{ table: TableApi<T> }>;
    /** Rows drawn after the data rows. */
    bodyBottomSlot?: SlotRenderer<{ table: TableApi<T> }>;
    /** Replaces the empty text. */
    emptySlot?: SlotRenderer<{ table: TableApi<T> }>;
    /** Replaces the loading state. */
    loadingSlot?: SlotRenderer<{ table: TableApi<T> }>;
    /** Replaces the rows of the body. The default draws the virtualized list and the pinned rows. */
    rowsSlot?: ((ctx: TableRowsContext<T>) => JSX.Element) | undefined;
    /** Renders one footer cell. */
    footerSlot?: ((ctx: TableFooterContext) => JSX.Element) | undefined;
  };

// BEGIN GENERATED from spec/components/Table.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Table`, generated from spec/components/Table.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
/**
 */
export type TableAggregation = "none" | "count" | "sum" | "avg" | "min" | "max";

export interface TableProps {
  /**
   * Data rows. `field` on a column names the row key the cell shows.
   * @default []
   */
  data?: TableDataRow[] | undefined;
  /**
   * Column definitions. When omitted, the columns come from the first row's keys.
   * @default []
   */
  columns?: TableColumn[] | undefined;
  /**
   * Accessible caption of the table.
   * @default ""
   */
  caption?: string | undefined;
  /**
   * Sort keys in priority order, each a column id with its direction. Shift click adds a key. Controlled with `updateSorting`.
   * @default []
   */
  sorting?: TableSort[] | undefined;
  /**
   * Selected row ids. Controlled with `onUpdateSelected`.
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
   * Text of the filter field. Controlled with `updateSearch`. Web also filters the rows by it.
   * @default ""
   */
  search?: string | undefined;
  /**
   * Renders only visible rows. Slint ListView does this natively.
   * @default false
   */
  virtualize?: boolean | undefined;
  /**
   * Shows a trailing actions button on every row. A row with `actions` opens them as a menu (picking one calls `rowActionSelected`); the click always calls `rowMenuRequested` with the row id and the button's bottom left.
   * @default false
   */
  rowMenu?: boolean | undefined;
  /**
   * Drag a row onto a row whose `dropTarget` is true. Calls `rowDropped`.
   * @default false
   */
  rowDraggable?: boolean | undefined;
  /**
   * Group rows by column ids, one level per id: a header row per value, then its rows, nested by depth.
   * @default []
   */
  grouping?: string[] | undefined;
  /**
   * Values of the grouped rows whose group is collapsed: the group header stays, its rows are hidden. A click on the group header toggles it. Controlled with `updateCollapsedGroups`.
   * @default []
   */
  collapsedGroups?: string[] | undefined;
  /**
   * Column ids pinned to the left and right edges: `left` and `right` lists. Controlled by the caller (web: onColumnPinningChange).
   * @default {}
   */
  columnPinning?: TableColumnPinning | undefined;
  /**
   * Row ids pinned to the top and bottom: `top` and `bottom` lists. Controlled by the caller (web: onRowPinningChange).
   * @default {}
   */
  rowPinning?: TableRowPinning | undefined;
  /**
   * Drag column edges. Calls `columnResized` with the column id and the new width.
   * @default false
   */
  columnResizing?: boolean | undefined;
  /**
   * Column ids in display order. Empty keeps the column definition order. Controlled with `updateColumnOrder`.
   * @default []
   */
  columnOrder?: string[] | undefined;
  /**
   * Drag a header cell onto another to reorder the columns. Calls `updateColumnOrder`.
   * @default false
   */
  columnReordering?: boolean | undefined;
  /**
   * Drag a row onto any row to reorder. Calls `rowDropped`, whatever `rowDraggable` and `dropTarget` say.
   * @default false
   */
  rowReordering?: boolean | undefined;
  /**
   * Editable cells. A cell is edited from a double click, or from F2 on the focus row (web: the cell's own control).
   * @default false
   */
  editing?: boolean | undefined;
  /**
   * The cell being edited (`rowId`, `columnId`; an empty row id for none). Controlled with `updateEditingCell`.
   * @default {}
   */
  editingCell?: TableCellRef | undefined;
  /**
   * Shows CSV and JSON export buttons in the toolbar. Each calls `exportRequested` with the format and the file name.
   * @default false
   */
  exportable?: boolean | undefined;
  /**
   * File name (without extension) of the exported CSV or JSON.
   * @default "export"
   */
  exportFilename?: string | undefined;
  /**
   * Ids of the hidden columns. A column with `hideable` false stays shown. Controlled with `updateColumnVisibility`.
   * @default []
   */
  columnVisibility?: string[] | undefined;
  /**
   * Shows the Columns toolbar menu, a checkbox per column. On web the menu is there whenever `columnVisibility` is passed.
   * @default false
   */
  columnVisibilityMenu?: boolean | undefined;
  /**
   * Page index and page size (`pageIndex`, `pageSize`). A page size of 0 shows every row. Web: the state of the page. Native: the caller sets it, with the Pagination component beside the table, which reads the table's page count.
   * @default {}
   */
  pagination?: TablePagination | undefined;
  /**
   * Per-column text filters: a row stays when the column's text contains the value. Controlled with `updateColumnFilters`.
   * @default []
   */
  columnFilters?: TableColumnFilter[] | undefined;
  /**
   * Imperative API.
   * Web only: Web only: an imperative handle has no Slint equivalent.
   * @default ""
   */
  onApi?: (() => unknown) | undefined;
  /**
   * The rows in display order, for the `rows` slot: a row's index into `data`, or -2 - n for the group header of `groupValues[n]`. Read-only.
   * @default null
   */
  visibleRows?: number[] | undefined;
  /**
   * The visible columns in display order, as indices into `columns`, for the `rows` slot. Read-only.
   * @default null
   */
  visibleColumns?: number[] | undefined;
  /**
   * Width of each visible column, in display order (see `visibleColumns`). Read-only. Web: the `rows` slot's `columnWidths` context, measured from the header cells.
   * @default null
   */
  columnWidths?: number[] | undefined;
  /**
   * Value of each group, in the order the group headers are drawn (see `visibleRows`). Read-only.
   * @default null
   */
  groupValues?: string[] | undefined;
  /**
   * Row count of each group, in the order of `groupValues`. Read-only.
   * @default null
   */
  groupCounts?: number[] | undefined;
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
   * Replaces the rows of the body: the virtualized list and the pinned rows, which the default draws. Context: visibleRows (every row and group header in display order, after the filter, sort, grouping, pinning and paging), columns (the visible columns, in display order) and table (the imperative API, with selectRow and toggleExpand for the rows). Empty and loading states still show when there are no rows. Slint: the same slot, with the readouts visibleRows, visibleColumns, columnWidths, groupValues and groupCounts, and the public functions select-row and toggle-expand.
   */
  rowsSlot?: (ctx: {
    visibleRows: number[];
    columns: TableColumn[];
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Replaces the caption text.
   */
  captionSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Rows drawn before the data rows, inside the body.
   */
  bodyTopSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Rows drawn after the data rows, inside the body.
   */
  bodyBottomSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Renders one footer cell of a column. Context: the column's footer value.
   */
  footerSlot?: ((item: TableFooterData) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * A row was picked. Shift and ctrl (Cmd on macOS) tell the caller how to extend the selection.
   */
  onSelect?: ((id: string, shift: boolean, ctrl: boolean) => void) | undefined;
  /**
   * The row's actions button was clicked. x and y are the button's bottom left in the table's coordinates.
   */
  onRowMenuRequested?: ((id: string, x: number, y: number) => void) | undefined;
  /**
   * A row's chevron was clicked, or Left or Right on the focus row.
   */
  onExpandToggled?: ((id: string) => void) | undefined;
  /**
   * A dragged row was dropped on a row with dropTarget set.
   */
  onRowDropped?: ((from: string, to: string) => void) | undefined;
  /**
   * A column edge was dragged to this width. The caller clamps it and sets the column.
   */
  onColumnResized?: ((column: string, width: number) => void) | undefined;
  /**
   * The body rows on screen changed (first and last row index, or 0 and -1 for none).
   */
  onVisibleRangeChanged?: ((first: number, last: number) => void) | undefined;
  /**
   * A row was activated (Enter or double click).
   */
  onRowActivate?: ((id: string) => void) | undefined;
  /**
   * The text of the filter field changed.
   */
  onUpdateSearch?: ((search: string) => void) | undefined;
  /**
   * The sort keys changed: a header was clicked (shift click adds a key).
   */
  onUpdateSorting?: ((sorting: TableSort[]) => void) | undefined;
  /**
   * An item of the row's actions menu was picked: the row id and the action id.
   */
  onRowActionSelected?: ((id: string, action: string) => void) | undefined;
  /**
   * The pointer entered (true) or left (false) a row.
   */
  onRowHovered?: ((id: string, hovered: boolean) => void) | undefined;
  /**
   * A row with `rowDraggable` started to be dragged.
   */
  onRowDragStarted?: ((id: string) => void) | undefined;
  /**
   * A dragged row is over a row that can take the drop.
   */
  onRowDragOver?: ((id: string) => void) | undefined;
  /**
   * A dragged row left a row it was over.
   */
  onRowDragLeft?: ((id: string) => void) | undefined;
  /**
   * A column filter changed: the new filters.
   */
  onUpdateColumnFilters?: ((filters: TableColumnFilter[]) => void) | undefined;
  /**
   * A column was pinned or unpinned: the new left and right lists.
   */
  onUpdateColumnPinning?: ((pinning: TableColumnPinning) => void) | undefined;
  /**
   * A row was pinned or unpinned: the new top and bottom lists.
   */
  onUpdateRowPinning?: ((pinning: TableRowPinning) => void) | undefined;
  /**
   * The page or the page size changed.
   */
  onUpdatePagination?: ((pagination: TablePagination) => void) | undefined;
  /**
   * The selection changed.
   */
  onUpdateSelected?: ((ids: string[]) => void) | undefined;
  /**
   * A header cell was dragged onto another: the new column ids in order.
   */
  onUpdateColumnOrder?: ((order: string[]) => void) | undefined;
  /**
   * An export button was clicked: "csv" or "json", and the file name. The caller writes the file.
   */
  onExportRequested?: ((format: string, filename: string) => void) | undefined;
  /**
   * A column was shown or hidden: the new hidden column ids.
   */
  onUpdateColumnVisibility?: ((hidden: string[]) => void) | undefined;
  /**
   * A group header was clicked: the new collapsed group values.
   */
  onUpdateCollapsedGroups?: ((collapsed: string[]) => void) | undefined;
  /**
   * The cell being edited changed. An empty row id means none.
   */
  onUpdateEditingCell?: ((cell: TableCellRef) => void) | undefined;
  /**
   * An edited cell was submitted with its new text.
   */
  onCellEdited?: ((rowId: string, columnId: string, value: string) => void) | undefined;
  /**
   * A row was right clicked. x and y are the pointer in the table's coordinates.
   */
  onContextMenu?: ((id: string, x: number, y: number) => void) | undefined;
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
  /**
   * Text alignment of the column: start, center or end.
   * @default "start"
   */
  align?: string | undefined;
  /**
   * Smallest width in px when resized. 0 means no minimum.
   * @default 0
   */
  minWidth?: number | undefined;
  /**
   * Largest width in px when resized. 0 means no maximum.
   * @default 0
   */
  maxWidth?: number | undefined;
  /**
   * The column can be hidden (`columnVisibility`, Columns menu).
   * @default true
   */
  hideable?: boolean | undefined;
  /**
   * The column can be pinned with `columnPinning`.
   * @default true
   */
  pinnable?: boolean | undefined;
  /**
   * Value the footer shows for the column over the filtered rows. `none` shows no value.
   * @default "none"
   */
  aggregation?: TableAggregation | undefined;
  /**
   * Footer text of the column. Shown instead of the aggregation when set.
   * @default ""
   */
  footer?: string | undefined;
  /**
   * Extra class of the column's header cells.
   * @default ""
   */
  headerClass?: import("../../types").ClassValue | undefined;
  /**
   * Extra class of the column's cells.
   * @default ""
   */
  cellClass?: import("../../types").ClassValue | undefined;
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
  /**
   * Icon name drawn before the first cell's text. Empty draws none.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Colour of the row's icon. Unset, the icon takes the text colour.
   * @default ""
   */
  iconColor?: string | undefined;
  /**
   * Tree depth (0 at the top). The first cell moves right by the tree step per level.
   * @default 0
   */
  depth?: number | undefined;
  /**
   * The row has children: draws the expand chevron.
   * @default false
   */
  expandable?: boolean | undefined;
  /**
   * The chevron state: pointing down when true.
   * @default false
   */
  expanded?: boolean | undefined;
  /**
   * A row dragged with `rowDraggable` can be dropped on this row.
   * @default false
   */
  dropTarget?: boolean | undefined;
  /**
   * Extra class of the row.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Items of the row's actions menu, shown by `rowMenu`. Picking one calls `rowActionSelected`.
   * @default []
   */
  actions?: TableRowAction[] | undefined;
  /**
   * Cells of this row that span columns or rows. Each names a column id.
   * @default []
   */
  spans?: TableCellSpan[] | undefined;
}

export interface TableCellData {
  /**
   * Row id of the cell.
   * @default ""
   */
  rowId?: string | undefined;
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
  /**
   * The row the cell is in.
   * @default {}
   */
  row?: TableDataRow | undefined;
  /**
   * The column the cell is in.
   * @default {}
   */
  column?: TableColumn | undefined;
}

export interface TableSort {
  /**
   * Column id being sorted.
   * @default ""
   */
  column?: string | undefined;
  /**
   * Sort direction: descending when true.
   * @default false
   */
  descending?: boolean | undefined;
}

export interface TableColumnFilter {
  /**
   * Column id the filter applies to.
   * @default ""
   */
  column?: string | undefined;
  /**
   * Text the column's cell must contain. Empty means no filter.
   * @default ""
   */
  value?: string | undefined;
}

export interface TableCellSpan {
  /**
   * Column the span starts in.
   * @default ""
   */
  columnId?: string | undefined;
  /**
   * Number of columns the cell covers.
   * @default 1
   */
  colspan?: number | undefined;
  /**
   * Number of rows the cell covers.
   * @default 1
   */
  rowspan?: number | undefined;
}

export interface TableRowAction {
  /**
   * Action id, sent with `rowActionSelected`.
   * @default ""
   */
  id?: string | undefined;
  /**
   * Text of the menu item.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Icon name of the menu item. Empty draws none.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * The item cannot be picked.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * The item is drawn in the error colour.
   * @default false
   */
  destructive?: boolean | undefined;
}

export interface TableFooterData {
  /**
   * Column the footer cell belongs to.
   * @default ""
   */
  columnId?: string | undefined;
  /**
   * Text of the footer: the column's footer, or its aggregation.
   * @default ""
   */
  value?: string | undefined;
}

export interface TableGroup {
  /**
   * Column the group is made by.
   * @default ""
   */
  columnId?: string | undefined;
  /**
   * Text of the group's value.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Group depth (0 at the top).
   * @default 0
   */
  depth?: number | undefined;
  /**
   * Number of rows in the group.
   * @default 0
   */
  count?: number | undefined;
}

export interface TableColumnPinning {
  /**
   * Column ids pinned to the left edge, in order.
   * @default []
   */
  left?: string[] | undefined;
  /**
   * Column ids pinned to the right edge, in order.
   * @default []
   */
  right?: string[] | undefined;
}

export interface TableRowPinning {
  /**
   * Row ids pinned to the top, in order.
   * @default []
   */
  top?: string[] | undefined;
  /**
   * Row ids pinned to the bottom, in order.
   * @default []
   */
  bottom?: string[] | undefined;
}

export interface TableCellRef {
  /**
   * Row id of the cell. Empty for no cell.
   * @default ""
   */
  rowId?: string | undefined;
  /**
   * Column id of the cell.
   * @default ""
   */
  columnId?: string | undefined;
}

export interface TablePagination {
  /**
   * Page shown, from 0. Clamped to the last page.
   * @default 0
   */
  pageIndex?: number | undefined;
  /**
   * Rows to a page. 0 shows every row.
   * @default 0
   */
  pageSize?: number | undefined;
}
// END GENERATED from spec/components/Table.json
