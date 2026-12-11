import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLDashboardPanelTheme } from "../../themes.generated";

export type RLDashboardPanelProps = InferThemeProps<typeof RLDashboardPanelTheme> & {
  /**
   * Renders a drag handle after the panel (desktop only).
   * @default false
   */
  resizable?: boolean;
  /**
   * Content rendered above the body. Omitted when not provided.
   */
  headerSlot?: JSX.Element;
  /**
   * Replaces the default body content (`children`).
   */
  bodySlot?: JSX.Element;
  /**
   * Content rendered below the body. Omitted when not provided.
   */
  footerSlot?: JSX.Element;
  /**
   * Replaces the default drag handle. Only rendered when `resizable` is set.
   */
  handleSlot?: JSX.Element;
};

// BEGIN GENERATED from spec/components/DashboardPanel.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardPanel`, generated from spec/components/DashboardPanel.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardPanelProps {
  /**
   * Renders a drag handle after the panel (desktop only).
   * @default false
   */
  resizable?: boolean | undefined;
  /**
   * Content rendered above the body. Omitted when not provided.
   */
  headerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the default body content (`children`).
   */
  bodySlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content rendered below the body. Omitted when not provided.
   */
  footerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the default drag handle. Only rendered when `resizable` is set.
   */
  handleSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/DashboardPanel.json
