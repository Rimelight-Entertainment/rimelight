import type { InferThemeProps } from "../../resolver";
import type { RLFieldGroupTheme } from "../../themes.generated";

export type RLFieldGroupProps = InferThemeProps<typeof RLFieldGroupTheme> & FieldGroupProps;

// BEGIN GENERATED from spec/components/FieldGroup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `FieldGroup`, generated from spec/components/FieldGroup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface FieldGroupProps {
  /**
   * The items, in order. The group draws each one as a button.
   * @default []
   */
  items?: FieldGroupItem[] | undefined;
  /**
   * The selected item's value. Controlled with `onSelect`. Empty means nothing is selected.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Direction. Sets the joined edges of the items.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Size of every item.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Item style. `solid` fills every item with the primary colour.
   * @default "ghost"
   */
  variant?: "solid" | "ghost" | undefined;
  /**
   * How the selected item is shown.
   * @default "soft"
   */
  activeVariant?: "solid" | "soft" | "subtle" | undefined;
  /**
   * Takes the full width of its row. Off, the group hugs its content.
   * @default false
   */
  fill?: boolean | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `FieldGroupUi` struct of strings, one per theme slot (root, item, label, icon).
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Fires when an item is pressed, or a row of its menu is chosen, with the value.
   */
  onSelect?: ((value: string) => void) | undefined;
}

export interface FieldGroupItem {
  /**
   * @default ""
   */
  value?: string | undefined;
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default ""
   */
  icon?: string | undefined;
  /**
   * @default ""
   */
  tooltip?: string | undefined;
  /**
   * @default ""
   */
  "aria-label"?: string | undefined;
  /**
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Makes the item a link to this address. Pressing it opens the address.
   * @default ""
   */
  href?: string | undefined;
  /**
   * Rows of a dropdown menu (see MenuItem) the item opens when pressed. Choosing a row fires `select` with the row's id.
   * @default []
   */
  menu?: import("../dropdown-menu/dropdown-menu.types").MenuItem[] | undefined;
}
// END GENERATED from spec/components/FieldGroup.json
