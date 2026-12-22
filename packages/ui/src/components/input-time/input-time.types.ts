import type { InferThemeProps } from "../../resolver";
import type { RLInputProps } from "../input/input.types";
import type { RLInputTimeTheme } from "../../themes.generated";

export type RLInputTimeProps = Omit<
  InferThemeProps<typeof RLInputTimeTheme>,
  "onInput" | "onChange" | "onBlur" | "onFocus" | "onKeyDown" | "ref"
> & {
  /**
   * Control size, shared with `RLInput`.
   * @default "md"
   */
  size?: RLInputProps["size"];
  /**
   * Time value in `HH:mm` or `HH:mm:ss` format.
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
   * Earliest selectable time in `HH:mm` or `HH:mm:ss` format.
   * @default undefined
   */
  min?: string;
  /**
   * Latest selectable time in `HH:mm` or `HH:mm:ss` format.
   * @default undefined
   */
  max?: string;
  /**
   * Step interval in seconds.
   * @default undefined
   */
  step?: number;
  /**
   * Native `input` event handler.
   * @default undefined
   */
  onInput?: (e: InputEvent & { currentTarget: HTMLInputElement }) => void;
  /**
   * Called with the new value when the user changes the time.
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

// BEGIN GENERATED from spec/components/InputTime.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `InputTime`, generated from spec/components/InputTime.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface InputTimeProps {
  /**
   * Time as HH:MM. Controlled with `onUpdateValue`.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Earliest allowed HH:MM. Empty means none.
   * @default ""
   */
  min?: string | undefined;
  /**
   * Latest allowed HH:MM. Empty means none.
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
   * Content rendered after the time input.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the time changes.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
}
// END GENERATED from spec/components/InputTime.json
