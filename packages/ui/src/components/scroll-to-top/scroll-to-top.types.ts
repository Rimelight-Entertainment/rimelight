import type { InferThemeProps } from "../../resolver";
import type { RLScrollToTopTheme } from "../../themes.generated";

export type ScrollState = {
  isVisible: boolean;
  scrollPercentage: number;
};

export type RLScrollToTopProps = InferThemeProps<typeof RLScrollToTopTheme> & {
  /**
   * The scroll distance in pixels after which the button becomes visible.
   * @default 200
   */
  threshold?: number | undefined;
  /**
   * The width of the progress ring in pixels.
   * @default 6
   */
  progressWidth?: number | undefined;
  /**
   * Whether to render the scroll progress ring.
   * @default true
   */
  hasProgress?: boolean | undefined;
};

// BEGIN GENERATED from spec/components/ScrollToTop.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ScrollToTop`, generated from spec/components/ScrollToTop.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ScrollToTopProps {
  /**
   * The scroll distance in pixels after which the button becomes visible.
   * @default 200
   */
  threshold?: number | undefined;
  /**
   * The width of the progress ring in pixels.
   * @default 6
   */
  progressWidth?: number | undefined;
  /**
   * Whether to render the scroll progress ring.
   * @default true
   */
  hasProgress?: boolean | undefined;
}
// END GENERATED from spec/components/ScrollToTop.json
