import type { InferThemeProps } from "../../resolver";
import type { RLDashboardSearchTheme } from "../../themes.generated";

export type RLDashboardSearchProps = InferThemeProps<typeof RLDashboardSearchTheme> & {
  /**
   * Controlled open state of the search dialog. Omit to let the component manage it.
   */
  open?: boolean;
  /**
   * Called when the dialog should open or close.
   */
  onUpdateOpen?: (open: boolean) => void;
};

// BEGIN GENERATED from spec/components/DashboardSearch.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardSearch`, generated from spec/components/DashboardSearch.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardSearchProps {
  /**
   * Controlled open state of the search dialog. Omit to let the component manage it.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called when the dialog should open or close.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
}
// END GENERATED from spec/components/DashboardSearch.json
