import type { InferThemeProps } from "../../resolver";
import type { RLScrollAreaTheme } from "../../themes.generated";

export type RLScrollAreaProps = Omit<
  InferThemeProps<typeof RLScrollAreaTheme>,
  "visible" | "sized"
> & {
  /**
   * Which scrollbars are rendered. `both` renders vertical and horizontal bars.
   *
   * @default "vertical"
   */
  orientation?: "vertical" | "horizontal" | "both";
  /**
   * Scrollbar visibility delay in ms.
   *
   * @default 600
   */
  scrollHideDelay?: number;
  /**
   * Fixed height of the root. Numbers are treated as pixels.
   *
   * @default undefined
   */
  height?: string | number;
};

// BEGIN GENERATED from spec/components/ScrollArea.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ScrollArea`, generated from spec/components/ScrollArea.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ScrollAreaProps {
  /**
   * Which scrollbars are shown.
   * @default "vertical"
   */
  orientation?: "vertical" | "horizontal" | "both" | undefined;
  /**
   * Time in ms before the scrollbars hide. Slint: planned.
   * @default 600
   */
  scrollHideDelay?: number | undefined;
  /**
   * Fixed height in px. 0 fills the parent.
   * @default 0
   */
  height?: number | undefined;
  /**
   * Accessible name of the region.
   * @default "Scrolling region"
   */
  ariaLabel?: string | undefined;
  /**
   * Scrolled content.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/ScrollArea.json
