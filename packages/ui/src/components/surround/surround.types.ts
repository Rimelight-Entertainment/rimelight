import type { InferThemeProps } from "../../resolver";
import type { RLSurroundTheme } from "../../themes.generated";

export interface SurroundItem {
  label: string;
  href: string;
}

export type RLSurroundProps = Omit<InferThemeProps<typeof RLSurroundTheme>, "side"> & {
  /**
   * The previous item. Omit or pass `null` to hide the previous link.
   *
   * @default undefined
   */
  prev?: SurroundItem | null | undefined;
  /**
   * The next item. Omit or pass `null` to hide the next link.
   *
   * @default undefined
   */
  next?: SurroundItem | null | undefined;
};
