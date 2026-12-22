import type { InferThemeProps } from "../../resolver";
import type { RLSpeedDialTheme } from "../../themes.generated";

/**
 * Speed dial: a floating button that expands into a set of related actions.
 * @status stub
 * @default as "div"
 */
export type RLSpeedDialProps = InferThemeProps<typeof RLSpeedDialTheme>;

// BEGIN GENERATED from spec/components/SpeedDial.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `SpeedDial`, generated from spec/components/SpeedDial.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SpeedDialProps {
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
   * Speed-dial actions, placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/SpeedDial.json
