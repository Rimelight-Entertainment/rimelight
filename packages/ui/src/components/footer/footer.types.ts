import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLFooterTheme } from "../../themes.generated";

export type RLFooterProps = Omit<InferThemeProps<typeof RLFooterTheme>, "contain"> & {
  /**
   * Whether to contain the footer content within a max-width container.
   *
   * @default false
   */
  contain?: boolean;
  /**
   * Content rendered in the leading area.
   *
   * @default undefined
   */
  leadingSlot?: SlotRenderer;
  /**
   * Replaces the center area content. Falls back to `children` when omitted.
   *
   * @default undefined
   */
  centerSlot?: SlotRenderer;
  /**
   * Content rendered in the trailing area.
   *
   * @default undefined
   */
  trailingSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/Footer.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Footer`, generated from spec/components/Footer.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface FooterProps {
  /**
   * Whether to contain the footer content within a max-width container.
   * @default false
   */
  contain?: boolean | undefined;
  /**
   * Content rendered in the leading area.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the center area content. Falls back to `children` when omitted.
   */
  centerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content rendered in the trailing area.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Footer.json
