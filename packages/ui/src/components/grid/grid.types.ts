import type { InferThemeProps } from "../../resolver";
import type { RLGridTheme } from "../../themes.generated";

/** What the Grid hands its children on the web: the cell count, and each cell's style (its stagger). */
export interface RLGridContext {
  count: number;
  cellStyle: (index: number) => import("@solidjs/web").JSX.CSSProperties;
}

export type RLGridProps = Omit<InferThemeProps<typeof RLGridTheme>, "cols" | "children"> &
  Omit<GridProps, "cols" | "children"> & {
    /**
     * Number of columns at the largest breakpoint.
     *
     * @default 2
     */
    cols?: 1 | 2 | 3 | 4 | 5 | 6;
    /**
     * The cells, placed by the caller. A render function called with the Grid's context.
     */
    children?: (ctx: RLGridContext) => import("@solidjs/web").JSX.Element;
  };

// BEGIN GENERATED from spec/components/Grid.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Grid`, generated from spec/components/Grid.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface GridProps {
  /**
   * Number of cells the caller places. The Grid gives each cell its position from its index.
   * @default 0
   */
  count?: number | undefined;
  /**
   * Number of columns at the largest breakpoint. Web: fewer below, by breakpoint. Slint: always this many.
   * @default 2
   */
  cols?: number | undefined;
  /**
   * @default "md"
   */
  gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Lowers every second cell by `staggerOffset`.
   * @default false
   */
  stagger?: boolean | undefined;
  /**
   * How far a staggered (every second) cell is lowered, in px (80 is the web's former 5rem).
   * @default 80
   */
  staggerOffset?: number | undefined;
  /**
   * Height of one cell: the row step. Slint places cells absolutely, so it needs this; the web sizes rows from the cell content.
   * @default 0
   */
  cellHeight?: number | undefined;
  /**
   * Width of one cell, from the Grid element: the width less the padding and the gaps, shared by the columns. Read-only.
   * @default null
   */
  cellWidth?: number | undefined;
  /**
   * Number of rows the cells take, from the Grid element. Read-only.
   * @default 0
   */
  rows?: number | undefined;
  /**
   * The cells, placed by the caller. Web: a render function called with `{ count, cellStyle(index) }`; `cellStyle(index)` is the cell's style (its stagger). Slint: the plain children, placed with `cell-x(index)`, `cell-y(index)` and `cell-width`.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Grid.json
