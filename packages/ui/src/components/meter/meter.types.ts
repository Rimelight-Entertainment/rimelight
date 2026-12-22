import type { InferThemeProps } from "../../resolver";
import type { RLMeterTheme } from "../../themes.generated";

/**
 * A value within a known range: a measurement such as disk use or a score, not a task in progress.
 */
export type RLMeterProps = InferThemeProps<typeof RLMeterTheme> & MeterProps;

// BEGIN GENERATED from spec/components/Meter.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Meter`, generated from spec/components/Meter.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface MeterProps {
  /**
   * Current value.
   * @default 0
   */
  value?: number | undefined;
  /**
   * Lowest value of the range.
   * @default 0
   */
  min?: number | undefined;
  /**
   * Highest value of the range.
   * @default 1
   */
  max?: number | undefined;
  /**
   * Palette for the fill.
   * @default "primary"
   */
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "info"
    | "success"
    | "warning"
    | "error"
    | "commentary"
    | "ideation"
    | "source"
    | (string & {})
    | undefined;
  /**
   * Accessible name. Web `ariaLabel`; Slint `accessible-name`.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `MeterUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content rendered after the meter bar.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Meter.json
