import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLInputTheme } from "../../themes.generated";

export type RLInputProps = Omit<
  InferThemeProps<typeof RLInputTheme>,
  "onInput" | "onChange" | "onBlur" | "onFocus" | "onKeyDown" | "ref" | "hasLeading" | "hasTrailing"
> & {
  /**
   * Native `autocomplete` hint forwarded to the input element.
   */
  autocomplete?: string | undefined;
  /**
   * Native input type.
   * @default "text"
   */
  type?:
    | "text"
    | "password"
    | "email"
    | "number"
    | "date"
    | "datetime-local"
    | "search"
    | "tel"
    | "url";
  /**
   * The input value.
   * @default ""
   */
  value?: string | number;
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
   * Name for forms.
   * @default undefined
   */
  name?: string;
  /**
   * Required field state.
   * @default false
   */
  required?: boolean;
  /**
   * Invalid state. Renders the error ring.
   * @default false
   */
  invalid?: boolean;
  /**
   * Icon name rendered before the input (string icon). Use `leadingSlot` for custom content.
   * @default undefined
   */
  leadingIcon?: string;
  /**
   * Icon name rendered after the input (string icon). Use `trailingSlot` for custom content.
   * @default undefined
   */
  trailingIcon?: string;
  /**
   * Content rendered before the input. Replaces `leadingIcon` when present.
   * @default undefined
   */
  leadingSlot?: SlotRenderer;
  /**
   * Content rendered after the input. Replaces `trailingIcon` when present.
   * @default undefined
   */
  trailingSlot?: SlotRenderer;
  /**
   * Native input event handlers and ref.
   */
  onInput?: (e: InputEvent & { currentTarget: HTMLInputElement }) => void;
  onChange?: (e: Event & { currentTarget: HTMLInputElement }) => void;
  onBlur?: (e: FocusEvent & { currentTarget: HTMLInputElement }) => void;
  onFocus?: (e: FocusEvent & { currentTarget: HTMLInputElement }) => void;
  onKeyDown?: (e: KeyboardEvent & { currentTarget: HTMLInputElement }) => void;
  ref?: HTMLInputElement | ((el: HTMLInputElement) => void);
};

// BEGIN GENERATED from spec/components/Input.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Input`, generated from spec/components/Input.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface InputProps {
  /**
   * Native input type. `date` and `datetime-local` are removed (InputDate, InputTime).
   * @default "text"
   */
  type?: "text" | "password" | "email" | "number" | "search" | "tel" | "url" | undefined;
  /**
   * Current text. Controlled with `onUpdateValue`.
   * @default ""
   */
  value?: string | undefined;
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
   * Browser autofill hint.
   * Web only: Browser autofill only.
   * @default ""
   */
  autocomplete?: string | undefined;
  /**
   * Control height and text size.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Visual style. `ghost` has no border.
   * @default "solid"
   */
  variant?: "solid" | "ghost" | undefined;
  /**
   * Icon inside the field, before the text.
   * @default ""
   */
  leadingIcon?: string | undefined;
  /**
   * Icon inside the field, after the text.
   * @default ""
   */
  trailingIcon?: string | undefined;
  /**
   * Shows a clear button while the field has text.
   * @default false
   */
  clearable?: boolean | undefined;
  /**
   * With type password, shows the reveal toggle.
   * @default true
   */
  revealable?: boolean | undefined;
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
   * Accessible name. Web `ariaLabel`; Slint `aria-label`.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `InputUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Custom content before the text. Replaces `leadingIcon`.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content after the text. Replaces `trailingIcon`.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires on each edit.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Fires when Enter is pressed.
   */
  onSubmit?: ((value: string) => void) | undefined;
  /**
   * Fires when the field gains focus.
   */
  onFocus?: (() => void) | undefined;
  /**
   * Fires when the field loses focus.
   */
  onBlur?: (() => void) | undefined;
}
// END GENERATED from spec/components/Input.json
