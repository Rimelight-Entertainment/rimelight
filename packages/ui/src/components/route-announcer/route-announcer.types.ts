import type { InferThemeProps } from "../../resolver";
import type { ThemeColor } from "../../types";
import type { RLRouteAnnouncerTheme } from "../../themes.generated";

export type RouteAnnouncerProgressSize = "xs" | "sm" | "md" | "lg" | "xl";

/**
 * Progress bar options. Used in place of the boolean `progress`.
 */
export interface RouteAnnouncerProgressOptions {
  /**
   * Theme color of the progress bar.
   * @default undefined; the `color` prop applies, otherwise "primary".
   */
  color?: ThemeColor;

  /**
   * Height of the progress bar.
   * @default undefined; the `size` prop applies, otherwise "md".
   */
  size?: RouteAnnouncerProgressSize;

  /**
   * Additional classes for the progress bar container.
   * @default undefined
   */
  class?: string;
}

/**
 * Route announcer props. `@status stable`.
 */
export type RLRouteAnnouncerProps = InferThemeProps<typeof RLRouteAnnouncerTheme> & {
  /**
   * Custom prefix to announce when `document.title` is empty.
   * @default translated "Navigated to"
   */
  prefix?: string;

  /**
   * Whether to display the visual top navigation progress bar during async route transitions.
   * Pass an options object to set the progress bar color, size and class.
   * @default true
   */
  progress?: boolean | RouteAnnouncerProgressOptions;
};

// BEGIN GENERATED from spec/components/RouteAnnouncer.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `RouteAnnouncer`, generated from spec/components/RouteAnnouncer.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface RouteAnnouncerProps {
  /**
   * Custom prefix to announce when `document.title` is empty.
   * @default null
   */
  prefix?: string | undefined;
  /**
   * Whether to display the visual top navigation progress bar during async route transitions. Pass an options object to set the progress bar color, size and class.
   * @default true
   */
  progress?: string | undefined;
  /**
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Content rendered after the loading indicator.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/RouteAnnouncer.json
