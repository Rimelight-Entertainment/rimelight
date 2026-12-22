import type { InferThemeProps } from "../../resolver";
import type { RLColorFieldTheme } from "../../themes.generated";

/**
 * Channel a color field can edit.
 */
export type RLColorFieldChannel =
  | "hue"
  | "saturation"
  | "red"
  | "green"
  | "blue"
  | "alpha"
  | "lightness"
  | "brightness";

/**
 * Color space a channel is expressed in.
 */
export type RLColorFieldColorSpace = "hsl" | "rgb" | "hsb";

export type RLColorFieldProps = InferThemeProps<typeof RLColorFieldTheme> &
  Pick<ColorFieldProps, "onUpdateValue"> & {
    /**
     * Channel edited by the field. Without a channel the field edits the full hex value.
     * @default undefined
     */
    channel?: RLColorFieldChannel;
    /**
     * Color space used to read and write `channel`.
     * @default "hsl"
     */
    colorSpace?: RLColorFieldColorSpace;
    /**
     * Controlled hex value. When set, the field does not keep its own state.
     * @default undefined
     */
    value?: string;
    /**
     * Accessible name of the text input. Use when the field has no visible label.
     * @default undefined
     */
    "aria-label"?: string | undefined;
    /**
     * Element id that labels the text input.
     * @default undefined
     */
    "aria-labelledby"?: string | undefined;
    /**
     * Element id that describes the text input.
     * @default undefined
     */
    "aria-describedby"?: string | undefined;
    /**
     * Called with the new hex value on every change.
     * @default undefined
     */
    onUpdateValue?: (val: string) => void;
    /**
     * Disabled state.
     * @default false
     */
    disabled?: boolean | undefined;
    /**
     * Disables changing the channel with the mouse wheel.
     * @default false
     */
    disableWheelChange?: boolean;
    /**
     * Readonly state.
     * @default false
     */
    readonly?: boolean;
    /**
     * Required state.
     * @default false
     */
    required?: boolean;
    /**
     * Name for forms. Renders a hidden input carrying the hex value.
     * @default undefined
     */
    name?: string;
    /**
     * Placeholder text for the text input.
     * @default undefined
     */
    placeholder?: string;
    /**
     * Increment used by arrow keys and the mouse wheel. Shift multiplies it by 10.
     * @default 1
     */
    step?: number;
    /**
     * Preset hex colours, shown in the swatch's popover under the picker. Picking one sets the colour.
     * @default undefined
     */
    presets?: string[] | undefined;
  };

// BEGIN GENERATED from spec/components/ColorField.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ColorField`, generated from spec/components/ColorField.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ColorFieldProps {
  /**
   * Channel edited by the field. Without a channel the field edits the full hex value.
   * @default null
   */
  channel?: string | undefined;
  /**
   * Color space used to read and write `channel`.
   * @default "hsl"
   */
  colorSpace?: string | undefined;
  /**
   * Controlled hex value. When set, the field does not keep its own state.
   * @default null
   */
  value?: string | undefined;
  /**
   * Disabled state.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Disables changing the channel with the mouse wheel.
   * @default false
   */
  disableWheelChange?: boolean | undefined;
  /**
   * Readonly state.
   * @default false
   */
  readonly?: boolean | undefined;
  /**
   * Required state.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Name for forms. Renders a hidden input carrying the hex value.
   * @default null
   */
  name?: string | undefined;
  /**
   * Placeholder text for the text input.
   * @default null
   */
  placeholder?: string | undefined;
  /**
   * Increment used by arrow keys and the mouse wheel. Shift multiplies it by 10.
   * @default 1
   */
  step?: number | undefined;
  /**
   * Preset hex colours, shown in the swatch's popover under the picker. Picking one sets the colour.
   * @default null
   */
  presets?: string[] | undefined;
  /**
   * Accessible name of the text input. Use when the field has no visible label.
   * @default null
   */
  ariaLabel?: string | undefined;
  /**
   * Element id that describes the text input.
   * @default null
   */
  "aria-describedby"?: string | undefined;
  /**
   * Content rendered after the input.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called with the new hex value on every change.
   */
  onUpdateValue?: ((val: string) => void) | undefined;
}
// END GENERATED from spec/components/ColorField.json
