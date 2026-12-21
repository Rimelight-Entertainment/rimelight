import type { InferThemeProps } from "../../resolver";
import type { RLMarqueeTheme } from "../../themes.generated";

export type RLMarqueeProps = Omit<
  InferThemeProps<typeof RLMarqueeTheme>,
  "orientation" | "pauseOnHover"
> & {
  /**
   * Axis of marquee motion. `horizontal` scrolls along x, `vertical` along y.
   *
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical";
  /**
   * Reverses the motion direction: right-to-left for horizontal, bottom-to-top for vertical.
   *
   * @default false
   */
  reverse?: boolean;
  /**
   * Speed of animation in seconds (duration of scroll cycle). Omit to use the theme duration (40s).
   *
   * @default 40
   */
  speed?: number;
  /**
   * Whether to pause scroll animation while the marquee is hovered.
   *
   * @default true
   */
  pauseOnHover?: boolean;
  /**
   * Gap between marquee items (e.g. "1rem" or 16). Omit to use the theme gap.
   *
   * @default undefined
   */
  gap?: string | number;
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
   * Axis of marquee motion. `horizontal` scrolls along x, `vertical` along y.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Reverses the motion direction: right-to-left for horizontal, bottom-to-top for vertical.
   * @default false
   */
  reverse?: boolean | undefined;
  /**
   * Speed of animation in seconds (duration of scroll cycle). Omit to use the theme duration (40s).
   * @default 40
   */
  speed?: number | undefined;
  /**
   * Whether to pause scroll animation while the marquee is hovered.
   * @default true
   */
  pauseOnHover?: boolean | undefined;
  /**
   * Gap between marquee items (e.g. "1rem" or 16). Omit to use the theme gap.
   * @default null
   */
  gap?: string | undefined;
  /**
   * The root element owns its styling; `style` is not accepted.
   * @default null
   */
  style?: string | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Marquee.json
