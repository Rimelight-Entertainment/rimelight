import type { InferThemeProps } from "../../resolver";
import type { RLRatingTheme } from "../../themes.generated";

/**
 * Rating display root. Renders the root element and children only.
 * @status stub
 */
export type RLRatingProps = InferThemeProps<typeof RLRatingTheme>;

// BEGIN GENERATED from spec/components/Rating.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Rating`, generated from spec/components/Rating.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface RatingProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `RatingUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Rating.json
