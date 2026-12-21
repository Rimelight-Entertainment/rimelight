import type { InferThemeProps } from "../../resolver";
import type { RLAspectRatioTheme } from "../../themes.generated";

export type RLAspectRatioProps = InferThemeProps<typeof RLAspectRatioTheme> & {
  /**
   * The aspect ratio fraction/decimal (e.g. 16/9, 4/3, 1). Non-finite or non-positive values fall
   * back to 1 (square).
   *
   * @default 1
   */
  ratio?: number;
};

// BEGIN GENERATED from spec/components/AspectRatio.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `AspectRatio`, generated from spec/components/AspectRatio.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface AspectRatioProps {
  /**
   * The aspect ratio fraction/decimal (e.g. 16/9, 4/3, 1). Non-finite or non-positive values fall back to 1 (square).
   * @default 1
   */
  ratio?: number | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/AspectRatio.json
