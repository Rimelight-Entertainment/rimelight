import type { InferThemeProps } from "../../resolver";
import type { RLProgressTheme } from "../../themes.generated";

/**
 * Displays the completion state of a task.
 */
export type RLProgressProps = InferThemeProps<typeof RLProgressTheme> & ProgressProps;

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
   * Accessible name. Web `ariaLabel`; Slint `accessible-name`.
   * @default ""
   */
  ariaLabel?: string | undefined;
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
  /**
   * Content rendered after the indicator.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Progress.json
