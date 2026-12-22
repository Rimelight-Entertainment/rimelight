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
export type RLTreeProps = InferThemeProps<typeof RLTreeTheme> &
  Pick<TreeProps, "dropTarget" | "accessibleName"> & {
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
     * Multiple selection. Off: a click selects one node (`value`). On: a click reports the node and its modifiers (`onPick`), and `selected` holds the chosen ids.
     * @default false
     */
    multiple?: boolean | undefined;

    /**
     * Chosen node ids when `multiple` is on (controlled: bind with `onUpdateSelected`).
     * @default []
     */
    selected?: string[] | undefined;

    /**
     * The chosen ids changed (multiple selection).
     */
    onUpdateSelected?: ((ids: string[]) => void) | undefined;

    /**
     * A node was pressed with multiple selection on, with its modifiers. The caller decides what is chosen.
     */
    onPick?: ((id: string, shift: boolean, ctrl: boolean) => void) | undefined;

    /**
     * The trailing action of a node was pressed.
     */
    onAction?: ((id: string) => void) | undefined;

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
   * Multiple selection. Off: a click selects one node (`value`). On: a click reports the node and its modifiers (`pick`), and `selected` holds the chosen ids. Shift and Ctrl extend the selection, as in a file list.
   * @default false
   */
  multiple?: boolean | undefined;
  /**
   * Chosen node ids when `multiple` is on (controlled: bind with `updateSelected`).
   * @default []
   */
  selected?: string[] | undefined;
  /**
   * The node a drag is over. Drawn as chosen. Empty means none. The caller sets it while a drag is over the tree.
   * @default ""
   */
  dropTarget?: string | undefined;
  /**
   * Accessible name of the tree (aria-label on the root).
   * @default ""
   */
  accessibleName?: string | undefined;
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
  /**
   * The chosen ids changed (multiple selection).
   */
  onUpdateSelected?: ((ids: string[]) => void) | undefined;
  /**
   * A node was pressed with multiple selection on, with its modifiers. The caller decides what is chosen.
   */
  onPick?: ((id: string, shift: boolean, ctrl: boolean) => void) | undefined;
  /**
   * The trailing action of a node was pressed.
   */
  onAction?: ((id: string) => void) | undefined;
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
   * "node" (default) is a row that can be chosen. "header" is a section title and "hint" a note under an empty section: text only, no press, no chevron.
   * @default "node"
   */
  kind?: string | undefined;
  /**
   * The current location: drawn with a hover-like fill, apart from the chosen state.
   */
  current?: boolean | undefined;
  /**
   * Shows a trailing action (an X, a remove or unpin). Its click fires `action`.
   */
  action?: boolean | undefined;
  /**
   * A file-type tile drawn before the label for this kind (Folder, Drive, Picture, Video, Audio, Text, ...). Empty draws none; it takes the place of `icon`.
   */
  tile?: string | undefined;
  /**
   * Draws an Avatar before the label (after the icon or tile). Its initials and picture are `avatarText` and `avatarSrc`.
   */
  avatar?: boolean | undefined;
  /**
   * Initials of the Avatar (see `avatar`).
   */
  avatarText?: string | undefined;
  /**
   * Picture of the Avatar (see `avatar`).
   */
  avatarSrc?: string | undefined;
  /**
   * Slint only: a picture already in memory, drawn by the Avatar when `avatarSrc` is empty (the org chart's photos). Web uses `avatarSrc`.
   */
  avatarImage?: string | undefined;
  /**
   * A muted note at the row's right edge (a count, say). Empty draws none.
   */
  detail?: string | undefined;
  /**
   * The node has children even when they are not in the list (a folder whose subfolders are not loaded yet). Draws the chevron. Listed children draw it too.
   */
  hasChildren?: boolean | undefined;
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
