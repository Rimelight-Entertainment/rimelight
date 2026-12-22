import type { JSX, ValidComponent } from "@solidjs/web";
import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLContextMenuTheme } from "../../themes.generated";
import type { MenuItem } from "../dropdown-menu/dropdown-menu.types";

export type ContextMenuAlign = "start" | "center" | "end";
export type ContextMenuPlacement = "top" | "right" | "bottom" | "left";
export type ContextMenuSize = "sm" | "md" | "lg";

/** Slot keys rendered by the context menu theme. */
export type ContextMenuSlot =
  | "root"
  | "trigger"
  | "overlay"
  | "positioner"
  | "body"
  | "submenu"
  | "group"
  | "groupLabel"
  | "item"
  | "itemLeading"
  | "itemLeadingIcon"
  | "itemWrapper"
  | "itemLabel"
  | "itemDescription"
  | "itemTrailing"
  | "itemKbds"
  | "itemKbd"
  | "itemMark"
  | "itemIndicator"
  | "itemSubIndicator"
  | "separator"
  | "itemContainer"
  | "sections";

/** Resolved class names for every context menu slot. */
export type ContextMenuClasses = Record<ContextMenuSlot, string>;

/** Pointer anchor position in viewport pixels. */
export interface ContextMenuCoords {
  /**
   * Horizontal position in pixels.
   */
  x: number;
  /**
   * Vertical position in pixels.
   */
  y: number;
}

export type ContextMenuItems = Array<MenuItem | MenuItem[]>;

/** A rendered section of the menu: a group of items or a separator. */
export interface ContextMenuSection {
  /**
   * Kind of section.
   */
  type: "group" | "separator";
  /**
   * Optional group heading.
   */
  label?: JSX.Element | undefined;
  /**
   * Items rendered inside the group.
   */
  items?: MenuItem[] | undefined;
}

export interface ContextMenuTopRenderArgs {
  /**
   * Whether the menu is open.
   */
  open: boolean;
  /**
   * Closes the menu.
   */
  closeMenu: () => void;
}

export interface ContextMenuBottomRenderArgs {
  /**
   * Whether the menu is open.
   */
  open: boolean;
  /**
   * Closes the menu.
   */
  closeMenu: () => void;
}

export interface ContextMenuItemRenderArgs {
  /**
   * Item being rendered.
   */
  item: MenuItem;
  /**
   * Flat index of the item across all sections.
   */
  index: number;
  /**
   * Whether the item is disabled.
   */
  disabled: boolean;
  /**
   * Whether the item is highlighted.
   */
  highlighted: boolean;
  /**
   * Whether the item is checked.
   */
  selected: boolean;
  /**
   * Whether the item's submenu is open.
   */
  expanded: boolean;
  /**
   * Closes the menu.
   */
  closeMenu: () => void;
}

export type RLContextMenuProps = Omit<InferThemeProps<typeof RLContextMenuTheme>, "size"> & {
  /**
   * Element or component the root should render as.
   *
   * @default "div"
   */
  as?: ValidComponent | undefined;
  /**
   * Alignment along the cross axis.
   *
   * @default "start"
   */
  align?: ContextMenuAlign | undefined;
  /**
   * Controlled open state.
   */
  open?: boolean | undefined;
  /**
   * Called whenever the open state changes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
  /**
   * Whether trigger interactions should be ignored.
   *
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Gap between the anchor and the content.
   *
   * @default 0
   */
  gutter?: number | undefined;
  /**
   * Unique identifier for the trigger element.
   */
  id?: string | undefined;
  /**
   * Padding applied to the overflow area when calculating position.
   *
   * @default 4
   */
  overflowPadding?: number | undefined;
  /**
   * Preferred side relative to the anchor.
   *
   * @default "right"
   */
  placement?: ContextMenuPlacement | undefined;
  /**
   * Whether body scroll should be locked while the menu is open.
   *
   * @default true
   */
  preventScroll?: boolean | undefined;
  /**
   * Cross-axis or alignment offset relative to the anchor.
   *
   * @default 0
   */
  shift?: number | undefined;
  /**
   * Minimum width of the panel, px. The panel grows to its widest row, up to `menuMaxWidth`.
   *
   * @default 220
   */
  menuWidth?: number | undefined;
  /**
   * Maximum width of the panel, px.
   *
   * @default 360
   */
  menuMaxWidth?: number | undefined;
  /**
   * Visual size of menu items.
   *
   * @default "md"
   */
  size?: ContextMenuSize | undefined;
  /**
   * Items rendered in the menu body. Supports flat array, explicit group objects, or array-of-arrays.
   */
  items?: ContextMenuItems | undefined;
  /**
   * Icon name used for checked checkbox and radio items.
   *
   * @default "check"
   */
  checkedIcon?: string | undefined;
  /**
   * Icon name used for submenu trigger items.
   *
   * @default "chevron-right"
   */
  submenuIcon?: string | undefined;
  /**
   * Content rendered before the resolved item groups.
   */
  topSlot?: SlotRenderer<ContextMenuTopRenderArgs> | undefined;
  /**
   * Content rendered after the resolved item groups.
   */
  bottomSlot?: SlotRenderer<ContextMenuBottomRenderArgs> | undefined;
  /**
   * Renderer for each menu item.
   */
  itemSlot?: ((args: ContextMenuItemRenderArgs) => JSX.Element) | undefined;
  /**
   * Trigger element when not using `children`.
   */
  triggerSlot?: SlotRenderer | undefined;
  /**
   * Body content rendered after the items, for content that is not expressed as `items`.
   */
  bodySlot?: SlotRenderer | undefined;
  /**
   * Whether to render menu content inside a Portal. Pass an element to portal into it.
   *
   * @default true
   */
  portal?: boolean | HTMLElement | undefined;
  /**
   * When `true`, unmounts the menu content when closed.
   *
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Long-press duration in milliseconds for touch/pen interactions.
   *
   * @default 700
   */
  longPressDelay?: number | undefined;
  /**
   * Accessible name of the trigger element.
   */
  "aria-label"?: string | undefined;
  /**
   * Id of the element that labels the trigger element.
   */
  "aria-labelledby"?: string | undefined;
  /**
   * Id of the element that describes the trigger element.
   */
  "aria-describedby"?: string | undefined;
  /**
   * Trigger children.
   */
  children?: JSX.Element | undefined;
};

/** Props for one menu layer (the root menu or a submenu). */
export type ContextMenuLayerProps = {
  /**
   * Sections rendered by this layer.
   */
  sections: ContextMenuSection[];
  /**
   * Every row of the menu as one flat list. A submenu row's children and a group row's rows are the rows whose `parent` names it.
   */
  all: MenuItem[];
  /**
   * Accessor for resolved slot classes.
   */
  menuClasses: () => ContextMenuClasses;
  /**
   * Accessor for the icon used by checked checkbox and radio items.
   */
  checkedIcon: () => string;
  /**
   * Accessor for the icon used by submenu trigger items.
   */
  submenuIcon: () => string;
  /**
   * Renderer for each item.
   */
  renderItem?: ((args: ContextMenuItemRenderArgs) => JSX.Element) | undefined;
  /**
   * Whether this layer is a submenu.
   */
  isSubmenu?: boolean | undefined;
  /**
   * Closes this submenu layer.
   */
  closeLayer?: (() => void) | undefined;
  /**
   * Closes the whole menu.
   */
  closeRoot: () => void;
};

// BEGIN GENERATED from spec/components/ContextMenu.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ContextMenu`, generated from spec/components/ContextMenu.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ContextMenuProps {
  /**
   * Rows of the menu, one flat list. Items name a submenu row or a group row in `parent` (see MenuItem).
   * @default []
   */
  items?: import("../dropdown-menu/dropdown-menu.types").MenuItem[] | undefined;
  /**
   * Alignment along the cross axis.
   * @default "start"
   */
  align?: "start" | "center" | "end" | undefined;
  /**
   * Preferred side relative to the pointer.
   * @default "right"
   */
  placement?: "top" | "right" | "bottom" | "left" | undefined;
  /**
   * Visual size of the rows.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Controlled open state. Bind with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Ignores pointer and keyboard opening.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Long press duration in ms for touch and pen. Slint: planned for phone.
   * @default 700
   */
  longPressDelay?: number | undefined;
  /**
   * Icon for checked checkbox and radio rows.
   * @default "check"
   */
  checkedIcon?: string | undefined;
  /**
   * Icon for rows that open a submenu.
   * @default "chevron-right"
   */
  submenuIcon?: string | undefined;
  /**
   * Minimum width of the panel, px. The panel grows to its widest row, up to menuMaxWidth.
   * @default 220
   */
  menuWidth?: number | undefined;
  /**
   * Maximum width of the panel, px.
   * @default 360
   */
  menuMaxWidth?: number | undefined;
  /**
   * Accessible name of the region.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Index of the keyboard-highlighted row, or -1. Read-only for tests and hosts.
   * @default -1
   */
  highlight?: number | undefined;
  /**
   * True while the menu is shown. Read-only; open and updateOpen carry the controlled state.
   * @default false
   */
  menuOpen?: boolean | undefined;
  /**
   * True while the trigger region has keyboard focus. Read-only.
   * @default false
   */
  targetHasFocus?: boolean | undefined;
  /**
   * Gap between anchor and menu. Floating-ui positioning detail.
   * Web only: Floating-ui positioning detail; Slint positions at the pointer.
   * @default 0
   */
  gutter?: number | undefined;
  /**
   * Cross-axis offset.
   * Web only: Floating-ui positioning detail; Slint positions at the pointer.
   * @default 0
   */
  shift?: number | undefined;
  /**
   * Padding inside the viewport when positioning.
   * Web only: Floating-ui positioning detail; Slint positions at the pointer.
   * @default 4
   */
  overflowPadding?: number | undefined;
  /**
   * Locks body scroll while open.
   * Web only: DOM scroll lock; native has no document scroll.
   * @default true
   */
  preventScroll?: boolean | undefined;
  /**
   * Renders the menu in a portal.
   * Web only: DOM portal; native menus are always top-level popups.
   * @default true
   */
  portal?: boolean | undefined;
  /**
   * Removes the content when closed.
   * Web only: DOM detail; native popups exist only while shown.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Element the root renders as.
   * Web only: DOM tag; no meaning outside the DOM.
   * @default "div"
   */
  as?: import("@solidjs/web").ValidComponent | undefined;
  /**
   * Region that opens the menu on right click or long press. Slint: the region element the menu is attached to. Typed read-only state (`focused`, `hovered`, `pressed`).
   */
  triggerSlot?: (ctx: {
    focused: boolean;
    hovered: boolean;
    pressed: boolean;
    restoreFocus: () => void;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Content in the popup, after the rows, for content that is not a row.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * A row was chosen.
   */
  onSelect?: ((value: string) => void) | undefined;
  /**
   * A checkbox or radio row changed.
   */
  onUpdateChecked?:
    | ((value: string, checked: "unchecked" | "checked" | "indeterminate") => void)
    | undefined;
}
// END GENERATED from spec/components/ContextMenu.json
