import type { JSX } from "@solidjs/web";
import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLPopoverTheme } from "../../themes.generated";

export type RLPopoverProps = InferThemeProps<typeof RLPopoverTheme> & {
  /**
   * Which interactions open the popover: `"click"`, `"hover"`, or `"both"`.
   *
   * @default "both"
   */
  mode?: "click" | "hover" | "both" | undefined;
  /**
   * Controlled open state.
   */
  open?: boolean | undefined;
  /**
   * Label of a default trigger button. Rendered only when `triggerSlot` is not set.
   */
  triggerLabel?: string | undefined;
  /**
   * Popover body content.
   */
  children?: JSX.Element | undefined;
  /**
   * Trigger element. Replaces the default trigger button.
   */
  triggerSlot?: SlotRenderer | undefined;
  /**
   * Called whenever the open state changes through a click or outside click.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
};

// BEGIN GENERATED from spec/components/Popover.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Popover`, generated from spec/components/Popover.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PopoverProps {
  /**
   * Interactions that open the popover. Slint implements click only until the owner decides on hover (review O-3).
   * @default "both"
   */
  mode?: "click" | "hover" | "both" | undefined;
  /**
   * Controlled open state. Bind with `onUpdateOpen`; unset means the popover keeps its own state.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Horizontal alignment of the panel to the trigger.
   * @default "start"
   */
  align?: "start" | "center" | "end" | undefined;
  /**
   * Side of the trigger the panel opens on. Slint flips when there is no room.
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right" | undefined;
  /**
   * Gap between trigger and panel, px. Web default not documented in the source; 4 chosen (review).
   * @default 4
   */
  sideOffset?: number | undefined;
  /**
   * Accessible name of the panel when it has no visible heading.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Element that opens the popover, placed inside the popover. Typed: read-only state (`focused`, `hovered`, `pressed`). The popover opens on the press edge (`pressed` going true).
   */
  triggerSlot?: (ctx: {
    focused: boolean;
    hovered: boolean;
    pressed: boolean;
    activated: () => void;
    restoreFocus: () => void;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Panel content, placed inside the popup (`@children`).
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onOpened?: (() => void) | undefined;
  onClosed?: (() => void) | undefined;
}
// END GENERATED from spec/components/Popover.json
