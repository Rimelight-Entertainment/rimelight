import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLTooltipTheme } from "../../themes.generated";

export type RLTooltipProps = Omit<InferThemeProps<typeof RLTooltipTheme>, "placement"> & {
  /**
   * Plain text shown inside the tooltip. Used when `contentSlot` is not set.
   */
  body?: string | undefined;
  /**
   * Placement of the tooltip relative to the trigger.
   *
   * @default "top"
   */
  placement?: "top" | "bottom" | "left" | "right" | undefined;
  /**
   * Controlled open state. Hover and focus on the trigger request open changes through `onUpdateOpen`.
   *
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Trigger content.
   */
  children?: JSX.Element | undefined;
  /**
   * Rich content in place of the `body` text. Takes precedence over the `body` string.
   */
  contentSlot?: SlotRenderer;
  /**
   * The element the tooltip is attached to. Receives the trigger state; when set it renders in place of `children`.
   */
  triggerSlot?: TooltipProps["triggerSlot"];
  /**
   * Key labels shown after the body, for example `["Ctrl", "K"]`.
   * @default undefined
   */
  shortcut?: string[] | undefined;
  /**
   * Called whenever the open state changes through hover or focus.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
};

// BEGIN GENERATED from spec/components/Tooltip.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Tooltip`, generated from spec/components/Tooltip.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TooltipProps {
  /**
   * Tooltip text.
   * @default ""
   */
  body?: string | undefined;
  /**
   * Keys shown after the text, one entry per key (for example ["Ctrl", "K"]).
   * @default []
   */
  shortcut?: string[] | undefined;
  /**
   * Side of the trigger.
   * @default "top"
   */
  placement?: "top" | "bottom" | "left" | "right" | undefined;
  /**
   * Whether the tooltip is open. Controlled with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `TooltipUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * The element the tooltip is attached to. Caller places it.
   */
  triggerSlot?: (ctx: {
    focused: boolean;
    hovered: boolean;
    pressed: boolean;
    restoreFocus: () => void;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Rich content in place of the `body` text. Renamed from `body`, which is the prop name. On Slint the children are drawn in the in-place bubble, and show on hover as well as when open.
   */
  contentSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the tooltip opens or closes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
}
// END GENERATED from spec/components/Tooltip.json
