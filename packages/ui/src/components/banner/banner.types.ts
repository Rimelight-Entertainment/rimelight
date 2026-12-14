import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { ButtonWebProps } from "../button/button.types";
import type { RLBannerTheme } from "../../themes.generated";

export type RLBannerProps = Omit<
  InferThemeProps<typeof RLBannerTheme>,
  "contain" | "sticky" | "fixed"
> & {
  /**
   * Title text of the banner. Use `titleSlot` for custom content.
   * @default undefined; the children are used as title when unset.
   */
  title?: string | undefined;
  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) displayed next to the title. Use `iconSlot` for custom content.
   * @default undefined; no icon is rendered when unset.
   */
  icon?: string | undefined;
  /**
   * Action buttons displayed before the close button.
   * @default undefined; no actions are rendered when unset.
   */
  actions?: ButtonWebProps[] | undefined;
  /**
   * Whether the banner shows a close button and can be dismissed.
   * Dismissal hides the banner and persists it when `id` is set.
   * @default false
   */
  dismissible?: boolean | undefined;
  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) displayed in the close button.
   * @default "x"
   */
  closeIcon?: string | undefined;
  /**
   * Called after the banner is dismissed.
   * @default undefined
   */
  onDismiss?: (() => void) | undefined;
  /**
   * Whether to contain the banner content within a max-width container.
   * @default true
   */
  contain?: boolean | undefined;
  /**
   * Whether the banner is sticky at the top of the viewport.
   * @default false
   */
  sticky?: boolean | undefined;
  /**
   * Whether the banner is fixed at the top of the viewport.
   * @default false
   */
  fixed?: boolean | undefined;
  /**
   * Position in the header stack.
   * @default 0
   */
  stackIndex?: number | undefined;
  /**
   * Whether to hide the banner when scrolling down and show it when scrolling up.
   * @default false
   */
  hideOnScroll?: boolean | undefined;
  /**
   * Link text. When `href` is set the whole banner becomes a link.
   * @default undefined
   */
  label?: string | undefined;
  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) displayed before the link label.
   * @default undefined
   */
  leadingIcon?: string | undefined;
  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) displayed after the link label. Replaces the external icon when set.
   * @default undefined
   */
  trailingIcon?: string | undefined;
  /**
   * URL the banner links to. Setting it makes the banner a link.
   * @default undefined
   */
  href?: string | undefined;
  /**
   * Forces the link to be treated as an external link.
   * @default false
   */
  external?: boolean | undefined;
  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) for the external link indicator.
   * @default "external-link"
   */
  externalIcon?: string | undefined;
  /**
   * Suppresses the automatic external link icon.
   * @default false
   */
  noExternalIcon?: boolean | undefined;
  /**
   * Where to open the linked URL. External links default to `"_blank"`.
   * @default undefined
   */
  target?: string | undefined;
  /**
   * Relationship of the linked URL. External links default to `"noopener noreferrer"`. Set to an
   * empty string to suppress the attribute.
   * @default undefined
   */
  rel?: string | null | undefined;
  /**
   * Applies active styling to the link.
   * @default undefined
   */
  active?: boolean | undefined;
  /**
   * Disables the link, preventing navigation and applying disabled styling.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible label. For external links "(opens in a new tab)" is appended when omitted.
   * @default undefined
   */
  "aria-label"?: string | undefined;
  /**
   * Value of `aria-current` when the link is the current page.
   * @default "page"
   */
  "aria-current"?:
    | "page"
    | "step"
    | "location"
    | "date"
    | "time"
    | "true"
    | "false"
    | boolean
    | undefined;
  /**
   * Replaces the icon.
   * @default undefined
   */
  iconSlot?: SlotRenderer;
  /**
   * Content rendered in the left area.
   * @default undefined
   */
  leadingSlot?: SlotRenderer;
  /**
   * Replaces the title text.
   * @default undefined
   */
  titleSlot?: SlotRenderer;
  /**
   * Replaces the center area (icon and title).
   * @default undefined
   */
  centerSlot?: SlotRenderer;
  /**
   * Content rendered in the right area, before actions and the close button.
   * @default undefined
   */
  trailingSlot?: SlotRenderer;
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
};

// BEGIN GENERATED from spec/components/Banner.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Banner`, generated from spec/components/Banner.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface BannerProps {
  /**
   * Title of the banner. When empty, children are the title.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Icon before the title. Empty means none.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Intent colour. The palette picks the surface, border and text from the theme.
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
   * Shows the close control and allows dismissal.
   * @default false
   */
  dismissible?: boolean | undefined;
  /**
   * Icon of the close control.
   * @default "x"
   */
  closeIcon?: string | undefined;
  /**
   * When set, the banner is a link.
   * Web only: Slint has no link role, so the Slint banner is never a link.
   * @default ""
   */
  href?: string | undefined;
  /**
   * Link target when href is set.
   * Web only: Slint has no link role, so the Slint banner is never a link.
   * @default ""
   */
  target?: string | undefined;
  /**
   * Accessible name, required when the banner has no title.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Limits the content to a max-width container.
   * Web only: Layout of the web page; Slint fills the strip.
   * @default true
   */
  contain?: boolean | undefined;
  /**
   * Sticks to the top of the viewport.
   * Web only: Page placement belongs to the app shell.
   * @default false
   */
  sticky?: boolean | undefined;
  /**
   * Fixed to the top of the viewport.
   * Web only: Page placement belongs to the app shell.
   * @default false
   */
  fixed?: boolean | undefined;
  /**
   * Hides on scroll down.
   * Web only: Page placement belongs to the app shell.
   * @default false
   */
  hideOnScroll?: boolean | undefined;
  /**
   * Position in the header stack.
   * Web only: Page placement belongs to the app shell.
   * @default 0
   */
  stackIndex?: number | undefined;
  /**
   * Marks the link as external.
   * Web only: Link attributes; Slint has no link role.
   * @default false
   */
  external?: boolean | undefined;
  /**
   * Relationship of the link.
   * Web only: Link attributes; Slint has no link role.
   * @default ""
   */
  rel?: string | undefined;
  /**
   * Applies active styling to the link.
   * Web only: Link state; Slint has no link role.
   * @default false
   */
  active?: boolean | undefined;
  /**
   * Disables the link and dismiss.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Action buttons before the close control. Each is a button; pressing one fires `action` with its `value`. The `actions` slot replaces them.
   * @default []
   */
  actions?: ActionButton[] | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `BannerUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content in the left area, before the icon and title.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content in the right area, before the actions.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the action buttons (the actions model is the default).
   */
  actionsSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the close control.
   */
  closeSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Body text under the title (or the title when `title` is empty).
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Dismissed by the close control.
   */
  onDismiss?: (() => void) | undefined;
  /**
   * An action button was pressed.
   */
  onAction?: ((value: string) => void) | undefined;
}

export interface ActionButton {
  /**
   * Button text.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Icon before the label.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Button colour.
   * @default "neutral"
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
   * Button variant.
   * @default "outline"
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | "link" | undefined;
  /**
   * Renders as a link instead of firing `action`.
   * @default ""
   */
  href?: string | undefined;
  /**
   * Passed to the `action` event.
   * @default ""
   */
  value?: string | undefined;
}
// END GENERATED from spec/components/Banner.json
