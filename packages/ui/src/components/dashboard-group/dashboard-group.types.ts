import type { InferThemeProps } from "../../resolver";
import type { RLDashboardGroupTheme } from "../../themes.generated";

/**
 * Horizontal row that lays out the sidebar and panels of a dashboard.
 * @default as "div"
 */
export type RLDashboardGroupProps = InferThemeProps<typeof RLDashboardGroupTheme>;

// BEGIN GENERATED from spec/components/DashboardGroup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardGroup`, generated from spec/components/DashboardGroup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardGroupProps {
  /**
   * Element the root renders as.
   * Web only: DOM tag; no meaning outside the DOM.
   * @default "div"
   */
  as?: import("@solidjs/web").ValidComponent | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `DashboardGroupUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/DashboardGroup.json
