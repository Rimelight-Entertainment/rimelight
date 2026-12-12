import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLHoverCardTheme } from "../../themes.generated";

export type RLHoverCardProps = Omit<InferThemeProps<typeof RLHoverCardTheme>, "side"> & {
  /**
   * Label of a default trigger. Rendered only when `triggerSlot` is not set.
   */
  triggerLabel?: string | undefined;
  /**
   * Edge of the trigger the card attaches to.
   *
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right" | undefined;
  /**
   * Controlled open state. Hover and focus on the trigger request open changes through `onUpdateOpen`.
   *
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Card body content.
   */
  children?: JSX.Element | undefined;
  /**
   * Trigger element. Replaces `triggerLabel`.
   */
  triggerSlot?: JSX.Element | undefined;
  /**
   * Called whenever the open state changes through hover, focus, or Escape.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
};

// BEGIN GENERATED from spec/components/HoverCard.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `HoverCard`, generated from spec/components/HoverCard.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface HoverCardProps {
  /**
   * Edge of the trigger the card attaches to.
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right" | undefined;
  /**
   * Controlled open state. Hover and focus request changes through `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Alignment of the card to the trigger.
   * @default "center"
   */
  align?: "start" | "center" | "end" | undefined;
  /**
   * Element in the page that the card attaches to. Typed read-only state (`focused`, `hovered`, `pressed`).
   */
  triggerSlot?: (ctx: {
    focused: boolean;
    hovered: boolean;
    pressed: boolean;
    restoreFocus: () => void;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Card content, placed inside the popup.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/HoverCard.json
