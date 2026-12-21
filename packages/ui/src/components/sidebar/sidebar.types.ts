import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLSidebarTheme } from "../../themes.generated";

export interface SidebarScope {
  id?: string | undefined;
  label: string;
  href?: string | undefined;
  /** Icon name (built-in name, `set:name`, or `i-<set>-<name>` class), e.g. `layers`. */
  icon?: string | undefined;
  items?: SidebarItem[] | undefined;
}

export type SidebarSlot =
  | "root"
  | "header"
  | "content"
  | "footer"
  | "item"
  | "itemLink"
  | "itemIcon"
  | "itemBadge"
  | "itemsContainer"
  | "itemText"
  | "itemSummary"
  | "itemChevron"
  | "itemDetails"
  | "itemChildren"
  | "subItemLink"
  | "subItemIcon"
  | "subItemChildren"
  | "logoWrapper"
  | "logoIcon"
  | "logoText"
  | "toggleButton"
  | "toggleIcon";

export type SidebarClasses = Record<SidebarSlot, string>;

export type RLSidebarProps = InferThemeProps<typeof RLSidebarTheme> & {
  /**
   * The navigation items. Rendered when no children are passed. @default []
   */
  items?: SidebarItem[] | undefined;
  /**
   * Header logo text, shown when no `headerSlot` is given. @default undefined
   */
  logo?: string | undefined;
  /**
   * Custom header content. @default undefined
   */
  headerSlot?: JSX.Element;
  /**
   * Custom footer content. @default undefined
   */
  footerSlot?: JSX.Element;
};

export type SidebarItemListProps = {
  /**
   * Items rendered at this level.
   */
  items: SidebarItem[];
  /**
   * Nesting level: 1 for top-level items, deeper for children.
   */
  depth: number;
  /**
   * Resolved sidebar theme classes.
   */
  itemClasses: SidebarClasses;
};

// BEGIN GENERATED from spec/components/Sidebar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Sidebar`, generated from spec/components/Sidebar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SidebarProps {
  /**
   * The navigation items. Rendered when no children are passed. @default []
   * @default null
   */
  items?: SidebarItem[] | undefined;
  /**
   * Header logo text, shown when no `headerSlot` is given. @default undefined
   * @default null
   */
  logo?: string | undefined;
  /**
   * Nesting level: 1 for top-level items, deeper for children.
   * @default null
   */
  depth?: number | undefined;
  /**
   * Resolved sidebar theme classes.
   * @default null
   */
  itemClasses?: string | undefined;
  /**
   * @default "left"
   */
  side?: "left" | "right" | undefined;
  /**
   * @default "none"
   */
  collapsible?: "icon" | "offcanvas" | undefined;
  /**
   * @default "sidebar"
   */
  layout?: "floating" | "inset" | undefined;
  /**
   * Custom header content. @default undefined
   */
  headerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom footer content. @default undefined
   */
  footerSlot?: import("@solidjs/web").JSX.Element | undefined;
  onBackClicked?: (() => void) | undefined;
  onProjectFilterChanged?: ((value: string) => void) | undefined;
  onProjectPicked?: ((value: string) => void) | undefined;
  onProjectCreateRequested?: (() => void) | undefined;
  onActivated?: ((index: number) => void) | undefined;
  /**
   * A page or conversation row was asked to open in a new tab: Ctrl+click (Cmd+click on macOS) or a middle-button click.
   */
  onOpenedInNewTab?: ((index: number) => void) | undefined;
  onCollapseClicked?: (() => void) | undefined;
  /**
   * A collapsible row (heading, pinned or group) was clicked: the Rust side flips its expanded state and rebuilds the rows.
   */
  onToggled?: ((index: number) => void) | undefined;
}

export interface SidebarBadge {
  /**
   * Badge text.
   */
  label: string;
  /**
   * Badge colour.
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
   * Badge variant.
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | undefined;
}

export interface SidebarItem {
  /**
   * Visible label.
   */
  label: string;
  /**
   * Link target.
   */
  href?: string | undefined;
  /**
   * Icon name (built-in name, set:name, or i-<set>-<name> class), e.g. layers.
   */
  icon?: string | undefined;
  /**
   * Badge after the label.
   */
  badge?: string | SidebarBadge | undefined;
  /**
   * Marks the item as the current page.
   */
  active?: boolean | undefined;
  /**
   * Child items.
   */
  children?: SidebarItem[] | undefined;
  /**
   * A row with children: open when first shown. Defaults to open when the row or a child is active.
   */
  open?: boolean | undefined;
}
// END GENERATED from spec/components/Sidebar.json
