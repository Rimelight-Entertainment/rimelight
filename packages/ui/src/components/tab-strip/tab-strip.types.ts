// BEGIN GENERATED from spec/components/TabStrip.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `TabStrip`, generated from spec/components/TabStrip.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TabStripProps {
  /**
   * @default []
   */
  tabs?: TabStripItem[] | undefined;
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
  /**
   * Width of all the tabs laid end to end, px. Read-only.
   * @default 0
   */
  contentWidth?: number | undefined;
  /**
   * Width of an unpinned tab, px (four control heights). Read-only.
   * @default null
   */
  tabWidth?: number | undefined;
  /**
   * Width of a pinned tab, px (one control height). Read-only.
   * @default null
   */
  pinnedWidth?: number | undefined;
  /**
   * The tab the pinned tooltip shows for, or -1 for none. Read-only.
   * @default -1
   */
  tipIndex?: number | undefined;
  /**
   * Test hook: a change makes the strip report the tab 0 tooltip, as a hover over the pinned tab does.
   * @default 0
   */
  testHoverTick?: number | undefined;
  /**
   * Tab content, placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onActivated?: ((index: number) => void) | undefined;
  onClosed?: ((index: number) => void) | undefined;
  onDragMoved?: ((index: number, value: number, value2: number) => void) | undefined;
  onDragDropped?: ((index: number, value: number, value2: number) => void) | undefined;
  onContextRequested?: ((index: number, value: number, value2: number) => void) | undefined;
  /**
   * Escape on the strip: the owner moves the keyboard focus back to the content.
   */
  onLeaveRequested?: (() => void) | undefined;
  /**
   * The strip's keyboard focus: whether it has it, and the focused tab (-1 when it has none).
   */
  onFocusChanged?: ((value: boolean, index: number) => void) | undefined;
  /**
   * The pinned tooltip to show (false to hide), its text and the tab's window rectangle in px.
   */
  onTipChanged?:
    | ((
        value: boolean,
        value2: string,
        value3: number,
        value4: number,
        value5: number,
        value6: number,
      ) => void)
    | undefined;
}

export interface TabStripItem {
  /**
   * Title of the tab. A pinned tab's full title is its tooltip and accessible label.
   */
  label?: string | undefined;
  /**
   * The letter a pinned tab draws: the first character of its title, in capitals.
   */
  shortLabel?: string | undefined;
}
// END GENERATED from spec/components/TabStrip.json
