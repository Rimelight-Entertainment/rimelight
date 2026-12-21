import type { InferThemeProps } from "../../resolver";
import type { RLMainTheme } from "../../themes.generated";

export type RLMainProps = InferThemeProps<typeof RLMainTheme>;

// BEGIN GENERATED from spec/components/Main.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Main`, generated from spec/components/Main.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface MainProps {
  /**
   * Element the root renders as.
   * Web only: DOM tag; no meaning outside the DOM.
   * @default "main"
   */
  as?: import("@solidjs/web").ValidComponent | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `MainUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Main.json
