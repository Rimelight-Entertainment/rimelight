import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLPageTheme } from "../../themes.generated";

/**
 * Props for the page layout. Leading and trailing columns are rendered only when their slot is provided.
 */
export type RLPageProps = Omit<
  InferThemeProps<typeof RLPageTheme>,
  "hasLeading" | "hasTrailing"
> & {
  /**
   * Content rendered in the leading column. The column is only rendered when provided.
   *
   * @default undefined
   */
  leadingSlot?: SlotRenderer;
  /**
   * Content rendered in the trailing column. The column is only rendered when provided.
   *
   * @default undefined
   */
  trailingSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/Page.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Page`, generated from spec/components/Page.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PageProps {
  /**
   * Content rendered in the leading column. The column is only rendered when provided.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content rendered in the trailing column. The column is only rendered when provided.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Page.json
