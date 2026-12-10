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
};
