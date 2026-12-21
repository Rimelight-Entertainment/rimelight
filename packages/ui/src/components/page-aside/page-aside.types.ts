import type { InferThemeProps } from "../../resolver";
import type { RLPageAsideTheme } from "../../themes.generated";

/**
 * Props for the page aside region.
 *
 * @status stub
 */
export type RLPageAsideProps = InferThemeProps<typeof RLPageAsideTheme>;

// BEGIN GENERATED from spec/components/PageAside.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PageAside`, generated from spec/components/PageAside.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PageAsideProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `PageAsideUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/PageAside.json
