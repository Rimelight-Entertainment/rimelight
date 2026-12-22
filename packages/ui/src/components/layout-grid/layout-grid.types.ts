import type { InferThemeProps } from "../../resolver";
import type { RLLayoutGridTheme } from "../../themes.generated";

export type RLLayoutGridProps = InferThemeProps<typeof RLLayoutGridTheme> & {
  /**
   * Number of columns at the base breakpoint.
   *
   * @default 4
   */
  cols?: number;
  /**
   * Number of columns at the sm breakpoint.
   *
   * @default 4
   */
  smCols?: number;
  /**
   * Number of columns at the md breakpoint.
   *
   * @default 8
   */
  mdCols?: number;
  /**
   * Number of columns at the lg breakpoint.
   *
   * @default 12
   */
  lgCols?: number;
  /**
   * Number of columns at the xl breakpoint.
   *
   * @default 12
   */
  xlCols?: number;
  /**
   * Minimum viewport width in pixels for the sm breakpoint.
   *
   * @default 640
   */
  smBreakpoint?: number;
  /**
   * Minimum viewport width in pixels for the md breakpoint.
   *
   * @default 768
   */
  mdBreakpoint?: number;
  /**
   * Minimum viewport width in pixels for the lg breakpoint.
   *
   * @default 1024
   */
  lgBreakpoint?: number;
  /**
   * Minimum viewport width in pixels for the xl breakpoint.
   *
   * @default 1280
   */
  xlBreakpoint?: number;
  /**
   * Gutter between columns in rem, one value per breakpoint or a single value for all.
   *
   * @default [0.75, 1, 1.5, 2, 2]
   */
  gutter?: number | number[];
  /**
   * Outer margin in rem, one value per breakpoint or a single value for all.
   *
   * @default [0.75, 1, 1.5, 2, 2]
   */
  margin?: number | number[];
  /**
   * Color of the main column guides.
   *
   * @default "var(--rl-error-500)"
   */
  gridColor?: string;
  /**
   * Opacity of the main column guide background.
   *
   * @default 0.1
   */
  gridOpacity?: number;
  /**
   * Maximum width of the main container in px, or a value containing `vw`.
   *
   * @default "1440px"
   */
  containerMaxWidth?: string;
  /**
   * Maximum width of the inner (content) region in px, or a value containing `vw`.
   *
   * @default "768px"
   */
  innerMaxWidth?: string;
  /**
   * Color of the columns that fall inside the inner region.
   *
   * @default "var(--rl-success-500)"
   */
  innerGridColor?: string;
  /**
   * Opacity of the inner column background.
   *
   * @default 0.1
   */
  innerGridOpacity?: number;
  /**
   * Whether the inner column background is painted.
   *
   * @default true
   */
  showInnerBackground?: boolean;
  /**
   * Whether the main column background is painted.
   *
   * @default true
   */
  showBackground?: boolean;
  /**
   * Whether full-width columns are drawn outside the main container.
   *
   * @default true
   */
  showFullWidth?: boolean;
  /**
   * Color of the full-width columns drawn outside the main container.
   *
   * @default "var(--rl-info-500)"
   */
  fullWidthGridColor?: string;
  /**
   * Opacity of the full-width column background.
   *
   * @default 0.05
   */
  fullWidthGridOpacity?: number;
  /**
   * Whether the full-width column background is painted.
   *
   * @default true
   */
  showFullWidthBackground?: boolean;
  /**
   * Stacking order of the overlay.
   *
   * @default 1000
   */
  zIndex?: number;
  /**
   * Keyboard shortcut that toggles the overlay.
   *
   * @default "meta_shift_g"
   */
  shortcut?: string;
  /**
   * Render only in development builds.
   *
   * @default true
   */
  devOnly?: boolean;
  /**
   * Whether the overlay is drawn. Starts hidden. Set it to hold the visibility in the app (controlled); unset,
   * the component keeps its own state. The shortcut toggles it either way.
   *
   * @default false
   */
  overlayVisible?: boolean;
  /**
   * Fires when the overlay is shown or hidden, with the new visibility. Bind it with `overlayVisible`.
   */
  onUpdateOverlayVisible?: (visible: boolean) => void;
};

export type GridBreakpoint = "base" | "sm" | "md" | "lg" | "xl";

export interface GridLine {
  color: string;
  opacity: number;
  background: boolean;
}

export type GridColumnStyle = Record<`--rl-${string}`, string>;

export interface GridMetricsInput {
  width: number;
  fontSize: number;
  /** Minimum viewport width per breakpoint, indexed base..xl. */
  thresholds: readonly number[];
  /** Column count per breakpoint, indexed base..xl. */
  columns: readonly number[];
  /** Gutter in rem per breakpoint, indexed base..xl. */
  gutter: readonly number[];
  /** Margin in rem per breakpoint, indexed base..xl. */
  margin: readonly number[];
  containerMaxWidth: string;
  innerMaxWidth: string;
  grid: GridLine;
  inner: GridLine;
  fullWidth: GridLine;
  showFullWidth: boolean;
}

export interface GridMetrics {
  breakpoint: GridBreakpoint;
  threshold: number;
  width: number;
  colCount: number;
  gutterPx: number;
  marginPx: number;
  colWidth: number;
  containerMaxWidth: string;
  totalCols: number;
  innerColumns: GridColumnStyle[];
  outerColumns: GridColumnStyle[];
}

// BEGIN GENERATED from spec/components/LayoutGrid.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `LayoutGrid`, generated from spec/components/LayoutGrid.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface LayoutGridProps {
  /**
   * Number of columns at the base breakpoint.
   * @default 4
   */
  cols?: number | undefined;
  /**
   * Number of columns at the sm breakpoint.
   * @default 4
   */
  smCols?: number | undefined;
  /**
   * Number of columns at the md breakpoint.
   * @default 8
   */
  mdCols?: number | undefined;
  /**
   * Number of columns at the lg breakpoint.
   * @default 12
   */
  lgCols?: number | undefined;
  /**
   * Number of columns at the xl breakpoint.
   * @default 12
   */
  xlCols?: number | undefined;
  /**
   * Minimum viewport width in pixels for the sm breakpoint.
   * @default 640
   */
  smBreakpoint?: number | undefined;
  /**
   * Minimum viewport width in pixels for the md breakpoint.
   * @default 768
   */
  mdBreakpoint?: number | undefined;
  /**
   * Minimum viewport width in pixels for the lg breakpoint.
   * @default 1024
   */
  lgBreakpoint?: number | undefined;
  /**
   * Minimum viewport width in pixels for the xl breakpoint.
   * @default 1280
   */
  xlBreakpoint?: number | undefined;
  /**
   * Gutter between columns in rem, one value per breakpoint or a single value for all.
   * @default null
   */
  gutter?: number[] | undefined;
  /**
   * Outer margin in rem, one value per breakpoint or a single value for all.
   * @default null
   */
  margin?: number[] | undefined;
  /**
   * Color of the main column guides.
   * @default "var(--rl-error-500)"
   */
  gridColor?: string | undefined;
  /**
   * Opacity of the main column guide background.
   * @default 0.1
   */
  gridOpacity?: number | undefined;
  /**
   * Maximum width of the main container in px, or a value containing `vw`.
   * @default "1440px"
   */
  containerMaxWidth?: number | undefined;
  /**
   * Maximum width of the inner (content) region in px, or a value containing `vw`.
   * @default "768px"
   */
  innerMaxWidth?: number | undefined;
  /**
   * Color of the columns that fall inside the inner region.
   * @default "var(--rl-success-500)"
   */
  innerGridColor?: string | undefined;
  /**
   * Opacity of the inner column background.
   * @default 0.1
   */
  innerGridOpacity?: number | undefined;
  /**
   * Whether the inner column background is painted.
   * @default true
   */
  showInnerBackground?: boolean | undefined;
  /**
   * Whether the main column background is painted.
   * @default true
   */
  showBackground?: boolean | undefined;
  /**
   * Whether full-width columns are drawn outside the main container.
   * @default true
   */
  showFullWidth?: boolean | undefined;
  /**
   * Color of the full-width columns drawn outside the main container.
   * @default "var(--rl-info-500)"
   */
  fullWidthGridColor?: string | undefined;
  /**
   * Opacity of the full-width column background.
   * @default 0.05
   */
  fullWidthGridOpacity?: number | undefined;
  /**
   * Whether the full-width column background is painted.
   * @default true
   */
  showFullWidthBackground?: boolean | undefined;
  /**
   * Stacking order of the overlay.
   * @default 1000
   */
  zIndex?: number | undefined;
  /**
   * Keyboard shortcut that toggles the overlay.
   * @default "meta_shift_g"
   */
  shortcut?: string | undefined;
  /**
   * Render only in development builds.
   * @default true
   */
  devOnly?: boolean | undefined;
  /**
   * Whether the overlay is drawn. Starts hidden. Set it to hold the visibility in the app (controlled); unset, the component keeps its own state. The shortcut toggles it either way.
   * @default false
   */
  overlayVisible?: boolean | undefined;
  /**
   * Fires when the shortcut (or `toggle()` on Slint) shows or hides the overlay, with the new visibility.
   */
  onUpdateOverlayVisible?: ((visible: boolean) => void) | undefined;
}
// END GENERATED from spec/components/LayoutGrid.json
