import type { InferThemeProps } from "../../resolver";
import type { RLPlaceholderTheme } from "../../themes.generated";

export type RLPlaceholderProps = InferThemeProps<typeof RLPlaceholderTheme>;

// BEGIN GENERATED from spec/components/Placeholder.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Placeholder`, generated from spec/components/Placeholder.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PlaceholderProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `PlaceholderUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Placeholder.json
