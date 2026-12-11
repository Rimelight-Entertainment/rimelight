import type { InferThemeProps } from "../../resolver";
import type { RLIconTheme } from "../../themes.generated";

/**
 * Renders a named icon as an inline element.
 */
export type RLIconProps = InferThemeProps<typeof RLIconTheme> & {
  /**
   * Icon name resolved by the icon registry.
   * @default undefined
   */
  name: string;
};

// BEGIN GENERATED from spec/components/Icon.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Icon`, generated from spec/components/Icon.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface IconProps {
  /**
   * Icon name, `set:name` or a Rimelight name. Required.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Icon size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
}
// END GENERATED from spec/components/Icon.json
