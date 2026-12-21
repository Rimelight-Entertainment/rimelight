// BEGIN GENERATED from spec/components/TabStrip.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `TabStrip`, generated from spec/components/TabStrip.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TabStripProps {
  /**
   * @default []
   */
  tabs?: import("../tabs/tabs.types").TabItem[] | undefined;
  /**
   * @default 0
   */
  active?: number | undefined;
  /**
   * How many tabs at the left are pinned. The owner keeps the pinned tabs first in `tabs`.
   * @default 0
   */
  pinnedCount?: number | undefined;
  /**
   * The insertion slot where a drop lands, set by the owner while a drag is over this strip (-1 for none).
   * @default -1
   */
  dropMark?: number | undefined;
  /**
   * The height of the strip and its tabs. The page-tab strips use the control height; the workspace strip passes the sidebar context-header height so the two rows match.
   * @default 0
   */
  stripHeight?: number | undefined;
  /**
   * The strip's own fill. The workspace strip uses the base surface, so it reads apart from the page-tab strip below it.
   * @default ""
   */
  stripBackground?: string | undefined;
  /**
   * A 2px accent line along the foot of the active tab (the workspace strip's selected treatment).
   * @default false
   */
  accentUnderline?: boolean | undefined;
  /**
   * Accessible name of the tab list.
   * @default "Tabs"
   */
  accessibleName?: string | undefined;
  /**
   * Keyboard: the tab with the roving focus, and the tab under the pointer (-1 for none).
   * @default 0
   */
  focusIndex?: number | undefined;
  /**
   * A menu this strip opened (Shift+F10, the Menu key or a right press) gives the focus back here when it closes: the menu's own focus restore goes to its target, not to this strip. `refocus` is set by the owner for the strip that opened the menu, and `refocus-tick` changes on each close.
   * @default false
   */
  refocus?: boolean | undefined;
  /**
   * @default 0
   */
  refocusTick?: number | undefined;
}
// END GENERATED from spec/components/TabStrip.json
