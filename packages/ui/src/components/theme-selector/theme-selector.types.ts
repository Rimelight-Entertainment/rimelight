import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { ThemeColor } from "../../types";
import type { RLThemeSelectorTheme } from "../../themes.generated";

/**
 * Theme selector props. `@status stable`.
 */
export type RLThemeSelectorProps = InferThemeProps<typeof RLThemeSelectorTheme> &
  Pick<ThemeSelectorProps, "value"> & {
    /**
     * Display mode. `icon` renders a compact icon-only trigger.
     *
     * @default "select"
     */
    mode?: "select" | "icon" | undefined;

    /**
     * Color of the trigger.
     *
     * @default "primary"
     */
    color?: ThemeColor | undefined;

    /**
     * Size of the trigger.
     *
     * @default "md"
     */
    size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;

    /**
     * Called with the new preference after it is applied.
     */
    onUpdateValue?: ((theme: ThemePreference) => void) | undefined;

    /**
     * Content rendered after the select.
     */
    children?: JSX.Element | undefined;
  };

// BEGIN GENERATED from spec/components/ThemeSelector.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ThemeSelector`, generated from spec/components/ThemeSelector.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
/**
 */
export type ThemePreference = "light" | "dark" | "system";

export interface ThemeSelectorProps {
  /**
   * The chosen theme preference. Controlled with `onUpdateValue`. Native apps keep the saved choice here.
   * @default "system"
   */
  value?: "light" | "dark" | "system" | undefined;
  /**
   * Display mode. `icon` renders a compact icon-only trigger.
   * @default "select"
   */
  mode?: "select" | "icon" | undefined;
  /**
   * Color of the trigger.
   * @default "primary"
   */
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "info"
    | "success"
    | "warning"
    | "error"
    | "commentary"
    | "ideation"
    | "source"
    | (string & {})
    | undefined;
  /**
   * Size of the trigger.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Content rendered after the select.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called with the new preference after it is applied.
   */
  onUpdateValue?: ((theme: ThemePreference) => void) | undefined;
}
// END GENERATED from spec/components/ThemeSelector.json
