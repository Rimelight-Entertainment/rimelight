import type { InferThemeProps } from "../../resolver";
import type { RLChartTheme } from "../../themes.generated";

export type RLChartProps = InferThemeProps<typeof RLChartTheme> & {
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
   * Height of the chart area in pixels.
   *
   * @default 280
   */
  height?: number;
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
   * Height of the chart area in pixels.
   * @default 280
   */
  height?: number | undefined;
  /**
   * The root element owns its styling; `style` is not accepted.
   * @default null
   */
  style?: string | undefined;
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
