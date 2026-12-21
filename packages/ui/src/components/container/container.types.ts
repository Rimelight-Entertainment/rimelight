import type { InferThemeProps } from "../../resolver";
import type { RLContainerTheme } from "../../themes.generated";

export type RLContainerProps = InferThemeProps<typeof RLContainerTheme>;

// BEGIN GENERATED from spec/components/Container.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Container`, generated from spec/components/Container.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ContainerProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `ContainerUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Container.json
