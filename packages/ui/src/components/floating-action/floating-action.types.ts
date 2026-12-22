import type { InferThemeProps } from "../../resolver";
import type { RLFloatingActionTheme } from "../../themes.generated";

/**
 * Floating action button anchored to a corner of its container.
 * @status stub
 * @default as "div"
 */
export type RLFloatingActionProps = InferThemeProps<typeof RLFloatingActionTheme>;

// BEGIN GENERATED from spec/components/FloatingAction.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `FloatingAction`, generated from spec/components/FloatingAction.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface FloatingActionProps {
  /**
   * Per-slot class overrides, merged over the theme.
   * Web only: Object of class strings per slot; DOM only.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Extra classes on the root element.
   * Web only: CSS class; DOM only.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Action content, placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/FloatingAction.json
