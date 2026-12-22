import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer, ThemeColor } from "../../types";
import type { ModalSize } from "../modal/modal.types";
import type { RLConfirmTheme } from "../../themes.generated";

export type RLConfirmProps = Omit<InferThemeProps<typeof RLConfirmTheme>, "color"> & {
  /**
   * Accessible label for the dialog. Forwarded to the modal.
   */
  "aria-label"?: string | undefined;
  /**
   * Element id that labels the dialog. Forwarded to the modal.
   */
  "aria-labelledby"?: string | undefined;
  /**
   * Element id that describes the dialog. Forwarded to the modal.
   */
  "aria-describedby"?: string | undefined;
  /**
   * Intent color of the confirm action button. Use `"error"` for destructive actions.
   *
   * @default "primary"
   */
  color?: ThemeColor | undefined;
  /**
   * Title of the confirmation dialog. Use `titleSlot` for JSX.
   */
  title?: string | undefined;
  /**
   * Explanatory description. Use `descriptionSlot` for JSX.
   */
  description?: string | undefined;
  /**
   * Label for the confirmation action button.
   *
   * @default "Confirm"
   */
  actionLabel?: string | undefined;
  /**
   * Label for the cancel button.
   *
   * @default "Cancel"
   */
  cancelLabel?: string | undefined;
  /**
   * Label of a default trigger button. Rendered only when `triggerSlot` is not set.
   */
  triggerLabel?: string | undefined;
  /**
   * Controlled open state.
   */
  open?: boolean | undefined;
  /**
   * Dialog width preset. Forwarded to the modal, which defaults to `"md"`.
   */
  size?: ModalSize | undefined;
  /**
   * Whether the dialog can be dismissed by the close button, Escape, or clicking the backdrop.
   * Dismissal is reported as a cancel.
   *
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Render in a portal attached to `document.body` or the given element.
   *
   * @default true
   */
  portal?: boolean | HTMLElement | undefined;
  /**
   * Enable open/close transitions.
   *
   * @default true
   */
  transition?: boolean | undefined;
  /**
   * Prevents body scrolling while open.
   *
   * @default true
   */
  lockScroll?: boolean | undefined;
  /**
   * Keep content mounted in the DOM while hidden.
   *
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Body content.
   */
  children?: JSX.Element | undefined;
  /**
   * Trigger content. Replaces the default trigger button built from `triggerLabel`.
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
   * Footer content. Replaces the default Cancel/Confirm row.
   */
  footerSlot?: SlotRenderer | undefined;
  /**
   * Called whenever the open state changes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
  /**
   * Called when the confirm action button is clicked.
   */
  onConfirm?: (() => void) | undefined;
  /**
   * Called when the dialog is cancelled: by the cancel button, the close button, Escape, or the backdrop.
   */
  onCancel?: (() => void) | undefined;
};

// BEGIN GENERATED from spec/components/Confirm.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Confirm`, generated from spec/components/Confirm.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ConfirmProps {
  /**
   * Title of the dialog. Rendered in the ModalHeader.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Explanation under the title.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Label of the confirm button.
   * @default "Confirm"
   */
  actionLabel?: string | undefined;
  /**
   * Label of the cancel button.
   * @default "Cancel"
   */
  cancelLabel?: string | undefined;
  /**
   * Colour of the confirm button. Use error for destructive actions.
   * @default "primary"
   */
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "info"
    | "success"
    | "warning"
    | "error"
    | "commentary"
    | "ideation"
    | "source"
    | (string & {})
    | undefined;
  /**
   * Width preset, as Modal.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Controlled open state. Bind with `onUpdateOpen`. Slint: set the `open` property, or call show() and close().
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Close control, Escape and scrim press cancel the dialog. When false, the close control is hidden.
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Animates opening and closing.
   * Web only: A Slint popup is shown and hidden at once; a native window has no enter or leave transition.
   * @default true
   */
  transition?: boolean | undefined;
  /**
   * Accessible name, forwarded to the dialog.
   * Web only: Slint labels the close control and the ModalHeader title carries the name.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Element id that describes the dialog.
   * Web only: DOM id reference; Slint uses the ModalHeader description.
   * @default ""
   */
  "aria-describedby"?: string | undefined;
  /**
   * Renders into a portal.
   * Web only: DOM portal.
   * @default true
   */
  portal?: boolean | undefined;
  /**
   * Locks document scrolling.
   * Web only: DOM scroll lock.
   * @default true
   */
  lockScroll?: boolean | undefined;
  /**
   * Removes the dialog from the DOM while closed.
   * Web only: DOM detail.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Width of the window area the dialog covers. 0 means the window size from TooltipBounds, which the window root sets.
   * @default 0
   */
  hostWidth?: number | undefined;
  /**
   * Height of the window area the dialog covers. 0 means the window size from TooltipBounds, which the window root sets.
   * @default 0
   */
  hostHeight?: number | undefined;
  /**
   * Element in the page that opens the dialog. Typed read-only state (`focused`, `hovered`, `pressed`); the dialog opens on the press edge.
   */
  triggerSlot?: (ctx: {
    focused: boolean;
    hovered: boolean;
    pressed: boolean;
    activated: () => void;
    restoreFocus: () => void;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Extra body content between the description and the buttons.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * The confirm button was pressed.
   */
  onConfirm?: (() => void) | undefined;
  /**
   * Cancelled by the cancel button, close control, Escape or scrim press.
   */
  onCancel?: (() => void) | undefined;
}
// END GENERATED from spec/components/Confirm.json
