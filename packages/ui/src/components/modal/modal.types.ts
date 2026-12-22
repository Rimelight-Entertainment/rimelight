import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLModalTheme } from "../../themes.generated";

export type ModalSize = "xs" | "sm" | "md" | "lg" | "xl";

export type RLModalProps = Omit<
  InferThemeProps<typeof RLModalTheme>,
  "size" | "backdrop" | "scrollable" | "transition" | "fullscreen" | "modal" | "role"
> & {
  /**
   * Accessible name of the close control. Falls back to the `modal.close` string.
   */
  ariaLabel?: string | undefined;
  /**
   * Heading rendered in the default header. Ignored when `titleSlot` or `headerSlot` is set.
   */
  title?: string | undefined;
  /**
   * Description rendered under the title. Ignored when `descriptionSlot` or `headerSlot` is set.
   */
  description?: string | undefined;
  /**
   * Controlled open state. Pair with `onUpdateOpen`.
   */
  open?: boolean | undefined;
  /**
   * Width of the dialog content.
   */
  size?: ModalSize | undefined;
  /**
   * Renders a scrim behind the dialog. Disable it for a fully transparent overlay.
   */
  backdrop?: boolean | undefined;
  /**
   * Lets the overlay scroll so tall dialogs stay reachable.
   */
  scrollable?: boolean | undefined;
  /**
   * Animates the overlay and content when opening and closing.
   */
  transition?: boolean | undefined;
  /**
   * Stretches the dialog to fill the viewport.
   */
  fullscreen?: boolean | undefined;
  /**
   * When true, the dialog blocks interaction with the page and is announced as modal.
   * When false, the overlay ignores pointer events so outside content stays interactive.
   */
  modal?: boolean | undefined;
  /**
   * Renders the dialog into a portal. Pass an element to choose the mount target.
   */
  portal?: boolean | HTMLElement | undefined;
  /**
   * Allows Escape, the close control, and outside clicks to close the dialog.
   */
  dismissible?: boolean | undefined;
  /**
   * Locks document scrolling while the modal is open.
   */
  lockScroll?: boolean | undefined;
  /**
   * Removes the dialog from the DOM while closed instead of hiding it.
   */
  unmountOnHide?: boolean | undefined;
  /**
   * A key that closes a dismissible dialog as well as Escape (for example "?" for a shortcuts list that the same key
   * opens). Keys typed into an editable field do not close it. Empty means none.
   * @default ""
   */
  toggleKey?: string | undefined;
  /**
   * Label for the default trigger button. Ignored when `triggerSlot` is set.
   */
  triggerLabel?: string | undefined;
  /**
   * ARIA role of the dialog element.
   */
  role?: "dialog" | "alertdialog" | undefined;
  "aria-label"?: string | undefined;
  "aria-labelledby"?: string | undefined;
  "aria-describedby"?: string | undefined;
  /**
   * Body content. Used when `bodySlot` is not set.
   */
  children?: JSX.Element | undefined;
  /**
   * Replaces the default trigger button.
   */
  triggerSlot?: SlotRenderer | undefined;
  /**
   * Replaces the whole header.
   */
  headerSlot?: SlotRenderer | undefined;
  /**
   * Replaces the title.
   */
  titleSlot?: SlotRenderer | undefined;
  /**
   * Replaces the description.
   */
  descriptionSlot?: SlotRenderer | undefined;
  /**
   * Content rendered on the trailing side of the header, before the close control.
   */
  actionsSlot?: SlotRenderer | undefined;
  /**
   * Replaces the default close control.
   */
  closeSlot?: SlotRenderer | undefined;
  /**
   * Replaces the body content. Takes precedence over `children`.
   */
  bodySlot?: SlotRenderer | undefined;
  /**
   * Footer content rendered below the body.
   */
  footerSlot?: SlotRenderer | undefined;
  /**
   * Called whenever the open state changes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
  /**
   * Called when the enter transition starts.
   */
  onEnter?: (() => void) | undefined;
  /**
   * Called when the enter transition ends.
   */
  onAfterEnter?: (() => void) | undefined;
  /**
   * Called when the leave transition starts.
   */
  onLeave?: (() => void) | undefined;
  /**
   * Called when the leave transition ends.
   */
  onAfterLeave?: (() => void) | undefined;
};

// BEGIN GENERATED from spec/components/Modal.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Modal`, generated from spec/components/Modal.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ModalProps {
  /**
   * Width preset of the dialog content.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Controlled open state. Bind with `onUpdateOpen`. Slint: set the `open` property, or call show() and close().
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Escape, the close control and a scrim press close the dialog. When false, the close control is hidden.
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Draws the scrim. Off gives a transparent overlay that still blocks input.
   * @default true
   */
  backdrop?: boolean | undefined;
  /**
   * Scrolls the overlay so tall dialogs stay reachable.
   * @default false
   */
  scrollable?: boolean | undefined;
  /**
   * Animates opening and closing.
   * @default true
   */
  transition?: boolean | undefined;
  /**
   * Fills the viewport.
   * @default false
   */
  fullscreen?: boolean | undefined;
  /**
   * ARIA role. Confirm uses alertdialog.
   * Web only: Slint 1.18 has no dialog or alertdialog role.
   * @default "dialog"
   */
  role?: "dialog" | "alertdialog" | undefined;
  /**
   * Accessible name of the close control. Falls back to the `modal.close` string.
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
   * Blocks interaction with the page. Non-modal dialogs are not a native popup.
   * Web only: Native popups are always modal; use Popover or Toast for non-modal content.
   * @default true
   */
  modal?: boolean | undefined;
  /**
   * Locks document scrolling while open.
   * Web only: DOM scroll lock; native windows have no document scroll.
   * @default true
   */
  lockScroll?: boolean | undefined;
  /**
   * Renders into a portal; pass an element to choose the mount target.
   * Web only: DOM portal; native popups are top-level.
   * @default true
   */
  portal?: boolean | undefined;
  /**
   * Removes the dialog from the DOM while closed.
   * Web only: DOM detail; native popups exist only while shown.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * A key text that closes a dismissible modal as well as Escape (for example "?" for a shortcuts list that the same key opens). Empty means none.
   * @default ""
   */
  toggleKey?: string | undefined;
  /**
   * Width of the window area the modal covers. 0 means the window size from TooltipBounds, which the window root sets.
   * @default 0
   */
  hostWidth?: number | undefined;
  /**
   * Height of the window area the modal covers. 0 means the window size from TooltipBounds, which the window root sets.
   * @default 0
   */
  hostHeight?: number | undefined;
  /**
   * Element in the page that opens the dialog. Optional: without it the dialog is opened from code and takes no space. Typed read-only state (`focused`, `hovered`, `pressed`) on the web. Slint: a plain slot; pressing it, or Enter or Space while it has focus, opens the dialog, and focus returns to it on close.
   */
  triggerSlot?: (ctx: {
    focused: boolean;
    hovered: boolean;
    pressed: boolean;
    activated: () => void;
    restoreFocus: () => void;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Dialog content: ModalHeader, ModalBody and ModalFooter placed by the caller. The close control is drawn by Modal when dismissible.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * The enter transition ended (Slint: shown).
   */
  onOpened?: (() => void) | undefined;
  /**
   * The leave transition ended (Slint: hidden).
   */
  onClosed?: (() => void) | undefined;
}
// END GENERATED from spec/components/Modal.json
