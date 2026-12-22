import type { InferThemeProps } from "../../resolver";
import type { RLColorSliderTheme } from "../../themes.generated";

/**
 * Channel a color slider can control.
 */
export type RLColorSliderChannel =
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
export type RLColorSliderColorSpace = "hsl" | "rgb" | "hsb";

export type RLColorSliderProps = InferThemeProps<typeof RLColorSliderTheme> & {
  /**
   * Channel the slider controls. Required.
   */
  channel: RLColorSliderChannel;
  /**
   * Color space the channel is expressed in.
   * @default "hsl"
   */
  colorSpace?: RLColorSliderColorSpace;
  /**
   * Controlled hex color. Leave undefined for uncontrolled use.
   * @default undefined
   */
  value?: string;
  /**
   * Disables pointer and keyboard interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Reverses the direction of the channel along the track.
   * @default false
   */
  inverted?: boolean;
  /**
   * Form name of the hidden input holding the hex value. No input is rendered when omitted.
   * @default undefined
   */
  name?: string;
  /**
   * Track orientation.
   * @default "horizontal"
   */
  orientation?: "vertical" | "horizontal";
  /**
   * Keyboard and pointer step size in channel units.
   * @default 1
   */
  step?: number;
  /**
   * Accessible name of the slider thumb. Overrides the localized default.
   * @default undefined
   */
  "aria-label"?: string | undefined;
  /**
   * Element id that labels the slider thumb.
   * @default undefined
   */
  "aria-labelledby"?: string | undefined;
  /**
   * Element id that describes the slider thumb.
   * @default undefined
   */
  "aria-describedby"?: string | undefined;
  /**
   * Called with the new hex color on every change.
   * @default undefined
   */
  onUpdateValue?: (val: string) => void;
  /**
   * Called with the final hex color when a pointer drag or key press ends.
   * @default undefined
   */
  onUpdateValueEnd?: (val: string) => void;
};

// BEGIN GENERATED from spec/components/ColorSlider.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ColorSlider`, generated from spec/components/ColorSlider.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ColorSliderProps {
  /**
   * Channel the slider controls. Required.
   * @default null
   */
  channel?: string | undefined;
  /**
   * Color space the channel is expressed in.
   * @default "hsl"
   */
  colorSpace?: string | undefined;
  /**
   * Controlled hex color. Leave undefined for uncontrolled use.
   * @default null
   */
  value?: string | undefined;
  /**
   * Disables pointer and keyboard interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Reverses the direction of the channel along the track.
   * @default false
   */
  inverted?: boolean | undefined;
  /**
   * Form name of the hidden input holding the hex value. No input is rendered when omitted.
   * @default null
   */
  name?: string | undefined;
  /**
   * Track orientation.
   * @default "horizontal"
   */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * Keyboard and pointer step size in channel units.
   * @default 1
   */
  step?: number | undefined;
  /**
   * Accessible name of the slider thumb. Overrides the localized default.
   * @default null
   */
  ariaLabel?: string | undefined;
  /**
   * Element id that describes the slider thumb.
   * @default null
   */
  "aria-describedby"?: string | undefined;
  /**
   * Content rendered after the track and thumb.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called with the new hex color on every change.
   */
  onUpdateValue?: ((val: string) => void) | undefined;
  /**
   * Called with the final hex color when a pointer drag or key press ends.
   */
  onValueChangeEnd?: ((val: string) => void) | undefined;
}
// END GENERATED from spec/components/ColorSlider.json
