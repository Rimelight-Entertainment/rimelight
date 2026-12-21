import type { InferThemeProps } from "../../resolver";
import type { RLPageHeaderTheme } from "../../themes.generated";

/**
 * Props for the page header region.
 *
 * @status stub
 */
export type RLPageHeaderProps = InferThemeProps<typeof RLPageHeaderTheme>;

// BEGIN GENERATED from spec/components/PageHeader.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PageHeader`, generated from spec/components/PageHeader.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PageHeaderProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `PageHeaderUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/PageHeader.json
