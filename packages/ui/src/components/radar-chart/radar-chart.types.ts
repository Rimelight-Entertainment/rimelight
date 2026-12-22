// BEGIN GENERATED from spec/components/RadarChart.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `RadarChart`, generated from spec/components/RadarChart.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface RadarChartProps {
  /**
   * @default []
   */
  axes?: string[] | undefined;
  /**
   * Ring count. Values run from 0 to steps.
   * @default 5
   */
  steps?: number | undefined;
  /**
   * @default []
   */
  series?: RadarSeries[] | undefined;
  /**
   * @default "No data yet"
   */
  emptyText?: string | undefined;
  /**
   * @default ""
   */
  accessibleName?: string | undefined;
  /**
   * Content rendered inside the chart.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}

export interface RadarSeries {
  /**
   * @default ""
   */
  name?: string | undefined;
  /**
   * @default []
   */
  values?: number[] | undefined;
  /**
   * @default ""
   */
  colour?: string | undefined;
}
// END GENERATED from spec/components/RadarChart.json
