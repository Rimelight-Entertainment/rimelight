import type { InferThemeProps } from "../../resolver";
import type { RLLabelTheme } from "../../themes.generated";

export type RLLabelProps = InferThemeProps<typeof RLLabelTheme> & {
  /**
   * Id of the form control this label describes.
   * @default undefined
   */
  for?: string | undefined;
  /**
   * The control this label describes is disabled. Sets `data-disabled` on the label, so the theme's `disabled:` styles it.
   * @default false
   */
  disabled?: boolean | undefined;
};
