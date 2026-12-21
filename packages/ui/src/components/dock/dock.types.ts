import type { InferThemeProps } from "../../resolver";
import type { RLDockTheme } from "../../themes.generated";

/**
 * Dock container for pinned actions.
 * @status stub
 * @default as "div"
 */
export type RLDockProps = InferThemeProps<typeof RLDockTheme>;

// BEGIN GENERATED from spec/components/Dock.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Dock`, generated from spec/components/Dock.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DockProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `DockUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Dock.json
