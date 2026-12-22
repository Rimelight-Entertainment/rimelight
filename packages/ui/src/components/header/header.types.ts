import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLHeaderTheme } from "../../themes.generated";

export type RLHeaderProps = Omit<
  InferThemeProps<typeof RLHeaderTheme>,
  "contain" | "sticky" | "fixed"
> & {
  /**
   * Whether the header content is constrained to the max-width container.
   *
   * @default true
   */
  contain?: boolean;
  /**
   * Whether the header sticks to the top of the viewport when scrolling.
   *
   * @default true
   */
  sticky?: boolean;
  /**
   * Whether the header is fixed to the viewport. Overrides `sticky`.
   *
   * @default false
   */
  fixed?: boolean;
  /**
   * Stacking order among registered headers.
   *
   * @default 0
   */
  stackIndex?: number;
  /**
   * Whether the header collapses when scrolling down.
   *
   * @default false
   */
  hideOnScroll?: boolean;
  /**
   * Layer role: a regular header or a banner stacked above it.
   *
   * @default "header"
   */
  layerType?: "header" | "banner";
  /**
   * Content rendered in the leading area.
   *
   * @default undefined
   */
  leadingSlot?: JSX.Element;
  /**
   * Replaces the center area content. Falls back to `children` when omitted.
   *
   * @default undefined
   */
  centerSlot?: JSX.Element;
  /**
   * Content rendered in the trailing area.
   *
   * @default undefined
   */
  trailingSlot?: JSX.Element;
};

// BEGIN GENERATED from spec/components/Header.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Header`, generated from spec/components/Header.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface HeaderProps {
  /**
   * Whether the header content is constrained to the max-width container.
   * @default true
   */
  contain?: boolean | undefined;
  /**
   * Whether the header sticks to the top of the viewport when scrolling.
   * @default true
   */
  sticky?: boolean | undefined;
  /**
   * Whether the header is fixed to the viewport. Overrides `sticky`.
   * @default false
   */
  fixed?: boolean | undefined;
  /**
   * Stacking order among registered headers.
   * @default 0
   */
  stackIndex?: number | undefined;
  /**
   * Whether the header collapses when scrolling down.
   * @default false
   */
  hideOnScroll?: boolean | undefined;
  /**
   * Layer role: a regular header or a banner stacked above it.
   * @default "header"
   */
  layerType?: "header" | "banner" | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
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
// END GENERATED from spec/components/Header.json
