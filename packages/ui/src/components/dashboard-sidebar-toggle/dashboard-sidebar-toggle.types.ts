import type { InferThemeProps } from "../../resolver";
import type { RLDashboardSidebarToggleTheme } from "../../themes.generated";

export type RLDashboardSidebarToggleProps = InferThemeProps<
  typeof RLDashboardSidebarToggleTheme
> & {
  /**
   * Icon name shown on the toggle button.
   * @default "menu"
   */
  icon?: string;
  /**
   * Fires when the toggle is activated. The app sets the sidebar's `openMobile` value from it.
   */
  onClick?: () => void;
};

// BEGIN GENERATED from spec/components/DashboardSidebarToggle.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardSidebarToggle`, generated from spec/components/DashboardSidebarToggle.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardSidebarToggleProps {
  /**
   * Icon name shown on the toggle button.
   * @default "menu"
   */
  icon?: string | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the toggle is activated. The app sets the sidebar's `openMobile` value from it.
   */
  onClick?: (() => void) | undefined;
}
// END GENERATED from spec/components/DashboardSidebarToggle.json
