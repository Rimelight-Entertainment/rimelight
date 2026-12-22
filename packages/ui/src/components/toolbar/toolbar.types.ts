// BEGIN GENERATED from spec/components/Toolbar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Toolbar`, generated from spec/components/Toolbar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ToolbarProps {
  /**
   * @default []
   */
  items?: ToolbarItem[] | undefined;
  /**
   * Accessible name of the toolbar as a whole.
   * @default ""
   */
  accessibleName?: string | undefined;
  /**
   * The item that holds the roving focus, two-way.
   * @default 0
   */
  focusIndex?: number | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * The toolbar's items, in order.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onActivated?: ((index: number) => void) | undefined;
}

export interface ToolbarItem {
  /**
   * The accessible name of the button. Ignored for a separator.
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default ""
   */
  icon?: string | undefined;
  /**
   * @default false
   */
  enabled?: boolean | undefined;
  /**
   * true draws a separator at this position. Separators take no focus.
   * @default false
   */
  separator?: boolean | undefined;
}
// END GENERATED from spec/components/Toolbar.json
