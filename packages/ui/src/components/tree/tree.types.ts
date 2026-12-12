import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLTreeTheme } from "../../themes.generated";

/** Context passed to a render-function `itemSlot`. `item.depth` is the nesting depth (root nodes are at `0`). */
export interface TreeSlotContext {
  /** The node being rendered. */
  item: TreeItem;
}

/**
 * Tree of nested items with expand/collapse and selection. Each row is an element you can attach
 * drag-and-drop handlers to through `itemAttrs`.
 */
export type RLTreeProps = InferThemeProps<typeof RLTreeTheme> & {
  /**
   * The nodes to render.
   * @default []
   */
  items?: TreeItem[] | undefined;

  /**
   * Id of the selected node (controlled). `null` or `undefined` means no node is selected.
   * @default undefined
   */
  value?: string | null | undefined;

  /**
   * Called with the id of a node when its row is clicked. Disabled nodes do not fire it.
   * @default undefined
   */
  onUpdateValue?: ((id: string) => void) | undefined;

  /**
   * Expanded node ids (controlled). Leave undefined to let the tree manage it.
   * @default undefined
   */
  expanded?: string[] | undefined;

  /**
   * Called with the new expanded ids when a node opens or closes.
   * @default undefined
   */
  onUpdateExpanded?: ((ids: string[]) => void) | undefined;

  /**
   * Extra attributes for a row, such as drag-and-drop handlers or data attributes.
   * @default undefined
   */
  itemAttrs?: ((item: TreeItem) => Record<string, unknown>) | undefined;

  /**
   * Extra class names for a row.
   * @default undefined
   */
  itemClass?: ((item: TreeItem) => string | undefined) | undefined;

  /**
   * Replaces the default row content (icon and label). Receives the node; its `depth` is set.
   * @default undefined
   */
  itemSlot?: SlotRenderer<TreeSlotContext> | undefined;

  /**
   * Additional class names applied to the root element.
   * @default undefined
   */
  class?: string | undefined;

  /**
   * Content rendered after the items.
   * @default undefined
   */
  afterSlot?: JSX.Element;
};

// BEGIN GENERATED from spec/components/Tree.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Tree`, generated from spec/components/Tree.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TreeProps {
  /**
   * Root nodes.
   * @default []
   */
  items?: TreeItem[] | undefined;
  /**
   * Selected node id. Controlled: bind with `onUpdateValue`. Empty means none.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Expanded node ids. Controlled: bind with `onUpdateExpanded`.
   * @default []
   */
  expanded?: string[] | undefined;
  /**
   * Class per row, as a function of the node.
   * Web only: Web only: set `class` on the node model instead (review).
   * @default {}
   */
  itemClass?: object | undefined;
  /**
   * Extra attributes per row, such as drag handlers.
   * Web only: DOM attributes; native drag uses the row-drop callbacks in phase 6.
   * @default {}
   */
  itemAttrs?: object | undefined;
  /**
   * Class on the root (utility string, D5).
   * @default ""
   */
  class?: string | undefined;
  /**
   * Replaces the icon and label of a row. Context: the node and its depth.
   */
  itemSlot?: ((item: TreeItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Content after the items (replaces web children).
   */
  afterSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * A node was selected (disabled nodes do not fire it).
   */
  onUpdateValue?: ((id: string) => void) | undefined;
  /**
   * A node opened or closed.
   */
  onUpdateExpanded?: ((ids: string[]) => void) | undefined;
}

export interface TreeItem {
  /**
   * Unique id, used by value and expanded.
   */
  id: string;
  /**
   * Row text.
   */
  label: string;
  /**
   * Icon name, as for RLIcon.
   */
  icon?: string | undefined;
  /**
   * Cannot be selected.
   */
  disabled?: boolean | undefined;
  /**
   * Nesting depth, 0 at the top. Set by the tree.
   */
  depth?: number | undefined;
  /**
   * Child nodes. Slint flattens (structs cannot recurse; see review).
   */
  children?: TreeItem[] | undefined;
}
// END GENERATED from spec/components/Tree.json
