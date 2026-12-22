import type { InferThemeProps } from "../../resolver";
import type { RLSliderTheme } from "../../themes.generated";

export type RLSliderProps = Omit<
  InferThemeProps<typeof RLSliderTheme>,
  "value" | "defaultValue" | "onChange" | "orientation"
> &
  Pick<SliderProps, "showRange" | "rangeStart" | "rangeEnd" | "rangeColor" | "controlled"> & {
    /**
     * Controlled value. Omit for uncontrolled use.
     *
     * @default undefined
     */
    value?: number | undefined;
    /**
     * Called with the next value on each change.
     */
    onUpdateValue?: (value: number) => void;
    /**
     * Smallest selectable value.
     *
     * @default 0
     */
    min?: number | undefined;
    /**
     * Largest selectable value.
     *
     * @default 100
     */
    max?: number | undefined;
    /**
     * Distance between selectable values.
     *
     * @default 1
     */
    step?: number | undefined;
    /**
     * Form field name for the underlying range input.
     *
     * @default undefined
     */
    name?: string | undefined;
    /**
     * Axis the slider runs along.
     *
     * @default "horizontal"
     */
    orientation?: "horizontal" | "vertical";
    /**
     * Disables the slider.
     *
     * @default false
     */
    disabled?: boolean;
    /**
     * Accessible name of the range input.
     *
     * @default undefined
     */
    "aria-label"?: string;
    /**
     * Id of the element labelling the range input.
     *
     * @default undefined
     */
    "aria-labelledby"?: string;
    /**
     * Id of the element describing the range input.
     *
     * @default undefined
     */
    "aria-describedby"?: string;
  };

// BEGIN GENERATED from spec/components/Slider.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Slider`, generated from spec/components/Slider.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SliderProps {
  /**
   * Current value. Controlled with `onUpdateValue`.
   * @default 0
   */
  value?: number | undefined;
  /**
   * Lowest value.
   * @default 0
   */
  min?: number | undefined;
  /**
   * Highest value.
   * @default 100
   */
  max?: number | undefined;
  /**
   * Step size.
   * @default 1
   */
  step?: number | undefined;
  /**
   * Direction.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Palette for the filled track.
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
   * Form field name.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Shows the current value next to the slider.
   * @default false
   */
  showValue?: boolean | undefined;
  /**
   * Unit shown after the value (for example "%").
   * @default ""
   */
  valueSuffix?: string | undefined;
  /**
   * Blocks interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Draws a band on the track from rangeStart to rangeEnd (a trim range).
   * @default false
   */
  showRange?: boolean | undefined;
  /**
   * Start of the band drawn when showRange is set, in value units.
   * @default 0
   */
  rangeStart?: number | undefined;
  /**
   * End of the band drawn when showRange is set, in value units.
   * @default 100
   */
  rangeEnd?: number | undefined;
  /**
   * Colour of the range band. Empty means the theme's range colour.
   * @default ""
   */
  rangeColor?: string | undefined;
  /**
   * The light-on-dark look for a picture or video stage.
   * @default false
   */
  onStage?: boolean | undefined;
  /**
   * The caller drives value from a binding: the slider does not write value, and the caller sets it in updateValue.
   * @default false
   */
  controlled?: boolean | undefined;
  /**
   * True while the component holds keyboard focus.
   * @default false
   */
  hasFocus?: boolean | undefined;
  /**
   * Fires while dragging.
   */
  onUpdateValue?: ((value: number) => void) | undefined;
  /**
   * Fires when the user releases the thumb.
   */
  onValueCommit?: ((value: number) => void) | undefined;
}
// END GENERATED from spec/components/Slider.json
