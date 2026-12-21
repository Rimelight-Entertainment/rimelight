import type { InferThemeProps } from "../../resolver";
import type { RLPhoneMockupTheme } from "../../themes.generated";

/**
 * Phone mockup container.
 *
 * @status stub
 */
export type RLPhoneMockupProps = InferThemeProps<typeof RLPhoneMockupTheme>;

// BEGIN GENERATED from spec/components/PhoneMockup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PhoneMockup`, generated from spec/components/PhoneMockup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PhoneMockupProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `PhoneMockupUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/PhoneMockup.json
