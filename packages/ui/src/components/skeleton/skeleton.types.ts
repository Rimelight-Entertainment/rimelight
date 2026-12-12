import type { InferThemeProps } from "../../resolver";
import type { RLSkeletonTheme } from "../../themes.generated";

/**
 * Loading placeholder. Wraps children to mirror their geometry while loading.
 */
export type RLSkeletonProps = InferThemeProps<typeof RLSkeletonTheme> & {
  /**
   * Whether the skeleton shimmer is shown instead of the children.
   * @default true
   */
  loading?: boolean | undefined;

  /**
   * Border radius in pixels used when a measured child has none.
   * @default undefined
   */
  fallbackBorderRadius?: number | undefined;
};

export interface SkeletonRect {
  x: number;
  y: number;
  width: number;
  height: number;
  tag: string;
  borderRadius: string;
}

export interface LeafElement {
  element: Element;
  borderRadius: string;
}

export interface WrappedCell {
  element: HTMLElement;
  span: HTMLSpanElement;
  borderRadius: string;
}

// BEGIN GENERATED from spec/components/Skeleton.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Skeleton`, generated from spec/components/Skeleton.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SkeletonProps {
  /**
   * Shows the placeholder over children while true.
   * @default true
   */
  loading?: boolean | undefined;
  /**
   * Shape of the placeholder.
   * @default "rounded"
   */
  shape?: "circle" | "rectangle" | "rounded" | undefined;
  /**
   * Corner radius in px when the measured radius is not available. 0 uses the measured radius.
   * @default 0
   */
  fallbackBorderRadius?: number | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `SkeletonUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * The content being loaded; masked while `loading`.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Skeleton.json
