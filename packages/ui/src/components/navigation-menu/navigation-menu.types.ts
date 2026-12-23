import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLNavigationMenuTheme } from "../../themes.generated";

export interface NavigationMenuPanelContext {
  item: NavigationMenuItem;
  index: number;
}

/** Context of the `itemsSlot`: the items in order (a child names its group in `parent`) and the orientation. */
export interface NavigationMenuItemsContext {
  items: NavigationMenuItem[];
  orientation: "horizontal" | "vertical";
}

export type RLNavigationMenuProps = InferThemeProps<typeof RLNavigationMenuTheme> & {
  /**
   * Main menu navigation links.
   */
  items?: NavigationMenuItem[] | undefined;
  /**
   * Draws the panel of an item that has a `panel` key. Horizontal menus show it as a mega-menu panel; vertical menus
   * render it inline in the accordion.
   */
  panelSlot?: SlotRenderer<{ item: NavigationMenuItem; index: number }>;
  /**
   * Draws the top-level items in place of the built-in links and triggers. Context: items and orientation.
   */
  itemsSlot?: SlotRenderer<NavigationMenuItemsContext>;
};

// BEGIN GENERATED from spec/components/NavigationMenu.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `NavigationMenu`, generated from spec/components/NavigationMenu.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface NavigationMenuProps {
  /**
   * Top-level links. Children make a group or a dropdown.
   * @default []
   */
  items?: NavigationMenuItem[] | undefined;
  /**
   * Horizontal shows panels as mega menus; vertical shows them inline. Verify against the theme.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Localises internal links.
   * Web only: Web URL locale routing (/en, /pt); the native apps keep the language as an app setting, not in the address.
   * @default true
   */
  localize?: boolean | undefined;
  /**
   * Draws the top-level items in place of the built-in links and groups. Context: items (a child names its group in parent) and orientation.
   */
  itemsSlot?: (ctx: {
    items: NavigationMenuItem[];
    orientation: string;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * The custom panel of an item that has a `panel` key, in place of its built-in links. Web: a function of the item and its index. Slint: the menu's children, which choose by the `open-panel` readout.
   */
  panelSlot?: (ctx: {
    item: NavigationMenuItem;
    index: number;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * A link was chosen.
   */
  onSelect?: ((href: string) => void) | undefined;
}

export interface NavigationMenuItem {
  /**
   * Unique within the list. A child names its group in `parent` by this id.
   */
  id?: string | undefined;
  /**
   * Visible label of the link, or of the group title when the item has children.
   */
  label?: string | undefined;
  /**
   * Secondary text rendered under the label.
   */
  description?: string | undefined;
  /**
   * Icon name rendered before the label.
   */
  icon?: string | undefined;
  /**
   * Link target.
   */
  href?: string | undefined;
  /**
   * Localize this item's internal link. A locale code targets that locale; false keeps the href as-is. Default true.
   */
  localize?: boolean | string | undefined;
  /**
   * Forces the active state. When unset, the active state follows the current path.
   */
  active?: boolean | undefined;
  /**
   * Key into the menu's panels prop. When set and a matching renderer exists, that renderer replaces the default child list as this item's (mega-menu) panel.
   */
  panel?: string | undefined;
  /**
   * The `id` of the group this item belongs to, or empty for a top-level item.
   */
  parent?: string | undefined;
}
// END GENERATED from spec/components/NavigationMenu.json
