import type { InferThemeProps } from "../../resolver";
import type { RLSpinnerTheme } from "../../themes.generated";

/**
 * Animated loading indicator.
 */
export type RLSpinnerProps = InferThemeProps<typeof RLSpinnerTheme>;

// BEGIN GENERATED from spec/components/Spinner.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Spinner`, generated from spec/components/Spinner.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SpinnerProps {
  /**
   * Size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Palette for the spinner.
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
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `SpinnerUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content placed by the caller inside the spinner.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Spinner.json
