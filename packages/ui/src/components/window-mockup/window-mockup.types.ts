import type { InferThemeProps } from "../../resolver";
import type { RLWindowMockupTheme } from "../../themes.generated";

/**
 * Window mockup container.
 *
 * @status stub
 */
export type RLWindowMockupProps = InferThemeProps<typeof RLWindowMockupTheme>;

// BEGIN GENERATED from spec/components/WindowMockup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `WindowMockup`, generated from spec/components/WindowMockup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface WindowMockupProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `WindowMockupUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/WindowMockup.json
