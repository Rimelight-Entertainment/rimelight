// BEGIN GENERATED from spec/components/Rail.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Rail`, generated from spec/components/Rail.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface RailProps {
  /**
   * @default []
   */
  items?: RailItem[] | undefined;
  /**
   * One badge per area, in the same order as `items`. An area past the end of this model, or with a count of 0, has no badge.
   * @default []
   */
  badges?: RailBadge[] | undefined;
  /**
   * @default 0
   */
  selected?: number | undefined;
  /**
   * Utility classes appended to the root slot.
   * @default ""
   */
  class?: string | undefined;
  /**
   * Rail content, placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onActivated?: ((index: number) => void) | undefined;
}

export interface RailItem {
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default ""
   */
  icon?: string | undefined;
}

export interface RailBadge {
  /**
   * @default 0
   */
  count?: number | undefined;
  /**
   * @default ""
   */
  text?: string | undefined;
  /**
   * @default ""
   */
  noun?: string | undefined;
}
// END GENERATED from spec/components/Rail.json
