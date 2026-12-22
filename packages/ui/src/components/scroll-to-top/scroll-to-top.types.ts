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
  /**
   * How far the page is scrolled, in px. Used with `scrollRange` when the app tracks the scroll itself.
   * @default 0
   */
  scrollTop?: number | undefined;
  /**
   * How far the page can scroll, in px. Above zero, `scrollTop` over this is the progress; zero reads the window.
   * @default 0
   */
  scrollRange?: number | undefined;
  /**
   * Fires when the button is pressed, after the window scrolls to the top.
   */
  onToTop?: (() => void) | undefined;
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
  /**
   * How far the page is scrolled, px. The web reads the window; Slint is given it by the app.
   * @default 0
   */
  scrollTop?: number | undefined;
  /**
   * How far the page can scroll, px: the content height less the viewport height. The progress ring is `scrollTop` over this.
   * @default 0
   */
  scrollRange?: number | undefined;
  /**
   * Per-slot class overrides, merged over the theme.
   * Web only: Object of class strings per slot; DOM only.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Extra classes on the root element.
   * Web only: CSS class; DOM only.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Icon content, in place of the default arrow-up icon.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * The button was pressed. The web scrolls the window to the top itself; Slint has no window scroll, so the app does.
   */
  onToTop?: (() => void) | undefined;
}
// END GENERATED from spec/components/ScrollToTop.json
