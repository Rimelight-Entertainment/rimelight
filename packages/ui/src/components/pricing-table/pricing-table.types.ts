import type { InferThemeProps } from "../../resolver";
import type { RLPricingTableTheme } from "../../themes.generated";

/**
 * Props for the pricing table component.
 *
 * @status stub
 */
export type RLPricingTableProps = InferThemeProps<typeof RLPricingTableTheme>;

// BEGIN GENERATED from spec/components/PricingTable.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PricingTable`, generated from spec/components/PricingTable.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PricingTableProps {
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
   * Per-slot class overrides, merged over the theme. On Slint, the `PricingTableUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/PricingTable.json
