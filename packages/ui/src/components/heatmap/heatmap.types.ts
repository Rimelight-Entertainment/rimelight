import type { InferThemeProps } from "../../resolver";
import type { RLHeatmapTheme } from "../../themes.generated";

/**
 * A grid of day cells: a filled cell is a day that is done, and a press on a cell reports its date.
 */
export type RLHeatmapProps = InferThemeProps<typeof RLHeatmapTheme> & HeatmapProps;

// BEGIN GENERATED from spec/components/Heatmap.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Heatmap`, generated from spec/components/Heatmap.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface HeatmapProps {
  /**
   * The rows, top to bottom. Each row holds its days in order.
   * @default []
   */
  weeks?: HeatmapWeek[] | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `HeatmapUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * A cell was pressed. The caller toggles that day.
   */
  onPicked?: ((date: string) => void) | undefined;
}

export interface HeatmapDay {
  /**
   * The day as YYYY-MM-DD. The cell's accessible name and the value the picked event reports.
   */
  date?: string | undefined;
  /**
   * The day of the month, for a visible label if the caller shows one.
   */
  label?: string | undefined;
  /**
   * The day is done: the cell is filled.
   */
  done?: boolean | undefined;
}

export interface HeatmapWeek {
  /**
   * The cells of this row, in order.
   */
  days?: HeatmapDay[] | undefined;
}
// END GENERATED from spec/components/Heatmap.json
