import type { InferThemeProps } from "../../resolver";
import type { RLInputTheme } from "../../themes.generated";
import type { RLInputNumberTheme } from "../../themes.generated";

export type RLInputNumberProps = Omit<
  InferThemeProps<typeof RLInputNumberTheme>,
  "onInput" | "onChange" | "onBlur" | "onFocus" | "onKeyDown"
> & {
  /**
   * Size of the input, matching `RLInput`.
   * @default "md"
   */
  size?: InferThemeProps<typeof RLInputTheme>["size"];
  /**
   * Numeric value. Setting it makes the input controlled.
   * @default undefined
   */
  value?: number | undefined;
  /**
   * Minimum allowed value. Values are clamped to it.
   * @default undefined
   */
  min?: number | undefined;
  /**
   * Maximum allowed value. Values are clamped to it.
   * @default undefined
   */
  max?: number | undefined;
  /**
   * Increment used by the stepper buttons, arrow keys and mouse wheel.
   * @default 1
   */
  step?: number | undefined;
  /**
   * Name for forms.
   * @default undefined
   */
  name?: string;
  /**
   * Placeholder text.
   * @default undefined
   */
  placeholder?: string;
  /**
   * Disabled state.
   * @default false
   */
  disabled?: boolean;
  /**
   * Readonly state.
   * @default false
   */
  readonly?: boolean;
  /**
   * Required field state.
   * @default false
   */
  required?: boolean;
  /**
   * Accessible label applied to the input.
   * @default undefined
   */
  "aria-label"?: string | undefined;
  /**
   * Element ID that labels the input.
   * @default undefined
   */
  "aria-labelledby"?: string | undefined;
  /**
   * Element ID that describes the input.
   * @default undefined
   */
  "aria-describedby"?: string | undefined;
  /**
   * Called with the clamped numeric value when it changes.
   * @default undefined
   */
  onUpdateValue?: (value: number) => void;
  /**
   * Native `input` event handler.
   * @default undefined
   */
  onInput?: (e: InputEvent & { currentTarget: HTMLInputElement }) => void;
  /**
   * Native `keydown` event handler.
   * @default undefined
   */
  onKeyDown?: (e: KeyboardEvent & { currentTarget: HTMLInputElement }) => void;
  /** The input gained focus. */
  onFocused?: (() => void) | undefined;
  /** The input lost focus. */
  onBlurred?: (() => void) | undefined;
};

// BEGIN GENERATED from spec/components/InputNumber.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `InputNumber`, generated from spec/components/InputNumber.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface InputNumberProps {
  /**
   * Current number. Controlled with `onUpdateValue`. An empty field has no equivalent yet (owner decision).
   * @default 0
   */
  value?: number | undefined;
  /**
   * Lowest allowed value. The default is the Slint bound (owner decision: web is unbounded).
   * @default -1000000
   */
  min?: number | undefined;
  /**
   * Highest allowed value. The default is the Slint bound.
   * @default 1000000
   */
  max?: number | undefined;
  /**
   * Amount added or removed by the stepper and arrow keys.
   * @default 1
   */
  step?: number | undefined;
  /**
   * Hint shown while empty.
   * @default ""
   */
  placeholder?: string | undefined;
  /**
   * Form field name.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Control size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Blocks editing.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Shows the value but blocks editing.
   * @default false
   */
  readonly?: boolean | undefined;
  /**
   * Marks the field as required for the form.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Shows the error styling.
   * @default false
   */
  invalid?: boolean | undefined;
  /**
   * Accessible name.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * True while the component holds keyboard focus.
   * @default null
   */
  hasFocus?: boolean | undefined;
  /**
   * The text shown in the field, as the user sees it.
   * @default null
   */
  text?: string | undefined;
  /**
   * Content rendered after the number input.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the value changes by typing, stepping or blur.
   */
  onUpdateValue?: ((value: number) => void) | undefined;
  /**
   * Fires when the field loses focus.
   */
  onBlurred?: (() => void) | undefined;
  /**
   * Fires when the field gains focus.
   */
  onFocused?: (() => void) | undefined;
}
// END GENERATED from spec/components/InputNumber.json
