import type { InferThemeProps } from "../../resolver";
import type { RLPricingPlanTheme } from "../../themes.generated";

/**
 * Props for the pricing plan component.
 *
 * @status stub
 */
export type RLPricingPlanProps = InferThemeProps<typeof RLPricingPlanTheme>;

// BEGIN GENERATED from spec/components/PricingPlan.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PricingPlan`, generated from spec/components/PricingPlan.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PricingPlanProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `PricingPlanUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/PricingPlan.json
