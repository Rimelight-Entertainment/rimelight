import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { ButtonWebProps } from "../button/button.types";
import type { RLCalloutTheme } from "../../themes.generated";

export type RLCalloutProps = Omit<InferThemeProps<typeof RLCalloutTheme>, "title" | "hasTitle"> & {
  /**
   * Main title text of the callout. Use `titleSlot` for custom content.
   * @default undefined; the title is omitted when unset.
   */
  title?: string | undefined;
  /**
   * Description text of the callout. Use `descriptionSlot` for custom content.
   * @default undefined; the children are used as description when unset.
   */
  description?: string | undefined;
  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) displayed at the start of the callout.
   * @default undefined; no icon is rendered when unset.
   */
  icon?: string | undefined;
  /**
   * Avatar configuration, or an image source URL.
   * @default undefined; no avatar is rendered when unset.
   */
  avatar?: { src: string; alt: string } | string | undefined;
  /**
   * Action buttons. Rendered under the content when `orientation` is `vertical`, and next to the
   * close button when `orientation` is `horizontal`.
   * @default undefined; no actions are rendered when unset.
   */
  actions?: ButtonWebProps[] | undefined;
  /**
   * Whether the callout shows a close button and can be dismissed.
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) displayed in the close button.
   * @default "x"
   */
  closeIcon?: string | undefined;
  /**
   * Controlled open state. Dismissal sets it to `false` through `onUpdateOpen`.
   * @default undefined; the callout is uncontrolled.
   */
  open?: boolean | undefined;
  /**
   * Called whenever the open state changes.
   * @default undefined
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
  /**
   * Called after the callout is dismissed by the user.
   * @default undefined
   */
  onDismiss?: (() => void) | undefined;
  /**
   * Layout of the actions relative to the content.
   * @default "vertical"
   */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * Replaces the leading icon.
   * @default undefined
   */
  iconSlot?: SlotRenderer;
  /**
   * Replaces the title text.
   * @default undefined
   */
  titleSlot?: SlotRenderer;
  /**
   * Replaces the header, rendered between the title and the description.
   * @default undefined
   */
  headerSlot?: SlotRenderer;
  /**
   * Replaces the description text.
   * @default undefined
   */
  descriptionSlot?: SlotRenderer;
  /**
   * Replaces the action buttons.
   * @default undefined
   */
  actionsSlot?: SlotRenderer;
  /**
   * Replaces the close button.
   * @default undefined
   */
  closeSlot?: SlotRenderer;
  /**
   * Replaces the avatar.
   * @default undefined
   */
  avatarSlot?: SlotRenderer;
  /**
   * Accessible label of the callout, used when no title is rendered.
   * @default undefined
   */
  "aria-label"?: string | undefined;
  /**
   * Id of the element that labels the callout. Overrides the title id.
   * @default undefined
   */
  "aria-labelledby"?: string | undefined;
  /**
   * Id of the element that describes the callout. Overrides the description id.
   * @default undefined
   */
  "aria-describedby"?: string | undefined;
};

// BEGIN GENERATED from spec/components/Callout.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Callout`, generated from spec/components/Callout.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CalloutProps {
  /**
   * Title. Omitted when empty.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Icon at the start. Empty means none.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Image URL shown at the start instead of the icon.
   * @default ""
   */
  avatar?: string | undefined;
  /**
   * Action buttons under the content (vertical) or beside the close control (horizontal). Each is a button; pressing one fires `action` with its `value`. The `actions` slot replaces them.
   * @default []
   */
  actions?: import("../banner/banner.types").ActionButton[] | undefined;
  /**
   * Intent colour.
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
   * Surface style.
   * @default "soft"
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | undefined;
  /**
   * Vertical puts actions under the content; horizontal puts them next to the close control.
   * @default "vertical"
   */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * Shows the close control.
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Icon of the close control.
   * @default "x"
   */
  closeIcon?: string | undefined;
  /**
   * Controlled open state. Dismissal sets it to false through `onUpdateOpen`.
   * @default true
   */
  open?: boolean | undefined;
  /**
   * Accessible name when no title is rendered.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Element id that describes the callout.
   * Web only: DOM id reference; Slint uses the description.
   * @default ""
   */
  "aria-describedby"?: string | undefined;
  /**
   * Replaces the leading icon.
   */
  iconSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the title, between title and description.
   */
  headerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the action buttons.
   */
  actionsSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the close control.
   */
  closeSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Description content.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Dismissed by the user.
   */
  onDismiss?: (() => void) | undefined;
  /**
   * An action button was pressed.
   */
  onAction?: ((value: string) => void) | undefined;
}
// END GENERATED from spec/components/Callout.json
