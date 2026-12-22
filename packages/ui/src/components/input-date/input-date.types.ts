import type { InferThemeProps } from "../../resolver";
import type { RLInputTheme } from "../../themes.generated";
import type { RLInputDateTheme } from "../../themes.generated";

export type RLInputDateProps = Omit<
  InferThemeProps<typeof RLInputDateTheme>,
  "onInput" | "onChange" | "onBlur" | "onFocus" | "onKeyDown" | "ref"
> & {
  /**
   * Size of the input, matching `RLInput`.
   * @default "md"
   */
  size?: InferThemeProps<typeof RLInputTheme>["size"];
  /**
   * Date value in `YYYY-MM-DD` format.
   * @default undefined
   */
  value?: string;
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
   * Earliest selectable date in `YYYY-MM-DD` format.
   * @default undefined
   */
  min?: string;
  /**
   * Latest selectable date in `YYYY-MM-DD` format.
   * @default undefined
   */
  max?: string;
  /**
   * Step interval in days.
   * @default undefined
   */
  step?: number;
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
   * Native `input` event handler.
   * @default undefined
   */
  onInput?: (e: InputEvent & { currentTarget: HTMLInputElement }) => void;
  /**
   * Called with the new value when the user changes the date.
   * @default undefined
   */
  onUpdateValue?: (value: string) => void;
  /**
   * Native `blur` event handler.
   * @default undefined
   */
  onBlur?: (e: FocusEvent & { currentTarget: HTMLInputElement }) => void;
  /**
   * Native `focus` event handler.
   * @default undefined
   */
  onFocus?: (e: FocusEvent & { currentTarget: HTMLInputElement }) => void;
  /**
   * Native `keydown` event handler.
   * @default undefined
   */
  onKeyDown?: (e: KeyboardEvent & { currentTarget: HTMLInputElement }) => void;
  /**
   * Element or callback ref for the native input.
   * @default undefined
   */
  ref?: HTMLInputElement | ((el: HTMLInputElement) => void);
};

// BEGIN GENERATED from spec/components/InputDate.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `InputDate`, generated from spec/components/InputDate.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface InputDateProps {
  /**
   * ISO date (YYYY-MM-DD), or the range start. Controlled with `onUpdateValue`.
   * @default ""
   */
  value?: string | undefined;
  /**
   * ISO date of the range end when `range` is set. Controlled with `onUpdateValueEnd`.
   * @default ""
   */
  valueEnd?: string | undefined;
  /**
   * Picks a start and an end date (folds DateRangePicker).
   * @default false
   */
  range?: boolean | undefined;
  /**
   * Earliest allowed ISO date. Empty means none.
   * @default ""
   */
  min?: string | undefined;
  /**
   * Latest allowed ISO date. Empty means none.
   * @default ""
   */
  max?: string | undefined;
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
   * Content rendered after the date input.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the start date changes.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Fires when the end date changes (range only).
   */
  onUpdateValueEnd?: ((valueEnd: string) => void) | undefined;
}
// END GENERATED from spec/components/InputDate.json
