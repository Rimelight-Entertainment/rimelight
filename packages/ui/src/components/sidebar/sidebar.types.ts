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
  | "toggleIcon"
  | "bold"
  | "statusDot"
  | "caps"
  | "image";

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
  /**
   * Nesting level of the top-level items.
   * @default 1
   */
  depth?: number | undefined;
  /**
   * Utility classes appended to every item slot.
   * @default ""
   */
  itemClasses?: string | undefined;
  /**
   * Area title in the header, drawn with `icon` when no logo or header is given.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Area icon drawn left of the title in the header.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Index of the selected row in `items` (pre-order). `-1` selects nothing; a row marked `active` still shows as current.
   * @default -1
   */
  selected?: number | undefined;
  /**
   * Shows a back row above the header.
   * @default false
   */
  backRow?: boolean | undefined;
  /**
   * Draws the collapse button at the right end of the header when `collapsible` is `icon`.
   * @default true
   */
  showCollapse?: boolean | undefined;
  /**
   * The header's name is a context switcher over `projects`, with `projectKey` as the current item.
   * @default false
   */
  switcher?: boolean | undefined;
  /**
   * The switcher's list. The app narrows it by the filter text from `onProjectFilterChanged`.
   * @default []
   */
  projects?: ProjectChoice[] | undefined;
  /**
   * Key of the current item of the switcher.
   * @default ""
   */
  projectKey?: string | undefined;
  /**
   * Picture of the current item, drawn in the switcher's trigger when `projectHasImage` is true.
   * @default ""
   */
  projectImage?: string | undefined;
  /**
   * The current item has a picture.
   * @default false
   */
  projectHasImage?: boolean | undefined;
  /**
   * Initials drawn in the trigger when the current item has no picture.
   * @default ""
   */
  projectInitials?: string | undefined;
  /**
   * The switcher list's accessible name.
   * @default "Projects"
   */
  switcherListLabel?: string | undefined;
  /**
   * The switcher's filter field placeholder and accessible name.
   * @default "Filter projects"
   */
  switcherFilterLabel?: string | undefined;
  /**
   * The start of the switcher trigger's accessible label, followed by the current name.
   * @default "Switch project"
   */
  switcherSwitchLabel?: string | undefined;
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
   * A collapsible row (heading, pinned or group) was clicked.
   */
  onToggled?: ((index: number) => void) | undefined;
};

/** Shared by the rows: the pre-order index of each item and the row events. */
export interface SidebarRowContext {
  indexOf: (item: SidebarItem) => number;
  selected: () => number;
  extra: () => string;
  /** The expanded state a click has set on rows the caller does not control (rows without `open`). */
  overrides: () => ReadonlyMap<SidebarItem, boolean>;
  setOverride: (item: SidebarItem, open: boolean) => void;
  onActivated: (index: number) => void;
  onToggled: (index: number) => void;
  onOpenedInNewTab: (index: number) => void;
}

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
  /**
   * Row events and the pre-order index lookup.
   */
  ctx: SidebarRowContext;
};

// BEGIN GENERATED from spec/components/Sidebar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Sidebar`, generated from spec/components/Sidebar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SidebarProps {
  /**
   * The navigation items, in pre-order (an item, then its descendants). Rendered when no children are passed. On Slint the list is flat: each item's `depth` gives its level. @default []
   * @default null
   */
  items?: SidebarItem[] | undefined;
  /**
   * Header logo text, shown when no `headerSlot` is given. @default undefined
   * @default null
   */
  logo?: string | undefined;
  /**
   * The nesting level of the top-level items. Items at this depth draw with the item slots, deeper items with the subItem slots.
   * @default 1
   */
  depth?: number | undefined;
  /**
   * Utility classes appended to every item slot (the resolved sidebar theme classes, as the web passes them).
   * @default ""
   */
  itemClasses?: string | undefined;
  /**
   * Which edge the sidebar sits on.
   * Web only: The Slint sidebar always sits beside the Rail on the left; the app shell owns its side, so Slint has no side prop.
   * @default "left"
   */
  side?: "left" | "right" | undefined;
  /**
   * How the sidebar collapses. Selects the theme variant. Slint leaves the motion to the app shell, which hides the sidebar and reports `collapseClicked`.
   * @default "none"
   */
  collapsible?: "none" | "icon" | "offcanvas" | undefined;
  /**
   * The sidebar's surface layout. Selects the theme variant.
   * @default "sidebar"
   */
  layout?: "sidebar" | "floating" | "inset" | undefined;
  /**
   * Area title in the header (13px semibold on Slint, with the area icon at its gutter).
   * @default ""
   */
  title?: string | undefined;
  /**
   * Area icon drawn left of the title in the header, at the same gutter as the rows.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Index of the selected row in `items`. Set on a row click, before `activated` runs.
   * @default -1
   */
  selected?: number | undefined;
  /**
   * Shows a back row above the header, the way back from an area's tree to the More list (phone drawer).
   * @default false
   */
  backRow?: boolean | undefined;
  /**
   * Draws the collapse button at the right end of the header. The phone drawer uses it to close; desktop turns it off.
   * @default true
   */
  showCollapse?: boolean | undefined;
  /**
   * The header's name is a context switcher (a project list with a filter), over `projects`, with `projectKey` as the current item.
   * @default false
   */
  switcher?: boolean | undefined;
  /**
   * The switcher's list. The app narrows it by the filter text from `projectFilterChanged`.
   * @default []
   */
  projects?: ProjectChoice[] | undefined;
  /**
   * Key of the current item of the switcher.
   * @default ""
   */
  projectKey?: string | undefined;
  /**
   * Picture of the current item, drawn in the switcher's trigger when `projectHasImage` is true.
   * @default ""
   */
  projectImage?: string | undefined;
  /**
   * The current item has a picture.
   * @default false
   */
  projectHasImage?: boolean | undefined;
  /**
   * Initials drawn in the trigger when the current item has no picture.
   * @default ""
   */
  projectInitials?: string | undefined;
  /**
   * The switcher list's accessible name.
   * @default "Projects"
   */
  switcherListLabel?: string | undefined;
  /**
   * The switcher's filter field placeholder and accessible name.
   * @default "Filter projects"
   */
  switcherFilterLabel?: string | undefined;
  /**
   * True while the project list of the switcher is open. Read-only.
   * @default false
   */
  switcherOpen?: boolean | undefined;
  /**
   * The start of the switcher trigger's accessible label, followed by the current name.
   * @default "Switch project"
   */
  switcherSwitchLabel?: string | undefined;
  /**
   * The width of a page row in the list.
   * @default null
   */
  testRowWidth?: number | undefined;
  /**
   * How far the list is scrolled, 0 at the top.
   * @default null
   */
  scrollOffset?: number | undefined;
  /**
   * How far the list can scroll, 0 when every row fits.
   * @default null
   */
  scrollExtent?: number | undefined;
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
   * A collapsible row (heading, pinned or group) was clicked: the caller flips its `open` and rebuilds the items.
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
   * Link target. On Slint the row navigates there before `activated` is reported.
   */
  href?: string | undefined;
  /**
   * Icon name (built-in name, set:name, or i-<set>-<name> class), e.g. layers.
   */
  icon?: string | undefined;
  /**
   * Badge after the label. On Slint a badge is drawn with the default palette (primary) and variant (soft); the struct form's colour and variant are web only.
   */
  badge?: string | SidebarBadge | undefined;
  /**
   * Marks the item as the current page.
   */
  active?: boolean | undefined;
  /**
   * The expanded state of a collapsible item (a heading, pinned or group row): its children show while it is true. The caller sets it; a click reports `toggled` and the caller flips it.
   */
  open?: boolean | undefined;
  /**
   * What the row is. A heading is a collapsible section title (uppercase, muted). A pinned or group row is a collapsible sub-row; the rows under it are pushed right. A page is a route row. A conversation is a route row with a leading visual, a bold label when unread and a count.
   * @default "page"
   */
  kind?: "heading" | "page" | "pinned" | "group" | "conversation" | undefined;
  /**
   * The item's nesting level in the flat list: 1 for a top-level item, deeper for its children.
   * @default 1
   */
  depth?: number | undefined;
  /**
   * Unread or rolled-up count. Above zero it draws a count pill; a collapsed collapsible row shows its rolled-up count.
   * @default 0
   */
  count?: number | undefined;
  /**
   * Status of a live record: a dot and its word, left of the count. `none` draws nothing.
   * @default "none"
   */
  status?: "none" | "ok" | "attention" | "failed" | "idle" | undefined;
  /**
   * Bold label (unread conversations).
   * @default false
   */
  bold?: boolean | undefined;
  /**
   * The visual at the left of a conversation row: a channel tile (its image or first letter, with a lock when private) or a round chat avatar (its image or initials).
   * @default "none"
   */
  leading?: "none" | "tile" | "avatar" | undefined;
  /**
   * The leading picture of a tile or avatar. Empty shows the initials.
   * @default ""
   */
  image?: string | undefined;
  /**
   * Initials of a tile or avatar without a picture.
   * @default ""
   */
  initials?: string | undefined;
  /**
   * A private channel: the lock marker on its tile.
   * @default false
   */
  private?: boolean | undefined;
  /**
   * Member count shown on a room row (0 hides it).
   * @default 0
   */
  people?: number | undefined;
}

export interface ProjectChoice {
  /**
   * Identifier of the project; `projectPicked` reports it.
   */
  key?: string | undefined;
  /**
   * The project's name.
   */
  name?: string | undefined;
  /**
   * The project's picture. Used when `hasImage` is true.
   */
  image?: string | undefined;
  /**
   * The project has a picture.
   */
  hasImage?: boolean | undefined;
  /**
   * Initials drawn when the project has no picture.
   */
  initials?: string | undefined;
}
// END GENERATED from spec/components/Sidebar.json
