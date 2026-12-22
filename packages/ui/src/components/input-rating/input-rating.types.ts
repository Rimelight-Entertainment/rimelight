import type { InferThemeProps } from "../../resolver";
import type { RLInputRatingTheme } from "../../themes.generated";

export type RLInputRatingProps = Omit<
  InferThemeProps<typeof RLInputRatingTheme>,
  "size" | "orientation" | "disabled" | "readonly"
> &
  Pick<InputRatingProps, "onUpdateValue"> & {
    /**
     * Size of each rating item.
     * @default "md"
     */
    size?: "xs" | "sm" | "md" | "lg" | "xl";
    /**
     * Layout direction of the rating items.
     * @default "horizontal"
     */
    orientation?: "horizontal" | "vertical";
    /**
     * Disabled state. Blocks interaction.
     * @default false
     */
    disabled?: boolean;
    /**
     * Readonly state. Shows the value without allowing changes.
     * @default false
     */
    readonly?: boolean;
    /**
     * Required state. Applies to the hidden form input.
     * @default false
     */
    required?: boolean;
    /**
     * Name for form submission (hidden input).
     * @default undefined
     */
    name?: string;
    /**
     * Icon name (string icon) for filled items.
     * @default "star"
     */
    icon?: string;
    /**
     * Icon name (string icon) for empty items. Falls back to `icon`.
     * @default undefined
     */
    emptyIcon?: string;
    /**
     * Controlled value. Leave `undefined` for uncontrolled use.
     * @default undefined
     */
    value?: number;
    /**
     * Called with the next value when the user changes the rating.
     * @default undefined
     */
    onUpdateValue?: (value: number) => void;
    /**
     * Number of rating items.
     * @default 5
     */
    length?: number;
    /**
     * Value increment per step. Use `0.5` for half steps.
     * @default 1
     */
    step?: number;
    /**
     * Clicking the current value clears the rating to `0`.
     * @default false
     */
    clearable?: boolean;
    /**
     * Previews the value under the pointer on hover.
     * @default false
     */
    hoverable?: boolean;
  };

// BEGIN GENERATED from spec/components/InputRating.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `InputRating`, generated from spec/components/InputRating.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface InputRatingProps {
  /**
   * Size of each rating item.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Layout direction of the rating items.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Disabled state. Blocks interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Readonly state. Shows the value without allowing changes.
   * @default false
   */
  readonly?: boolean | undefined;
  /**
   * Required state. Applies to the hidden form input.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Name for form submission (hidden input).
   * @default null
   */
  name?: string | undefined;
  /**
   * Icon name (string icon) for filled items.
   * @default "star"
   */
  icon?: string | undefined;
  /**
   * Icon name (string icon) for empty items. Falls back to `icon`.
   * @default null
   */
  emptyIcon?: string | undefined;
  /**
   * Controlled value. Leave `undefined` for uncontrolled use.
   * @default 0
   */
  value?: number | undefined;
  /**
   * Number of rating items.
   * @default 5
   */
  length?: number | undefined;
  /**
   * Value increment per step. Use `0.5` for half steps.
   * @default 1
   */
  step?: number | undefined;
  /**
   * Clicking the current value clears the rating to `0`.
   * @default false
   */
  clearable?: boolean | undefined;
  /**
   * Previews the value under the pointer on hover.
   * @default false
   */
  hoverable?: boolean | undefined;
  /**
   * Content rendered after the rating control.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called with the next value when the user changes the rating.
   */
  onUpdateValue?: ((value: number) => void) | undefined;
}
// END GENERATED from spec/components/InputRating.json
