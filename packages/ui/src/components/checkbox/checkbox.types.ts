import type { ValidComponent } from "@solidjs/web";
import type { ThemeColor } from "../../types";
import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLCheckboxTheme } from "../../themes.generated";

export type CheckboxLayout = "list" | "card";
export type CheckboxSize = "xs" | "sm" | "md" | "lg" | "xl";
export type CheckboxSide = "start" | "end";

export type RLCheckboxProps = Omit<
  InferThemeProps<typeof RLCheckboxTheme>,
  "checked" | "onChange" | "autofocus" | "ref" | "side" | "hasIndicator"
> & {
  /**
   * Ref to the native checkbox input element.
   */
  ref?: HTMLInputElement | ((el: HTMLInputElement) => void) | undefined;

  /**
   * The element or component this component should render as.
   * @default 'label'
   */
  as?: ValidComponent;

  /**
   * Text label for the checkbox.
   */
  label?: string | undefined;

  /**
   * Description text rendered below the label.
   */
  description?: string | undefined;

  /**
   * Color theme variant.
   * @default 'primary'
   */
  color?: ThemeColor | undefined;

  /**
   * Layout preset of the checkbox container.
   * @default 'list'
   */
  layout?: CheckboxLayout | undefined;

  /**
   * Size scale of the checkbox.
   * @default 'md'
   */
  size?: CheckboxSize | undefined;

  /**
   * Edge the checkbox box sits on relative to the label.
   * @default 'start'
   */
  side?: CheckboxSide | undefined;

  /**
   * Whether the checkbox box is rendered. When `false`, `icon` is rendered above the label instead.
   * @default true
   */
  hasIndicator?: boolean | undefined;

  /**
   * Highlight the ring color like a focus state.
   * @default false
   */
  highlight?: boolean | undefined;

  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) displayed when checked, or above the label when `hasIndicator` is `false`.
   * @default 'check'
   */
  icon?: string | undefined;

  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) displayed when the checkbox is indeterminate.
   * @default 'minus'
   */
  indeterminateIcon?: string | undefined;

  /**
   * When `true`, prevents the user from interacting with the checkbox.
   */
  disabled?: boolean | undefined;

  /**
   * When `true`, indicates that the user must set the value before form submission.
   */
  required?: boolean | undefined;

  /**
   * The name of the field. Submitted with its owning form.
   */
  name?: string | undefined;

  /**
   * The value given as data when submitted with a `name`.
   * @default "on"
   */
  value?: string | number | undefined;

  /**
   * Unique ID for the input element.
   */
  id?: string | undefined;

  /**
   * The controlled checked state of the checkbox.
   */
  checked?: boolean | "indeterminate" | undefined;

  /**
   * Whether the checkbox is in indeterminate state.
   */
  indeterminate?: boolean | undefined;

  /**
   * Whether the checkbox has a `form` owner and the `autofocus` attribute.
   */
  autofocus?: boolean | string | undefined;

  /**
   * ID of the form that owns the checkbox.
   */
  form?: string | undefined;

  /**
   * URL the owning form submits to when this checkbox is the submitter.
   */
  formaction?: string | undefined;

  /**
   * Encoding type used when the owning form is submitted.
   */
  formenctype?:
    | "application/x-www-form-urlencoded"
    | "multipart/form-data"
    | "text/plain"
    | undefined;

  /**
   * HTTP method used when the owning form is submitted.
   */
  formmethod?: "get" | "post" | "dialog" | undefined;

  /**
   * Bypass form validation when the owning form is submitted.
   */
  formnovalidate?: boolean | string | undefined;

  /**
   * Browsing context the owning form submits to.
   */
  formtarget?: string | undefined;

  /**
   * Native change event handler.
   */
  onChange?: ((e: Event & { currentTarget: HTMLInputElement }) => void) | undefined;

  /**
   * Checked state change callback.
   */
  onUpdateChecked?: ((checked: boolean) => void) | undefined;

  /**
   * Replaces the label text. Receives the `label` prop.
   */
  labelSlot?: SlotRenderer<{ label: string | undefined }>;

  /**
   * Replaces the description text. Receives the `description` prop.
   */
  descriptionSlot?: SlotRenderer<{ description: string | undefined }>;
};

// BEGIN GENERATED from spec/components/Checkbox.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Checkbox`, generated from spec/components/Checkbox.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CheckboxProps {
  /**
   * Check state. Controlled with `onUpdateChecked`. Replaces the old boolean `checked` and `indeterminate` props (2026-12-10).
   * @default "unchecked"
   */
  checked?: "unchecked" | "checked" | "indeterminate" | undefined;
  /**
   * Value submitted with the form when checked.
   * @default "on"
   */
  value?: string | undefined;
  /**
   * Form field name.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Visible label.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Text under the label.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Palette for the checked state.
   * @default "primary"
   */
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "info"
    | "success"
    | "warning"
    | "error"
    | "commentary"
    | "ideation"
    | "source"
    | (string & {})
    | undefined;
  /**
   * Box size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Plain row or bordered card.
   * @default "list"
   */
  layout?: "list" | "card" | undefined;
  /**
   * Side of the box relative to the label.
   * @default "start"
   */
  side?: "start" | "end" | undefined;
  /**
   * Shows the check box. Off for label-only selectors.
   * @default true
   */
  hasIndicator?: boolean | undefined;
  /**
   * Highlights the row when checked.
   * @default false
   */
  highlight?: boolean | undefined;
  /**
   * Icon drawn when checked.
   * @default "check"
   */
  icon?: string | undefined;
  /**
   * Icon drawn when indeterminate.
   * @default "minus"
   */
  indeterminateIcon?: string | undefined;
  /**
   * Blocks interaction.
   * @default false
   */
  disabled?: boolean | undefined;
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
   * Accessible name when there is no visible label.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `CheckboxUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * True while the component holds keyboard focus.
   * @default false
   */
  hasFocus?: boolean | undefined;
  /**
   * Custom label content. Replaces `label`.
   */
  labelSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom description content.
   */
  descriptionSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the user toggles the check.
   */
  onUpdateChecked?: ((checked: "unchecked" | "checked" | "indeterminate") => void) | undefined;
}
// END GENERATED from spec/components/Checkbox.json
