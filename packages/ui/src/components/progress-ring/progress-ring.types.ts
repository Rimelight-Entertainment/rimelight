// BEGIN GENERATED from spec/components/ProgressRing.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ProgressRing`, generated from spec/components/ProgressRing.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ProgressRingProps {
  /**
   * Fraction of the goal, 0 to 1.
   * @default 0
   */
  value?: number | undefined;
  /**
   * Arc colour. Unset takes the arc slot's border colour from the theme.
   * @default null
   */
  colour?: string | undefined;
  /**
   * Text in the middle of the ring, for example "72 %".
   * @default ""
   */
  centreText?: string | undefined;
  /**
   * Accessible name of the ring.
   * @default ""
   */
  accessibleName?: string | undefined;
  /**
   * Per-slot class overrides, merged over the theme.
   * Web only: Object of class strings per slot; DOM only.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Extra classes on the root element.
   * Web only: CSS class; DOM only.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Content placed by the caller inside the ring.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/ProgressRing.json
