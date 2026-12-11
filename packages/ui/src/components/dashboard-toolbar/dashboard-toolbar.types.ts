import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLDashboardToolbarTheme } from "../../themes.generated";

export type RLDashboardToolbarProps = InferThemeProps<typeof RLDashboardToolbarTheme> & {
  /**
   * Content of the leading region (start edge). Used when `children` is not provided.
   */
  leadingSlot?: JSX.Element;
  /**
   * Content of the trailing region (end edge). Used when `children` is not provided.
   */
  trailingSlot?: JSX.Element;
};

// BEGIN GENERATED from spec/components/DashboardToolbar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardToolbar`, generated from spec/components/DashboardToolbar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardToolbarProps {
  /**
   * Content of the leading region (start edge). Used when `children` is not provided.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content of the trailing region (end edge). Used when `children` is not provided.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/DashboardToolbar.json
