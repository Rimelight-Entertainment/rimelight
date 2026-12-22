import type { InferThemeProps } from "../../resolver";
import type { RLColorPickerTheme } from "../../themes.generated";

/**
 * Props for `RLColorPicker`. Combines a color area, a hue slider, and a hex field around one color.
 */
export type RLColorPickerProps = InferThemeProps<typeof RLColorPickerTheme> &
  Pick<ColorPickerProps, "onUpdateValue" | "presets"> & {
    /**
     * Controlled hex color. Leave undefined to let the picker manage its own color.
     * @default undefined
     */
    value?: string | undefined;
    /**
     * Called with the new hex color on every change.
     * @default undefined
     */
    onUpdateValue?: ((value: string) => void) | undefined;
    /**
     * Disables every control.
     * @default false
     */
    disabled?: boolean | undefined;
    /**
     * Accessible name for the picker group.
     * @default "Color picker"
     */
    "aria-label"?: string | undefined;
  };

// BEGIN GENERATED from spec/components/ColorPicker.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ColorPicker`, generated from spec/components/ColorPicker.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ColorPickerProps {
  /**
   * Controlled hex color. Leave undefined to let the picker manage its own color.
   * @default "#ff0000"
   */
  value?: string | undefined;
  /**
   * Disables every control.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name for the picker group.
   * @default "Color picker"
   */
  ariaLabel?: string | undefined;
  /**
   * Preset hex colours, shown as a small row of ColorSwatch cells. Picking one sets the colour and fires updateValue.
   * @default []
   */
  presets?: string[] | undefined;
  /**
   * Called with the new hex color on every change.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
}
// END GENERATED from spec/components/ColorPicker.json
