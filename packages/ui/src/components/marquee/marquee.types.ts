import type { InferThemeProps } from "../../resolver";
import type { RLMarqueeTheme } from "../../themes.generated";

/** What the Marquee hands its children on the web: the scroll offset (px) the items are placed with. */
export interface RLMarqueeContext {
  offset: number;
}

export type RLMarqueeProps = Omit<
  InferThemeProps<typeof RLMarqueeTheme>,
  "orientation" | "children"
> &
  Omit<MarqueeProps, "orientation" | "children" | "style"> & {
    /**
     * Axis of marquee motion. `horizontal` scrolls the offset along x, `vertical` along y.
     *
     * @default "horizontal"
     */
    orientation?: "horizontal" | "vertical";
    /**
     * The items, placed by the caller at their position plus `offset`. A render function called with the offset.
     */
    children?: (ctx: RLMarqueeContext) => import("@solidjs/web").JSX.Element;
    /** The root element owns its styling; `style` is not accepted. */
    style?: never;
  };

// BEGIN GENERATED from spec/components/Marquee.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Marquee`, generated from spec/components/Marquee.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface MarqueeProps {
  /**
   * Axis of marquee motion. `horizontal` scrolls the offset along x, `vertical` along y.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Reverses the motion direction: right-to-left for horizontal, bottom-to-top for vertical.
   * @default false
   */
  reverse?: boolean | undefined;
  /**
   * Speed of animation in seconds (duration of one cycle).
   * @default 40
   */
  speed?: number | undefined;
  /**
   * Whether to pause the scroll while the marquee is hovered.
   * @default true
   */
  pauseOnHover?: boolean | undefined;
  /**
   * Length of one repeat of the run of items: their total size plus the spacing between them. Web: a number of px. 0 holds the scroll still.
   * @default 0
   */
  cycle?: number | undefined;
  /**
   * The root element owns its styling; `style` is not accepted.
   * Web only: A CSS style object: the root element is styled by the theme, so Slint has no equivalent.
   * @default null
   */
  style?: string | undefined;
  /**
   * Scroll offset of the items along the axis, from the Marquee element: the caller places each item at its position plus this offset. Read-only.
   * @default 0
   */
  offset?: number | undefined;
  /**
   * The items, placed by the caller at their position plus `offset`, with a copy of the run after `cycle`. Web: a render function called with `{ offset }` (px). Slint: the plain children, placed with the `offset` property.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Marquee.json
