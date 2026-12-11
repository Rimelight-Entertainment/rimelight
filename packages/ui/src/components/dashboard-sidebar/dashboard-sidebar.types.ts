import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLDashboardSidebarTheme } from "../../themes.generated";

export type RLDashboardSidebarProps = Omit<
  InferThemeProps<typeof RLDashboardSidebarTheme>,
  "side"
> & {
  /**
   * Edge of the layout the sidebar attaches to.
   * @default "left"
   */
  side?: "left" | "right" | undefined;
  /**
   * Enables the collapse toggle, which shrinks the sidebar to icon width (desktop only).
   * @default false
   */
  collapsible?: boolean;
  /**
   * Controlled collapsed state. Omit to let the component manage it.
   */
  collapsed?: boolean;
  /**
   * Called when the collapsed state should change.
   */
  onUpdateCollapsed?: (collapsed: boolean) => void;
  /**
   * Controlled open state of the mobile drawer. Omit to let the component manage it.
   */
  openMobile?: boolean;
  /**
   * Called when the mobile drawer should open or close.
   */
  onUpdateOpenMobile?: (open: boolean) => void;
  /**
   * Content rendered above the body. Omitted when not provided.
   */
  headerSlot?: JSX.Element;
  /**
   * Content rendered below the body. Omitted when not provided.
   */
  footerSlot?: JSX.Element;
};

// BEGIN GENERATED from spec/components/DashboardSidebar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardSidebar`, generated from spec/components/DashboardSidebar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardSidebarProps {
  /**
   * Edge of the layout the sidebar attaches to.
   * @default "left"
   */
  side?: "left" | "right" | undefined;
  /**
   * Enables the collapse toggle, which shrinks the sidebar to icon width (desktop only).
   * @default false
   */
  collapsible?: boolean | undefined;
  /**
   * Controlled collapsed state. Omit to let the component manage it.
   * @default false
   */
  collapsed?: boolean | undefined;
  /**
   * Controlled open state of the mobile drawer. Omit to let the component manage it.
   * @default false
   */
  openMobile?: boolean | undefined;
  /**
   * @default false
   */
  menu?: boolean | undefined;
  /**
   * Content rendered above the body. Omitted when not provided.
   */
  headerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content rendered below the body. Omitted when not provided.
   */
  footerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called when the collapsed state should change.
   */
  onUpdateCollapsed?: ((collapsed: boolean) => void) | undefined;
  /**
   * Called when the mobile drawer should open or close.
   */
  onUpdateOpenMobile?: ((open: boolean) => void) | undefined;
}
// END GENERATED from spec/components/DashboardSidebar.json
