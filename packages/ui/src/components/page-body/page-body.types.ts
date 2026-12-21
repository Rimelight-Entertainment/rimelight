import type { InferThemeProps } from "../../resolver";
import type { RLPageBodyTheme } from "../../themes.generated";

/**
 * Props for the page body region.
 *
 * @status stub
 */
export type RLPageBodyProps = InferThemeProps<typeof RLPageBodyTheme>;

// BEGIN GENERATED from spec/components/PageBody.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PageBody`, generated from spec/components/PageBody.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PageBodyProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `PageBodyUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/PageBody.json
