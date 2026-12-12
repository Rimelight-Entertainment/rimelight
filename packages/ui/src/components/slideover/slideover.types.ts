import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLSlideoverTheme } from "../../themes.generated";

export type SlideoverSide = "top" | "right" | "bottom" | "left";

export type RLSlideoverProps = Omit<
  InferThemeProps<typeof RLSlideoverTheme>,
  "side" | "children"
> & {
  /**
   * Edge the sheet slides in from.
   *
   * @default "left"
   */
  side?: SlideoverSide | undefined;
  /**
   * Controlled open state.
   */
  open?: boolean | undefined;
  /**
   * Title of the sheet. Use `titleSlot` for JSX.
   */
  title?: string | undefined;
  /**
   * Description of the sheet. Use `descriptionSlot` for JSX.
   */
  description?: string | undefined;
  /**
   * Label of a default trigger button. Rendered only when `triggerSlot` is not set.
   */
  triggerLabel?: string | undefined;
  /**
   * Whether the sheet can be dismissed by the close button, Escape, or clicking the backdrop.
   *
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Keep content mounted in the DOM when hidden.
   *
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Render in a portal attached to `document.body` or the given element.
   * Set to false to render inline.
   *
   * @default true
   */
  portal?: boolean | HTMLElement | undefined;
  /**
   * Body content of the sheet.
   */
  children?: JSX.Element | undefined;
  /**
   * Trigger element. Replaces the default trigger button.
   */
  triggerSlot?: SlotRenderer | undefined;
  /**
   * Title content. Takes precedence over the `title` string.
   */
  titleSlot?: SlotRenderer | undefined;
  /**
   * Description content. Takes precedence over the `description` string.
   */
  descriptionSlot?: SlotRenderer | undefined;
  /**
   * Footer content rendered below the body.
   */
  footerSlot?: SlotRenderer | undefined;
  /**
   * Called whenever the open state changes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
};

// BEGIN GENERATED from spec/components/Slideover.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Slideover`, generated from spec/components/Slideover.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SlideoverProps {
  /**
   * Edge the panel slides in from. Width or height comes from `class`.
   * @default "left"
   */
  side?: "top" | "right" | "bottom" | "left" | undefined;
  /**
   * Controlled open state. Bind with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Close control, Escape and scrim press close the panel.
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Accessible name when no ModalHeader title is used.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Renders into a portal.
   * Web only: DOM portal.
   * @default true
   */
  portal?: boolean | undefined;
  /**
   * Removes the panel from the DOM while closed.
   * Web only: DOM detail.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Element in the page that opens the panel. Typed read-only state (`focused`, `hovered`, `pressed`); the panel opens on the press edge.
   */
  triggerSlot?: (ctx: {
    focused: boolean;
    hovered: boolean;
    pressed: boolean;
    activated: () => void;
    restoreFocus: () => void;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Panel content: ModalHeader, ModalBody and ModalFooter placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * The slide-in ended.
   */
  onOpened?: (() => void) | undefined;
  /**
   * The slide-out ended.
   */
  onClosed?: (() => void) | undefined;
}
// END GENERATED from spec/components/Slideover.json
