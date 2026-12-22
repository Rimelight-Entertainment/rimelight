import type { InferThemeProps } from "../../resolver";
import type { RLLogoTheme } from "../../themes.generated";

export type RLLogoProps = Omit<InferThemeProps<typeof RLLogoTheme>, "as"> & {
  /**
   * Logo set key from the UI config `logos` map (e.g. `logomark`, `wordmark`).
   *
   * @default "logomark"
   */
  variant?: string;
  /**
   * Logo asset key within the set (e.g. `color`, `black`, `white`). When omitted, the
   * light and dark assets switch automatically.
   *
   * @default undefined
   */
  mode?: string;
  /**
   * Image URL that overrides the configured logo set.
   *
   * @default undefined
   */
  src?: string;
  /**
   * Image URL shown in light colour mode when `mode` is unset. Overrides the set's light asset.
   *
   * @default undefined
   */
  lightSrc?: string;
  /**
   * Image URL shown in dark colour mode when `mode` is unset. Overrides the set's dark asset.
   *
   * @default undefined
   */
  darkSrc?: string;
  /**
   * Alt text for the logo image. Also used as the root `aria-label`.
   *
   * @default ""
   */
  alt?: string;
  /**
   * Link target of the root element. Localized by the link.
   *
   * @default "/"
   */
  href?: string;
};

// BEGIN GENERATED from spec/components/Logo.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Logo`, generated from spec/components/Logo.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface LogoProps {
  /**
   * Logo set key from the UI config `logos` map (e.g. `logomark`, `wordmark`).
   * Open key: Keys of the user-configured `logos` map; the set of logo sets is not fixed by the design system.
   * @default "logomark"
   */
  variant?: string | undefined;
  /**
   * Logo asset key within the set (e.g. `color`, `black`, `white`). When omitted, the light and dark assets switch automatically.
   * @default null
   */
  mode?: string | undefined;
  /**
   * Image URL that overrides the configured logo set.
   * @default null
   */
  src?: string | undefined;
  /**
   * Image URL shown in light colour mode when `mode` is unset. Overrides the set's light asset.
   * @default null
   */
  lightSrc?: string | undefined;
  /**
   * Image URL shown in dark colour mode when `mode` is unset. Overrides the set's dark asset.
   * @default null
   */
  darkSrc?: string | undefined;
  /**
   * Alt text for the logo image. Also used as the root accessible name.
   * @default ""
   */
  alt?: string | undefined;
  /**
   * Link target of the root element. Localized by the link.
   * @default "/"
   */
  href?: string | undefined;
  /**
   * Logomark content, shown when no logo source is set.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Logo.json
