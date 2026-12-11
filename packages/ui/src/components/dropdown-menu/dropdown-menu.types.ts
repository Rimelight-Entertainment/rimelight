import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLDropdownMenuTheme } from "../../themes.generated";

export interface DropdownMenuContentOptions {
  /**
   * Horizontal alignment of the menu relative to the trigger.
   *
   * @default "start"
   */
  align?: "start" | "center" | "end" | undefined;
  /**
   * Side of the trigger the menu opens on.
   */
  side?: "top" | "right" | "bottom" | "left" | undefined;
  /**
   * Gap in pixels between the trigger and the menu.
   */
  sideOffset?: number | undefined;
}

export type RLDropdownMenuProps = InferThemeProps<typeof RLDropdownMenuTheme> & {
  /**
   * The menu items array (single level or grouped array).
   */
  items?: MenuItem[] | MenuItem[][] | undefined;
  /**
   * The trigger button label.
   */
  label?: string | undefined;
  /**
   * Trigger button icon name.
   */
  icon?: string | undefined;
  /**
   * Display an arrow alongside the menu.
   *
   * @default false
   */
  hasArrow?: boolean | undefined;
  /**
   * Content options like align and sideOffset.
   */
  body?: DropdownMenuContentOptions | undefined;
  /**
   * Disabled state.
   *
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Controlled open state.
   */
  open?: boolean | undefined;
  /**
   * Trigger content. Used when `triggerSlot` is not set; takes precedence over `label` and `icon`.
   */
  children?: JSX.Element | undefined;
  /**
   * Trigger content. Takes precedence over `children`, `label`, and `icon`.
   */
  triggerSlot?: SlotRenderer | undefined;
  /**
   * Leading element of each row without its own `iconSlot` or `icon`. Receives the item.
   */
  itemIconSlot?: ((item: MenuItem) => JSX.Element) | undefined;
  /**
   * Accessible name of the trigger button.
   */
  "aria-label"?: string | undefined;
  /**
   * Id of the element that labels the trigger button.
   */
  "aria-labelledby"?: string | undefined;
  /**
   * Id of the element that describes the trigger button.
   */
  "aria-describedby"?: string | undefined;
  /**
   * Called whenever the open state changes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
};

// BEGIN GENERATED from spec/components/DropdownMenu.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DropdownMenu`, generated from spec/components/DropdownMenu.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DropdownMenuProps {
  /**
   * Rows of the menu. Separators, labels and checkbox items are rows of type `separator`, `label` and `checkbox`; there are no nested arrays (review O-5).
   * @default []
   */
  items?: MenuItem[] | MenuItem[][] | undefined;
  /**
   * Horizontal alignment of the menu to the trigger.
   * @default "start"
   */
  align?: "start" | "center" | "end" | undefined;
  /**
   * Side of the trigger the menu opens on.
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right" | undefined;
  /**
   * Gap between trigger and menu, px. Web default not documented; 4 chosen (review).
   * @default 4
   */
  sideOffset?: number | undefined;
  /**
   * Draws an arrow from the menu to the trigger. Not in the Slint spike yet.
   * @default false
   */
  hasArrow?: boolean | undefined;
  /**
   * Disables the trigger.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Controlled open state. Bind with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Accessible name of the trigger.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Element id that describes the trigger.
   * Web only: DOM id reference; Slint uses aria-label.
   * @default ""
   */
  "aria-describedby"?: string | undefined;
  /**
   * Element in the page that opens the menu. Required on Slint (typed slot has no default). Replaces the web label, icon and children trigger props.
   */
  triggerSlot?: (ctx: { open: boolean; toggle: () => void }) => import("@solidjs/web").JSX.Element;
  /**
   * Leading element of each row that has no `iconSlot` and no `icon`. Context: the item.
   */
  itemIconSlot?: ((item: MenuItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * A row was chosen. Closes the menu unless the row is a checkbox.
   */
  onSelect?: ((value: string) => void) | undefined;
  /**
   * A checkbox row changed. The menu stays open.
   */
  onUpdateChecked?: ((value: string, checked: boolean) => void) | undefined;
}

export interface MenuItem {
  /**
   * Visible text of the item.
   */
  label?: string | undefined;
  /**
   * Icon name before the label.
   */
  icon?: string | undefined;
  /**
   * Custom element at the start of the row, shown instead of `icon`. Slint renders the `itemIcon` slot.
   */
  iconSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Avatar before the label.
   */
  avatar?: import("../avatar/avatar.types").AvatarProps | undefined;
  /**
   * Shortcut text shown at the end.
   */
  shortcut?: string | undefined;
  /**
   * Key labels shown at the end.
   */
  kbds?: string[] | undefined;
  /**
   * Row kind. `action` runs `onSelect` (a link when `href` is set). `checkbox` and `radio` show a state (`checked`); `radio` rows with the same `group` are mutually exclusive. `group` is a labelled heading over its `children`. `separator` is a divider. ContextMenu uses the same kinds.
   */
  kind?: "action" | "checkbox" | "radio" | "group" | "separator" | undefined;
  /**
   * Value reported by `select` for a row. Radio rows in one group report their `value`.
   */
  value?: string | undefined;
  /**
   * Radio group name: radio rows with the same `group` are mutually exclusive.
   */
  group?: string | undefined;
  /**
   * Secondary text shown under the label.
   */
  description?: string | undefined;
  /**
   * Open state of a submenu (a row with `children`). Controlled with `onUpdateOpen`.
   */
  open?: boolean | undefined;
  /**
   * Called when a submenu opens or closes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
  /**
   * Called with the value of a radio row when it is chosen.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Intent colour of the item.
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
   * Checked state of a checkbox item.
   */
  checked?: boolean | undefined;
  /**
   * Disables the item.
   */
  disabled?: boolean | undefined;
  /**
   * Key the item slot reads to render this item.
   */
  slot?: string | undefined;
  /**
   * Called when the item is selected.
   */
  onSelect?: ((e: Event) => void) | undefined;
  /**
   * Called when a checkbox item changes.
   */
  onUpdateChecked?: ((checked: boolean) => void) | undefined;
  /**
   * Child items, a single list or grouped lists.
   */
  children?: MenuItem[] | MenuItem[][] | undefined;
  /**
   * Link target. Renders the item as a link.
   */
  href?: string | undefined;
  /**
   * Link target attribute.
   */
  target?: string | undefined;
}
// END GENERATED from spec/components/DropdownMenu.json
