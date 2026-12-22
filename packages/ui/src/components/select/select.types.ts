import type { SlotRenderer, ThemeColor } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLSelectTheme } from "../../themes.generated";

export type SelectVariant = "solid" | "outline" | "soft" | "subtle" | "ghost" | "link";
export type SelectLayout = "default" | "icon";

export type RLSelectProps = Omit<
  InferThemeProps<typeof RLSelectTheme>,
  "color" | "size" | "variant" | "layout" | "onChange" | "onBlur" | "ref"
> & {
  /**
   * Unique ID for the select element.
   */
  id?: string | undefined;

  /**
   * Form field name.
   */
  name?: string | undefined;

  /**
   * The controlled selected value.
   */
  value?: string | number | (string | number)[] | undefined;

  /**
   * Placeholder option shown when nothing is selected.
   */
  placeholder?: string | undefined;

  /**
   * Whether the select is disabled.
   */
  disabled?: boolean | undefined;

  /**
   * Whether a value is required.
   */
  required?: boolean | undefined;

  /**
   * Whether multiple values can be selected.
   */
  multiple?: boolean | undefined;

  /**
   * Color theme.
   * @default 'primary'
   */
  color?: ThemeColor | undefined;

  /**
   * Size scale.
   * @default 'md'
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;

  /**
   * Visual style.
   * @default 'solid'
   */
  variant?: SelectVariant | undefined;

  /**
   * Layout preset. `icon` renders a compact icon-only control.
   * @default 'default'
   */
  layout?: SelectLayout | undefined;

  /**
   * Option items. Strings or objects with label/value.
   */
  items?: (SelectItem | string)[] | undefined;

  /**
   * Icon name rendered before the selected label.
   */
  leadingIcon?: string | undefined;

  /**
   * Custom leading content, rendered in place of `leadingIcon` when present.
   */
  leadingSlot?: SlotRenderer;

  /**
   * Native change event callback.
   */
  onChange?: (e: Event & { currentTarget: HTMLSelectElement }) => void;

  /**
   * Native blur event callback.
   */
  onBlur?: (e: FocusEvent & { currentTarget: HTMLSelectElement }) => void;

  /**
   * Ref to the native select element.
   */
  ref?: HTMLSelectElement | ((el: HTMLSelectElement) => void) | undefined;
};

// BEGIN GENERATED from spec/components/Select.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Select`, generated from spec/components/Select.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SelectProps {
  /**
   * Value of the selected item. Controlled with `onUpdateValue`.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Choices, in order.
   * @default []
   */
  items?: SelectItem[] | undefined;
  /**
   * Shown when nothing is selected.
   * @default ""
   */
  placeholder?: string | undefined;
  /**
   * Form field name.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Visual style.
   * @default "solid"
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | "link" | undefined;
  /**
   * `icon` shows only the selected icon in the trigger.
   * @default "default"
   */
  layout?: "default" | "icon" | undefined;
  /**
   * Palette.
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
   * Control size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Icon in the trigger, before the label.
   * @default ""
   */
  leadingIcon?: string | undefined;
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
   * Accessible name.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Adds a clear control to the trigger and lets Backspace and Delete clear the value.
   * @default false
   */
  clearable?: boolean | undefined;
  /**
   * Largest number of rows the menu shows before it scrolls.
   * @default 8
   */
  maxVisible?: number | undefined;
  /**
   * Window y the menu must stay above. 0 disables the flip.
   * @default 0
   */
  bottomLimit?: number | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `SelectUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * True while the component holds keyboard focus.
   * @default null
   */
  hasFocus?: boolean | undefined;
  /**
   * The row the keyboard highlights in the open menu, or -1.
   * @default -1
   */
  highlight?: number | undefined;
  /**
   * True while the menu is shown.
   * @default false
   */
  menuOpen?: boolean | undefined;
  /**
   * The index of the chosen item, or -1.
   * @default null
   */
  selectedIndex?: number | undefined;
  /**
   * Custom content before the label. Replaces `leadingIcon`.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the user picks an item.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Fires when the list opens or closes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
}

export interface SelectItem {
  /**
   * Visible label of the option.
   */
  label?: string | undefined;
  /**
   * Value reported when the option is chosen.
   */
  value?: string | number | undefined;
  /**
   * Disables this option.
   */
  disabled?: boolean | undefined;
}
// END GENERATED from spec/components/Select.json
