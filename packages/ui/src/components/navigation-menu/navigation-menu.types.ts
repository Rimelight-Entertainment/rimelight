import type { JSX } from "@solidjs/web";
import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLNavigationMenuTheme } from "../../themes.generated";

export interface NavigationMenuPanelContext {
  item: NavigationMenuItem;
  index: number;
}

export interface NavigationMenuItemContext extends NavigationMenuPanelContext {
  active: boolean;
}

export type NavigationMenuPanelRenderer = (context: NavigationMenuPanelContext) => JSX.Element;

export type RLNavigationMenuProps = InferThemeProps<typeof RLNavigationMenuTheme> & {
  /**
   * Main menu navigation links.
   */
  items?: NavigationMenuItem[] | undefined;
  /**
   * Named mega-menu panels, matched by each item's `panel` key.
   * Horizontal menus show these as mega-menu panels; vertical menus render them inline in the accordion.
   */
  panels?: Record<string, NavigationMenuPanelRenderer> | undefined;
  /**
   * Fallback panel renderer for items with no matching entry in `panels`.
   */
  panelSlot?: SlotRenderer<{ item: NavigationMenuItem; index: number }>;
  /**
   * Custom item renderer. Replaces the link or trigger of an item.
   */
  itemSlot?: SlotRenderer<NavigationMenuItemContext>;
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
   * Web only: Web routing (locale prefixes); Slint has no router here.
   * @default true
   */
  localize?: boolean | undefined;
  /**
   * Mega-menu panel for an item. Context: the item and its index. Shown when the item has children or a panel key.
   */
  panelSlot?: ((item: NavigationMenuItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces the link or trigger of an item. Context: the item, its index and active.
   */
  itemSlot?: ((item: NavigationMenuItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * A link was chosen.
   */
  onSelect?: ((href: string) => void) | undefined;
}

export interface NavigationMenuItem {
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
   * Child links. A child that has its own children renders as a titled group.
   */
  children?: NavigationMenuItem[] | undefined;
}
// END GENERATED from spec/components/NavigationMenu.json
