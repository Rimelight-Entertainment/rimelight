import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer, ThemeColor } from "../../types";
import type { RLToastTheme } from "../../themes.generated";

export type RLToastProps = Omit<InferThemeProps<typeof RLToastTheme>, "color"> &
  Pick<ToastProps, "icon" | "actionLabel" | "onAction"> & {
    /**
     * Intent color. Drives the icon and styling.
     *
     * @default "primary"
     */
    color?: ThemeColor | undefined;
    /**
     * Main toast title. Use `titleSlot` for JSX.
     */
    title?: string | undefined;
    /**
     * Description or message. Use `descriptionSlot` for JSX.
     */
    description?: string | undefined;
    /**
     * Duration in milliseconds. `0` keeps the toast open until dismissed.
     *
     * @default 6000
     */
    duration?: number | undefined;
    /**
     * Whether the toast can be dismissed by the close button or the timeout. Non-dismissible toasts never time out.
     *
     * @default true
     */
    dismissible?: boolean | undefined;
    /**
     * Accessible name of the close control. Empty uses the built-in `toast.close` string.
     *
     * @default ""
     */
    ariaLabel?: string | undefined;
    /**
     * Called after the toast is dismissed.
     */
    onDismiss?: (() => void) | undefined;
    /**
     * Toast body content, rendered below the title and description.
     */
    children?: JSX.Element | undefined;
    /**
     * Title content. Takes precedence over the `title` string.
     */
    titleSlot?: SlotRenderer | undefined;
    /**
     * Description content. Takes precedence over the `description` string.
     */
    descriptionSlot?: SlotRenderer | undefined;
    /**
     * Action content, rendered below the body.
     */
    actionsSlot?: SlotRenderer | undefined;
  };

// BEGIN GENERATED from spec/components/Toast.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Toast`, generated from spec/components/Toast.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ToastProps {
  /**
   * Main line of the toast.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Second line of the toast.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Intent colour. Drives the icon and border.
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
   * Time on screen in ms. 0 keeps it until dismissed. Non-dismissible toasts never time out.
   * @default 6000
   */
  duration?: number | undefined;
  /**
   * Shows the close control and allows the timeout to dismiss it.
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Accessible name of the close control. Empty uses the built-in `toast.close` string.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Icon drawn instead of the one for the intent colour. Empty keeps the colour's icon.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Label of an action button below the text. Empty shows no action. Clicking it fires `action`.
   * @default ""
   */
  actionLabel?: string | undefined;
  /**
   * Marks the newest toast: focus-newest moves focus to it.
   * @default false
   */
  newest?: boolean | undefined;
  /**
   * Counted up by the Toaster to move focus to this toast.
   * @default 0
   */
  focusTick?: number | undefined;
  /**
   * Extra content below the text, for example action buttons.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Dismissed by the close control or the timeout (web onDismiss).
   */
  onDismissed?: (() => void) | undefined;
  /**
   * The action button was clicked.
   */
  onAction?: (() => void) | undefined;
}

export interface ToastItem {
  /**
   * Unique id, used by Toaster dismiss.
   */
  id: string;
  /**
   * Main line.
   */
  title: string;
  /**
   * Second line.
   */
  description?: string | undefined;
  /**
   * Intent colour.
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
   * Time on screen in ms.
   */
  duration?: number | undefined;
  /**
   * Can be closed.
   */
  dismissible?: boolean | undefined;
  /**
   * Accessible name of the close control. Empty uses the built-in `toast.close` string.
   */
  ariaLabel?: string | undefined;
  /**
   * Icon drawn instead of the intent colour's icon. Empty keeps it.
   */
  icon?: string | undefined;
  /**
   * Action button label. Empty shows no action.
   */
  actionLabel?: string | undefined;
  /**
   * Called when the toast is dismissed.
   */
  onDismiss?: (() => void) | undefined;
}
// END GENERATED from spec/components/Toast.json
