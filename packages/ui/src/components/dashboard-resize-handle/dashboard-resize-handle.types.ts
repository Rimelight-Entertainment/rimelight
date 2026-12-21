import type { InferThemeProps } from "../../resolver";
import type { RLDashboardResizeHandleTheme } from "../../themes.generated";

/**
 * Drag handle between two dashboard panels. Rendered with `role="separator"`.
 * @default as "div"
 */
export type RLDashboardResizeHandleProps = InferThemeProps<typeof RLDashboardResizeHandleTheme>;

// BEGIN GENERATED from spec/components/DashboardResizeHandle.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardResizeHandle`, generated from spec/components/DashboardResizeHandle.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardResizeHandleProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `DashboardResizeHandleUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/DashboardResizeHandle.json
