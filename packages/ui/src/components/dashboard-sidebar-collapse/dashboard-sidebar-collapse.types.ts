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
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/DashboardSidebarCollapse.json
