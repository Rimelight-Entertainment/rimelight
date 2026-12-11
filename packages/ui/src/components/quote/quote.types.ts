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
   * Replaces the children as the quoted text.
   */
  quoteSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Attribution rendered below the quote as a `figcaption`. Not rendered when omitted.
   */
  captionSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Quote.json
