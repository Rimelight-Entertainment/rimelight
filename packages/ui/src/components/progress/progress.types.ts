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
