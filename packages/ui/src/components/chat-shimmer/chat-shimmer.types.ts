import type { InferThemeProps } from "../../resolver";
import type { RLChatShimmerTheme } from "../../themes.generated";

/**
 * Props for `RLChatShimmer`. Animated gradient text that signals in-progress activity.
 */
export type RLChatShimmerProps = InferThemeProps<typeof RLChatShimmerTheme>;

// BEGIN GENERATED from spec/components/ChatShimmer.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ChatShimmer`, generated from spec/components/ChatShimmer.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChatShimmerProps {
  /**
   * Element the root renders as.
   * Web only: DOM tag; no meaning outside the DOM.
   * @default "span"
   */
  as?: import("@solidjs/web").ValidComponent | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `ChatShimmerUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/ChatShimmer.json
