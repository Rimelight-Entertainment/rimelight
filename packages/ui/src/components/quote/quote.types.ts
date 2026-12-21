import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLQuoteTheme } from "../../themes.generated";

export type RLQuoteProps = InferThemeProps<typeof RLQuoteTheme> & {
  /**
   * Replaces the children as the quoted text.
   * @default undefined (renders `children`)
   */
  quoteSlot?: SlotRenderer;
  /**
   * Attribution rendered below the quote as a `figcaption`. Not rendered when omitted.
   * @default undefined
   */
  captionSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/Quote.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Quote`, generated from spec/components/Quote.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface QuoteProps {
  /**
   * Element the root renders as.
   * Web only: DOM tag; no meaning outside the DOM.
   * @default "figure"
   */
  as?: import("@solidjs/web").ValidComponent | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `QuoteUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Replaces the children as the quoted text.
   */
  quoteSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Attribution rendered below the quote as a `figcaption`. Not rendered when omitted.
   */
  captionSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Quote.json
