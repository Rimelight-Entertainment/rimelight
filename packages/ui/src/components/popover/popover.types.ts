import type { JSX } from "@solidjs/web";
import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLPopoverTheme } from "../../themes.generated";

export type RLPopoverProps = InferThemeProps<typeof RLPopoverTheme> &
  Pick<PopoverProps, "panelWidth" | "contentPadding" | "contentSpacing"> & {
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
   * Interactions that open the popover: a press (click), the pointer over the trigger (hover), or both.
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
   * Side of the trigger the panel opens on. A bottom or right panel flips to the other side when the window has no room, and the panel stays inside the window on both axes.
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right" | undefined;
  /**
   * Gap between trigger and panel, px. Web default not documented in the source; 4 chosen (review).
   * @default 4
   */
  sideOffset?: number | undefined;
  /**
   * Panel padding and gap, from the theme's size variant (xs to xl).
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Width of the panel, px. 0 fits the panel to its content.
   * @default 0
   */
  panelWidth?: number | undefined;
  /**
   * Accessible name of the panel when it has no visible heading.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Padding of the panel, px. Negative uses the theme's padding for the size.
   * @default -1
   */
  contentPadding?: number | undefined;
  /**
   * Gap between the panel's children, px. Negative uses the theme's gap for the size.
   * @default -1
   */
  contentSpacing?: number | undefined;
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

/** The placements a popover accepts, as the props type declares them. */
export type PopoverPlacement = NonNullable<RLPopoverProps["placement"]>;
