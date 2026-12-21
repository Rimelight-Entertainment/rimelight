// BEGIN GENERATED from spec/components/Stat.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Stat`, generated from spec/components/Stat.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
/**
 */
export type DeltaDirection = "up" | "down" | "flat";

export interface StatProps {
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default ""
   */
  value?: string | undefined;
  /**
   * Empty hides the delta row.
   * @default ""
   */
  delta?: string | undefined;
  /**
   * @default "flat"
   */
  direction?: DeltaDirection | undefined;
  /**
   * Empty hides the caption.
   * @default ""
   */
  caption?: string | undefined;
}
// END GENERATED from spec/components/Stat.json
