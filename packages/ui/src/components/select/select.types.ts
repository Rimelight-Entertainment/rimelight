import type { SlotRenderer, ThemeColor } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLSelectTheme } from "../../themes.generated";

export type SelectVariant = "solid" | "outline" | "soft" | "subtle" | "ghost" | "link";
export type SelectLayout = "default" | "icon";

/**
 * An option. `icon`, `badge` and `avatar` are drawn before the label (the avatar wins over the icon and the badge);
 * `group` puts the option under a heading, one per run of options with the same group.
 */
export interface RLSelectItem extends SelectItem {
  /** Icon name shown before the label. In the trigger, it replaces `leadingIcon` when this item is chosen. */
  icon?: string | undefined;
  /** Initials drawn in a square where the icon would be. Empty means none. */
  badge?: string | undefined;
  /** Group heading shown above the first item of each run with the same group. */
  group?: string | undefined;
  /** Picture shown before the label, round-cropped. Takes precedence over `icon` and `badge` when set. */
  avatar?: string | undefined;
}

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
  items?: (RLSelectItem | string)[] | undefined;

  /**
   * Adds a clear control to the trigger. Backspace and Delete clear the value too.
   * @default false
   */
  clearable?: boolean | undefined;

  /**
   * Largest number of rows the menu shows before it scrolls.
   * @default 8
   */
  maxVisible?: number | undefined;

  /**
   * Window y the menu must stay above. The menu opens above the trigger when there is no room below it. 0 disables the flip.
   * @default 0
   */
  bottomLimit?: number | undefined;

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
  /**
   * Icon shown before the label. In the trigger, replaces `leadingIcon` when this item is chosen.
   */
  icon?: string | undefined;
  /**
   * Initials drawn in a square where the icon would be. Empty means none.
   */
  badge?: string | undefined;
  /**
   * Group heading shown above the first item of each run with the same group.
   */
  group?: string | undefined;
  /**
   * Picture shown before the label, round-cropped where it is drawn. Takes precedence over `icon` and `badge` when set. Empty means none.
   * @default ""
   */
  avatar?: string | undefined;
}
// END GENERATED from spec/components/Select.json

/** An option after normalization: every field is set; `label` and `value` are strings. */
export interface NormalizedItem {
  label: string;
  value: string;
  disabled: boolean;
  icon: string;
  badge: string;
  group: string;
  avatar: string;
}

/** One run of consecutive options that share a group. */
export interface ItemRun {
  group: string;
  items: NormalizedItem[];
}
