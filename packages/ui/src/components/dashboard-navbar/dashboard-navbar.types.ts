import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLDashboardNavbarTheme } from "../../themes.generated";

export type RLDashboardNavbarProps = InferThemeProps<typeof RLDashboardNavbarTheme> & {
  /**
   * Icon name shown before the title. Ignored when `leadingSlot` is provided.
   */
  icon?: string;
  /**
   * Title text. Ignored when `titleSlot` is provided.
   */
  title?: string;
  /**
   * Edge the mobile sidebar toggle sits on.
   * @default "left"
   */
  side?: "left" | "right";
  /**
   * Shows the mobile sidebar toggle button.
   * @default true
   */
  hasToggle?: boolean;
  /**
   * Replaces the whole leading region (icon, title and toggle excluded from the default layout).
   */
  leadingSlot?: JSX.Element;
  /**
   * Replaces the default icon. Ignored when `leadingSlot` is provided.
   */
  iconSlot?: JSX.Element;
  /**
   * Replaces the default title text. Ignored when `leadingSlot` is provided.
   */
  titleSlot?: JSX.Element;
  /**
   * Replaces the center content. Falls back to `children`.
   */
  centerSlot?: JSX.Element;
  /**
   * Content rendered at the trailing edge, before the toggle when `side` is `"right"`.
   */
  trailingSlot?: JSX.Element;
  /**
   * Fires when the mobile sidebar toggle is pressed. The app opens the sidebar through its `openMobile` value.
   */
  onToggleSidebar?: () => void;
};

// BEGIN GENERATED from spec/components/DashboardNavbar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardNavbar`, generated from spec/components/DashboardNavbar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardNavbarProps {
  /**
   * Icon name shown before the title. Ignored when `leadingSlot` is provided.
   * @default null
   */
  icon?: string | undefined;
  /**
   * Title text. Ignored when `titleSlot` is provided.
   * @default null
   */
  title?: string | undefined;
  /**
   * Edge the mobile sidebar toggle sits on.
   * @default "left"
   */
  side?: "left" | "right" | undefined;
  /**
   * Shows the mobile sidebar toggle button.
   * @default true
   */
  hasToggle?: boolean | undefined;
  /**
   * Replaces the whole leading region (icon, title and toggle excluded from the default layout).
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the default icon. Ignored when `leadingSlot` is provided.
   */
  iconSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the default title text. Ignored when `leadingSlot` is provided.
   */
  titleSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the center content. Falls back to `children`.
   */
  centerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content rendered at the trailing edge, before the toggle when `side` is `"right"`.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the mobile sidebar toggle is pressed. The app opens the sidebar through its `openMobile` value.
   */
  onToggleSidebar?: (() => void) | undefined;
}
// END GENERATED from spec/components/DashboardNavbar.json
