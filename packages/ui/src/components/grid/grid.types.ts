import type { InferThemeProps } from "../../resolver";
import type { RLGridTheme } from "../../themes.generated";

export type RLGridProps = Omit<InferThemeProps<typeof RLGridTheme>, "cols"> & {
  /**
   * Number of columns at the largest breakpoint.
   *
   * @default 2
   */
  cols?: 1 | 2 | 3 | 4 | 5 | 6;
};

// BEGIN GENERATED from spec/components/Grid.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Grid`, generated from spec/components/Grid.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface GridProps {
  /**
   * Number of columns at the largest breakpoint.
   * @default 2
   */
  cols?: string | undefined;
  /**
   * @default "md"
   */
  gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * @default false
   */
  stagger?: boolean | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Grid.json
