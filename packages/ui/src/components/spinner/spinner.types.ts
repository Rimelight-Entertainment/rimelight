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
}
// END GENERATED from spec/components/Spinner.json
