// BEGIN GENERATED from spec/components/ViewSwitcher.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ViewSwitcher`, generated from spec/components/ViewSwitcher.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ViewSwitcherProps {
  /**
   * @default []
   */
  options?: ViewOption[] | undefined;
  /**
   * @default 0
   */
  active?: number | undefined;
  /**
   * @default "View"
   */
  accessibleName?: string | undefined;
  /**
   * The trigger's height. A caller that sits beside a row of small controls passes the small height so the two line up.
   * @default 0
   */
  triggerHeight?: number | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * View options, placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onPicked?: ((index: number) => void) | undefined;
}

export interface ViewOption {
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default ""
   */
  icon?: string | undefined;
}
// END GENERATED from spec/components/ViewSwitcher.json
