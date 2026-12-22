import type { InferThemeProps } from "../../resolver";
import type { RLInputTheme } from "../../themes.generated";
import type { RLInputPinTheme } from "../../themes.generated";

export type RLInputPinProps = Omit<
  InferThemeProps<typeof RLInputPinTheme>,
  "onInput" | "onChange" | "onKeyDown"
> & {
  /**
   * Size of each digit cell, matching `RLInput`.
   * @default "md"
   */
  size?: InferThemeProps<typeof RLInputTheme>["size"];
  /**
   * Number of digit cells.
   * @default 4
   */
  length?: number;
  /**
   * Controlled value. Omit to let the component manage its own value.
   * @default undefined
   */
  value?: string;
  /**
   * Called with the new value whenever a digit changes.
   * @default undefined
   */
  onUpdateValue?: (value: string) => void;
  /**
   * Form field name. Each cell is submitted as `${name}-${index}`.
   * @default undefined
   */
  name?: string;
  /**
   * Disabled state.
   * @default false
   */
  disabled?: boolean;
  /**
   * Required state applied to every cell.
   * @default false
   */
  required?: boolean;
  /**
   * Accepted characters: digits only, letters and digits, or any text.
   * @default "numeric"
   */
  type?: "text" | "numeric" | "alphanumeric";
  /**
   * Accessible label for the group of cells. Falls back to the localized "One-time code" label.
   * @default undefined
   */
  "aria-label"?: string | undefined;
  /**
   * Element ID that labels the group of cells.
   * @default undefined
   */
  "aria-labelledby"?: string | undefined;
  /**
   * Element ID that describes the group of cells.
   * @default undefined
   */
  "aria-describedby"?: string | undefined;
  /**
   * Native input event handler, called for each cell.
   * @default undefined
   */
  onInput?: (e: InputEvent & { currentTarget: HTMLInputElement }) => void;
  /**
   * Native keydown event handler, called for each cell.
   * @default undefined
   */
  onKeyDown?: (e: KeyboardEvent & { currentTarget: HTMLInputElement }) => void;
  /**
   * Called with the full code once every cell is filled.
   * @default undefined
   */
  onComplete?: (value: string) => void;
};

// BEGIN GENERATED from spec/components/InputPin.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `InputPin`, generated from spec/components/InputPin.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface InputPinProps {
  /**
   * Number of cells.
   * @default 4
   */
  length?: number | undefined;
  /**
   * Accepted characters.
   * @default "numeric"
   */
  type?: "numeric" | "text" | "alphanumeric" | undefined;
  /**
   * Entered characters. Controlled with `onUpdateValue`.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Form field name.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Cell size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Blocks editing.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Marks the field as required for the form.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Accessible group name.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Content rendered after the pin cells.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires on each edit.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Fires when every cell is filled.
   */
  onComplete?: ((value: string) => void) | undefined;
}
// END GENERATED from spec/components/InputPin.json
