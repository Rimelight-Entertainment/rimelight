// BEGIN GENERATED from spec/components/TabBar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `TabBar`, generated from spec/components/TabBar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TabBarProps {
  /**
   * @default []
   */
  items?: import("../rail/rail.types").RailItem[] | undefined;
  /**
   * @default -1
   */
  selected?: number | undefined;
  /**
   * Utility classes appended to the root slot.
   * @default ""
   */
  class?: string | undefined;
  /**
   * Tabs and other bar content, placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onActivated?: ((index: number) => void) | undefined;
}
// END GENERATED from spec/components/TabBar.json
