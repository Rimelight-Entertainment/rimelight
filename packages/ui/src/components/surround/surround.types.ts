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

// BEGIN GENERATED from spec/components/Surround.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Surround`, generated from spec/components/Surround.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SurroundProps {
  /**
   * The previous item. Omit or pass `null` to hide the previous link.
   * @default null
   */
  prev?: string | undefined;
  /**
   * The next item. Omit or pass `null` to hide the next link.
   * @default null
   */
  next?: string | undefined;
  /**
   * @default null
   */
  side?: "prev" | "next" | undefined;
}
// END GENERATED from spec/components/Surround.json
