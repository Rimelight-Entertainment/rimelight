import type { InferThemeProps } from "../../resolver";
import type { RLDashboardSidebarCollapseTheme } from "../../themes.generated";

export type RLDashboardSidebarCollapseProps = InferThemeProps<
  typeof RLDashboardSidebarCollapseTheme
> & {
  /**
   * Icon name shown on the collapse button.
   * @default "panel-left"
   */
  icon?: string;
  /**
   * Whether the sidebar is collapsed. Shows the expand icon instead of `icon`. Unset, the button follows the sidebar's own state.
   */
  collapsed?: boolean;
  /**
   * Fires when the button is activated. The app sets the sidebar's `collapsed` value from it.
   */
  onClick?: () => void;
};

// BEGIN GENERATED from spec/components/DashboardSidebarCollapse.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardSidebarCollapse`, generated from spec/components/DashboardSidebarCollapse.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardSidebarCollapseProps {
  /**
   * Icon name shown on the collapse button.
   * @default "panel-left"
   */
  icon?: string | undefined;
  /**
   * Whether the sidebar is collapsed. Shows the expand icon instead of `icon`. Web reads it from the sidebar's state.
   * @default false
   */
  collapsed?: boolean | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the button is activated. The app sets the sidebar's `collapsed` value from it.
   */
  onClick?: (() => void) | undefined;
}
// END GENERATED from spec/components/DashboardSidebarCollapse.json
