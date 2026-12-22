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
  /**
   * Accessible name of the close control. Empty uses the shared `slideover.close` string.
   *
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Footer buttons, right-aligned after the children. Each click reports its index through `onActionClicked`.
   *
   * @default []
   */
  actions?: SlideoverAction[] | undefined;
  /**
   * Fires when a footer action is pressed. `index` is its position in `actions`.
   */
  onActionClicked?: ((index: number) => void) | undefined;
  /**
   * Slint only: height of the window the panel covers. Accepted on the web for parity and unused.
   *
   * @default 0
   */
  hostHeight?: number | undefined;
  /**
   * Slint only: width of the window the panel covers. Accepted on the web for parity and unused.
   *
   * @default 0
   */
  hostWidth?: number | undefined;
  /**
   * Slint only: true while an overlay opened over this panel is open. Accepted on the web for parity and unused.
   *
   * @default false
   */
  childOpen?: boolean | undefined;
  /**
   * Slint only: Android Back was pressed while `childOpen` is true. Accepted on the web for parity and unused.
   */
  onBackToChild?: (() => void) | undefined;
};

export interface SlideoverAction {
  /**
   * Button label.
   */
  text?: string | undefined;
  /**
   * Button variant.
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | "link" | undefined;
}

// BEGIN GENERATED from spec/components/Slideover.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Slideover`, generated from spec/components/Slideover.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SlideoverProps {
  /**
   * Edge the panel slides in from.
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
   * Accessible name of the close control. Empty uses the shared `slideover.close` string.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Heading of the panel, shown in a ModalHeader above the children. Empty and no description draws no header.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Text under the title, in the same ModalHeader.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Width of a left or right panel, or height of a top or bottom panel. Each is capped to the window.
   * @default "md"
   */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * Footer buttons, right-aligned after the children. Each click reports its index through `actionClicked`.
   * @default []
   */
  actions?: SlideoverAction[] | undefined;
  /**
   * Width of the window the panel covers. 0 uses the window size.
   * @default 0
   */
  hostWidth?: number | undefined;
  /**
   * Height of the window the panel covers. 0 uses the window size.
   * @default 0
   */
  hostHeight?: number | undefined;
  /**
   * True while an overlay opened over this panel (a row menu) is open. Android Back then goes to that overlay (`backToChild`), not to the panel.
   * @default false
   */
  childOpen?: boolean | undefined;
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
  /**
   * A footer action was pressed. `index` is its position in `actions`.
   */
  onActionClicked?: ((index: number) => void) | undefined;
  /**
   * Android Back was pressed while `childOpen` is true. The caller closes the overlay over the panel.
   */
  onBackToChild?: (() => void) | undefined;
}

export interface SlideoverAction {
  /**
   * Button label.
   */
  text?: string | undefined;
  /**
   * Button variant.
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | "link" | undefined;
}
// END GENERATED from spec/components/Slideover.json
