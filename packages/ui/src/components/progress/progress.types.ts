import type { InferThemeProps } from "../../resolver";
import type { RLProgressTheme } from "../../themes.generated";

/**
 * Displays the completion state of a task.
 */
export type RLProgressProps = InferThemeProps<typeof RLProgressTheme> & {
  /**
   * Current value, clamped into `[0, max]`.
   * @default 0
   */
  value?: number | undefined;

  /**
   * Upper bound of the progress range. Non-finite or non-positive values fall back to 100.
   * @default 100
   */
  max?: number | undefined;
};

// BEGIN GENERATED from spec/components/Progress.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Progress`, generated from spec/components/Progress.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ProgressProps {
  /**
   * Current value between 0 and `max`.
   * @default 0
   */
  value?: number | undefined;
  /**
   * Value that means complete.
   * @default 100
   */
  max?: number | undefined;
  /**
   * Shows an indeterminate animation; `value` is ignored.
   * @default false
   */
  indeterminate?: boolean | undefined;
  /**
   * Palette for the fill.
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
   * Bar thickness token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `ProgressUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
}
// END GENERATED from spec/components/Progress.json
