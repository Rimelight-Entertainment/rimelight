import type { InferThemeProps } from "../../resolver";
import type { RLTextareaTheme } from "../../themes.generated";

export type RLTextareaProps = Omit<
  InferThemeProps<typeof RLTextareaTheme>,
  "value" | "defaultValue" | "onInput" | "onChange" | "onBlur" | "onFocus" | "onKeyDown" | "ref"
> & {
  /**
   * Controlled text value. Omit for uncontrolled use.
   * @default undefined
   */
  value?: string | undefined;
  /**
   * Called with the next text on each input.
   */
  onUpdateValue?: (value: string) => void;
  /**
   * Shows the error styling.
   * @default false
   */
  invalid?: boolean | undefined;
  /**
   * Text shown while the field is empty.
   * @default undefined
   */
  placeholder?: string | undefined;
  /**
   * Disables the field.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Makes the field read-only.
   * @default false
   */
  readonly?: boolean | undefined;
  /**
   * Marks the field as required.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Form field name.
   * @default undefined
   */
  name?: string | undefined;
  /**
   * Visible line count. Ignored when `autoGrow` is set.
   * @default 4
   */
  rows?: number | undefined;
  /**
   * Grows the field with its content instead of scrolling.
   * @default false
   */
  autoGrow?: boolean | undefined;
  /** Textarea element reference. */
  ref?: HTMLTextAreaElement | ((el: HTMLTextAreaElement) => void);
  /** Native input event on the textarea. */
  onInput?: (event: InputEvent & { currentTarget: HTMLTextAreaElement }) => void;
  /** Native change event on the textarea. */
  onChange?: (event: Event & { currentTarget: HTMLTextAreaElement }) => void;
  /** Native blur event on the textarea. */
  onBlur?: (event: FocusEvent & { currentTarget: HTMLTextAreaElement }) => void;
  /** Native focus event on the textarea. */
  onFocus?: (event: FocusEvent & { currentTarget: HTMLTextAreaElement }) => void;
  /** Native keydown event on the textarea. */
  onKeyDown?: (event: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) => void;
};

// BEGIN GENERATED from spec/components/Textarea.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Textarea`, generated from spec/components/Textarea.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TextareaProps {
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
   * Visible rows. With `autoGrow`, the minimum height.
   * @default 4
   */
  rows?: number | undefined;
  /**
   * Most rows the field grows to when `autoGrow` is set.
   * @default 8
   */
  maxRows?: number | undefined;
  /**
   * Grows with its content up to `maxRows`.
   * @default false
   */
  autoGrow?: boolean | undefined;
  /**
   * Enter submits and Shift+Enter inserts a newline. Used by chat composers.
   * @default false
   */
  submitOnEnter?: boolean | undefined;
  /**
   * Text size and padding token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Shows the error styling.
   * @default false
   */
  invalid?: boolean | undefined;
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
   * Accessible name. Slint `aria-label`.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `TextareaUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * UTF-8 byte offset of the caret. Read-only on Slint, for composer toolbars.
   * @default 0
   */
  cursorOffset?: number | undefined;
  /**
   * UTF-8 byte offset of the selection anchor. Read-only on Slint; equal to cursorOffset when nothing is selected.
   * @default 0
   */
  anchorOffset?: number | undefined;
  /**
   * Number of text rows currently shown.
   * @default null
   */
  visibleRows?: number | undefined;
  /**
   * Fires on each edit.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Fires on Enter when `submitOnEnter` is set.
   */
  onSubmit?: ((value: string) => void) | undefined;
  /**
   * Fires on Escape.
   */
  onCancel?: (() => void) | undefined;
  /**
   * Slint only. Asked on every key press before Enter and Escape are handled. Returns true to take the key (the field then does nothing more with it), for an app's keymap.
   */
  onKeyChord?:
    | ((
        text: string,
        key: string,
        ctrl: boolean,
        alt: boolean,
        shift: boolean,
        meta: boolean,
      ) => void)
    | undefined;
}
// END GENERATED from spec/components/Textarea.json
