import type { InferThemeProps } from "../../resolver";
import type { RLChartTheme } from "../../themes.generated";

export type RLChartProps = InferThemeProps<typeof RLChartTheme> &
  Pick<
    ChartProps,
    "colour" | "yMin" | "yMax" | "unit" | "xLabelEvery" | "emptyText" | "accessibleName"
  > & {
    /**
     * Chart type to render.
     *
     * @default "bar"
     */
    type?: "bar" | "line" | "pie" | "area" | "donut";
    /**
     * Data points to plot.
     *
     * @default []
     */
    data?: ChartDataPoint[];
    /**
     * Title rendered above the chart. Also used as the accessible name of line and area charts.
     */
    title?: string;
    /**
     * Height of the plot area in pixels.
     *
     * @default 280
     */
    plotHeight?: number;
    /** The root element owns its styling; `style` is not accepted. */
    style?: never;
  };

// BEGIN GENERATED from spec/components/Chart.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Chart`, generated from spec/components/Chart.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChartProps {
  /**
   * Chart type to render.
   * @default "bar"
   */
  type?: "bar" | "line" | "pie" | "area" | "donut" | undefined;
  /**
   * Data points to plot.
   * @default null
   */
  data?: ChartDataPoint[] | undefined;
  /**
   * Title rendered above the chart. Also used as the accessible name of line and area charts.
   * @default null
   */
  title?: string | undefined;
  /**
   * Height of the plot area in pixels. Slint takes it as plot-height: a component's own height cannot be a property there.
   * @default 280
   */
  plotHeight?: number | undefined;
  /**
   * Colour of the bars, line and area. A point with its own color keeps it. Unset takes the first series colour.
   * @default null
   */
  colour?: string | undefined;
  /**
   * Bottom of the value range.
   * @default 0
   */
  yMin?: number | undefined;
  /**
   * Top of the value range. 0 scales the range to the largest value.
   * @default 0
   */
  yMax?: number | undefined;
  /**
   * Suffix for the tooltip value, for example "kg" or "%".
   * @default ""
   */
  unit?: string | undefined;
  /**
   * Show every nth x label. 1 shows all.
   * @default 1
   */
  xLabelEvery?: number | undefined;
  /**
   * Shown in the plot when there are no points.
   * @default "No data yet"
   */
  emptyText?: string | undefined;
  /**
   * Accessible name when there is no title.
   * @default ""
   */
  accessibleName?: string | undefined;
  /**
   * The root element owns its styling; `style` is not accepted.
   * Web only: A CSS style object. The root element owns its styling on both platforms, so Slint has no style prop.
   * @default null
   */
  style?: string | undefined;
  /**
   * Content rendered between the plot and the legend.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}

export interface ChartDataPoint {
  /**
   * Category label.
   */
  label: string;
  /**
   * Value of the point.
   */
  value: number;
  /**
   * Colour of the bar, line point or slice.
   */
  color?: string | undefined;
}
// END GENERATED from spec/components/Chart.json
