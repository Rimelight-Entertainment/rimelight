import type { Accessor } from "solid-js";
import type { SlotRenderer } from "../../types";
import type { InferThemeProps, InferThemeUI } from "../../resolver";
import type { RLBreadcrumbTheme } from "../../themes.generated";

export type BreadcrumbSlot =
  | "root"
  | "list"
  | "item"
  | "link"
  | "linkLeadingIcon"
  | "linkLeadingAvatar"
  | "itemLeading"
  | "itemLabel"
  | "itemTrailing"
  | "separator"
  | "separatorIcon"
  | "overflow"
  | "overflowEllipsis"
  | "overflowCount";

export type BreadcrumbClasses = Record<BreadcrumbSlot, string>;

export type BreadcrumbUi = InferThemeUI<typeof RLBreadcrumbTheme>;

export interface BreadcrumbItemState {
  active: boolean;
  disabled: boolean;
  hasTo: boolean;
  itemClasses: Accessor<BreadcrumbClasses>;
}

/** Context passed to `itemSlot`, `itemLeadingSlot`, `itemLabelSlot` and `itemTrailingSlot`. */
export interface BreadcrumbItemSlotContext<T extends BreadcrumbItem = BreadcrumbItem> {
  item: T;
  index: number;
  active: boolean;
}

/** Context passed to `separatorSlot`. Both fields are absent for the overflow separator. */
export interface BreadcrumbSeparatorSlotContext<T extends BreadcrumbItem = BreadcrumbItem> {
  item?: T | undefined;
  index?: number | undefined;
}

export interface BreadcrumbVisibleItem<T extends BreadcrumbItem = BreadcrumbItem> {
  kind: "item";
  item: T;
  originalIndex: number;
  isLast: boolean;
}

export interface BreadcrumbOverflowEntry {
  kind: "overflow";
  hiddenCount: number;
}

export type BreadcrumbVisibleEntry<T extends BreadcrumbItem = BreadcrumbItem> =
  | BreadcrumbVisibleItem<T>
  | BreadcrumbOverflowEntry;

export type RLBreadcrumbProps<T extends BreadcrumbItem = BreadcrumbItem> = InferThemeProps<
  typeof RLBreadcrumbTheme
> & {
  /**
   * Array of breadcrumb items to render. When omitted, `children` render in the list.
   */
  items?: T[] | undefined;
  /**
   * Icon name used as the separator between items.
   * @default 'chevron-right'
   */
  separatorIcon?: string | undefined;
  /**
   * Property of each item read as its label.
   * @default 'label'
   */
  labelKey?: string | undefined;
  /**
   * Maximum number of items to show. Middle items beyond this cap collapse into an overflow indicator.
   * @default undefined (no collapsing)
   */
  maxVisible?: number | undefined;
  /**
   * Custom renderer for a whole item. Replaces the link content.
   */
  itemSlot?: SlotRenderer<BreadcrumbItemSlotContext<T>>;
  /**
   * Custom content rendered before an item's label. Replaces the leading icon and avatar.
   */
  itemLeadingSlot?: SlotRenderer<BreadcrumbItemSlotContext<T>>;
  /**
   * Custom content replacing an item's label.
   */
  itemLabelSlot?: SlotRenderer<BreadcrumbItemSlotContext<T>>;
  /**
   * Custom content rendered after an item's label.
   */
  itemTrailingSlot?: SlotRenderer<BreadcrumbItemSlotContext<T>>;
  /**
   * Separator element, or a render function receiving `{ item, index }`. Replaces the separator icon.
   */
  separatorSlot?: SlotRenderer<BreadcrumbSeparatorSlotContext<T>>;
  /**
   * Extra attributes for each item's <li> (drag and drop handlers, data attributes, and so on).
   */
  itemAttrs?: ((item: T, index: number) => Record<string, unknown>) | undefined;
};

// BEGIN GENERATED from spec/components/Breadcrumb.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Breadcrumb`, generated from spec/components/Breadcrumb.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface BreadcrumbProps {
  /**
   * Trail, first to last. The last item is the current page by default.
   * @default []
   */
  items?: BreadcrumbItem[] | undefined;
  /**
   * Icon between items.
   * @default "chevron-right"
   */
  separatorIcon?: string | undefined;
  /**
   * Most items shown; the middle collapses into an overflow. 0 shows all.
   * @default 0
   */
  maxVisible?: number | undefined;
  /**
   * Field read as the label.
   * Web only: Picks which field of a JavaScript object is the label; native items are typed structs with a fixed label field.
   * @default "label"
   */
  labelKey?: string | undefined;
  /**
   * Extra attributes per item, such as drag handlers.
   * Web only: DOM attributes.
   * @default {}
   */
  itemAttrs?: object | undefined;
  /**
   * Replaces the whole item. Context: item, index and active.
   */
  itemSlot?: ((item: BreadcrumbItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Content before the label. Replaces icon and avatar.
   */
  itemLeadingSlot?: ((item: BreadcrumbItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces the label.
   */
  itemLabelSlot?: ((item: BreadcrumbItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Content after the label.
   */
  itemTrailingSlot?: ((item: BreadcrumbItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces the separator. Context: item and index (absent for the overflow separator).
   */
  separatorSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * A non-link item was chosen.
   */
  onSelect?: ((index: number) => void) | undefined;
}

export interface BreadcrumbItem {
  /**
   * Visible label. Read from labelKey when that prop is set.
   */
  label?: string | undefined;
  /**
   * Icon name rendered before the label.
   */
  icon?: string | undefined;
  /**
   * Avatar rendered before the label. A string is used as the avatar src.
   */
  avatar?: string | import("../avatar/avatar.types").AvatarProps | undefined;
  /**
   * Extra classes applied to this item's link.
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-item slot class overrides.
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Link target. Items without href render as plain text.
   */
  href?: string | undefined;
  /**
   * Called when a non-link item is clicked (an item with onSelect renders as a button).
   */
  onSelect?: ((item: BreadcrumbItem) => void) | undefined;
  /**
   * Opens the link as external (adds the link attributes resolved by resolveLinkAttrs).
   */
  external?: boolean | undefined;
  /**
   * Link target attribute.
   */
  target?: string | undefined;
  /**
   * Link rel attribute. null removes it.
   */
  rel?: string | null | undefined;
  /**
   * Marks the item as the current page. Defaults to the last item.
   */
  active?: boolean | undefined;
  /**
   * Disables the item link.
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name of the link.
   */
  "aria-label"?: string | undefined;
}
// END GENERATED from spec/components/Breadcrumb.json
