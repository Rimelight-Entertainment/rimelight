import type { InferThemeProps } from "../../resolver";
import type { RLKnobTheme } from "../../themes.generated";

/**
 * Rotary control for selecting a value.
 * @status stub
 */
export type RLKnobProps = InferThemeProps<typeof RLKnobTheme>;

// BEGIN GENERATED from spec/components/Knob.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Knob`, generated from spec/components/Knob.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface KnobProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `KnobUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Knob.json
