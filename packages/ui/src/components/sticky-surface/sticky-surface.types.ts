import type { InferThemeProps } from "../../resolver";
import type { RLStickySurfaceTheme } from "../../themes.generated";

export type RLStickySurfaceProps = Omit<
  InferThemeProps<typeof RLStickySurfaceTheme>,
  "stuckShadow"
> & {
  /**
   * Whether a shadow is applied once the surface is stuck to the top edge.
   *
   * @default true
   */
  stuckShadow?: boolean;
  /**
   * Pixels offset from top when sticky.
   *
   * @default 0
   */
  offsetTop?: number;
  /**
   * Z-index layer depth.
   *
   * @default 10
   */
  zIndex?: number;
  /** The root element owns its styling; `style` is not accepted. */
  style?: never;
};

// BEGIN GENERATED from spec/components/StickySurface.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `StickySurface`, generated from spec/components/StickySurface.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface StickySurfaceProps {
  /**
   * Whether a shadow is applied once the surface is stuck to the top edge.
   * @default true
   */
  stuckShadow?: boolean | undefined;
  /**
   * Pixels offset from top when sticky.
   * @default 0
   */
  offsetTop?: number | undefined;
  /**
   * Z-index layer depth.
   * @default 10
   */
  zIndex?: number | undefined;
  /**
   * Window position of the top of the scroll area, when it is below the stacked headers.
   * @default 0
   */
  stickAt?: number | undefined;
  /**
   * The root element owns its styling; `style` is not accepted.
   * Web only: A CSS style object: the root element is styled by the theme, so Slint has no equivalent.
   * @default null
   */
  style?: string | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/StickySurface.json
