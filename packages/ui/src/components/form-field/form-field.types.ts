import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLFormFieldTheme } from "../../themes.generated";

export type RLFormFieldProps = InferThemeProps<typeof RLFormFieldTheme> & {
  /**
   * Id of the wrapped control; the label's `for` points at it.
   * @default generated
   */
  id?: string | undefined;
  /**
   * Label text. Ignored when `labelSlot` is set.
   * @default undefined
   */
  label?: string | undefined;
  /**
   * Helper text under the label. Ignored when `descriptionSlot` is set.
   * @default undefined
   */
  description?: string | undefined;
  /**
   * Error message under the control. Ignored when `errorSlot` is set.
   * @default undefined
   */
  error?: string | undefined;
  /**
   * Shows a required asterisk next to the label.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Replaces the label text.
   * @default undefined
   */
  labelSlot?: SlotRenderer;
  /**
   * Replaces the description text.
   * @default undefined
   */
  descriptionSlot?: SlotRenderer;
  /**
   * Replaces the error message.
   * @default undefined
   */
  errorSlot?: SlotRenderer;
  /**
   * Contextual content below the control and error message. Rendered in the `help` slot.
   * @default undefined
   */
  helpSlot?: SlotRenderer;
  /**
   * Inline annotation at the right of the label row. Rendered in the `hint` slot.
   * @default undefined
   */
  hintSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/FormField.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `FormField`, generated from spec/components/FormField.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface FormFieldProps {
  /**
   * Label text.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Text under the control, shown while there is no error.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Error message. Replaces the description while set.
   * @default ""
   */
  error?: string | undefined;
  /**
   * Shows the required marker.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Label and text size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `FormFieldUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Output, true while `error` is set. The caller ORs it with its own flag for the child control (`invalid: field.invalid || own-flag`). Web: `useFormFieldInvalid()` gives the same value as an accessor.
   * @default false
   */
  invalid?: boolean | undefined;
  /**
   * The control.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Extra text beside the label.
   */
  hintSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/FormField.json
