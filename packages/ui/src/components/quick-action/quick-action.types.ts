// BEGIN GENERATED from spec/components/QuickAction.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `QuickAction`, generated from spec/components/QuickAction.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface QuickActionProps {
  /**
   * @default []
   */
  categories?: QuickCategory[] | undefined;
  /**
   * Total number of items in all categories (the menu height is computed from it).
   * @default 0
   */
  itemCount?: number | undefined;
  /**
   * Each change opens the menu (AppShell raises it for the Ctrl+Alt+N shortcut). Opening an open menu changes nothing.
   * @default 0
   */
  openRequest?: number | undefined;
  /**
   * True while the menu is shown. Read-only.
   * @default false
   */
  menuOpen?: boolean | undefined;
  /**
   * True while the tooltip is shown. Read-only.
   * @default false
   */
  tooltipShown?: boolean | undefined;
  /**
   * Window x of the trigger, px. Read-only, for the layout tests.
   * @default 0
   */
  testX?: number | undefined;
  /**
   * Window y of the trigger, px. Read-only, for the layout tests.
   * @default 0
   */
  testY?: number | undefined;
  /**
   * Width of the trigger, px. Read-only, for the layout tests.
   * @default null
   */
  testW?: number | undefined;
  /**
   * Height of the trigger, px. Read-only, for the layout tests.
   * @default null
   */
  testH?: number | undefined;
  /**
   * Content placed by the caller inside the quick action.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fired when an item is picked. The menu closes in the markup.
   */
  onItemPicked?: ((value: string) => void) | undefined;
}

export interface QuickItem {
  /**
   * @default ""
   */
  id?: string | undefined;
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * A Lucide icon name.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * false draws the item disabled; `hint` is its tooltip then (why it cannot be picked).
   * @default false
   */
  enabled?: boolean | undefined;
  /**
   * @default ""
   */
  hint?: string | undefined;
}

export interface QuickCategory {
  /**
   * @default ""
   */
  title?: string | undefined;
  /**
   * @default []
   */
  items?: QuickItem[] | undefined;
}
// END GENERATED from spec/components/QuickAction.json
