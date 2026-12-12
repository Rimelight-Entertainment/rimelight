import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLButtonTheme } from "../../themes.generated";

export type ButtonClickHandler = (event: MouseEvent) => unknown;

/**
 * Slot accessors used to detect which icon positions have custom JSX.
 */
export type ButtonSlotPresence = {
  leadingSlot: () => unknown;
  trailingSlot: () => unknown;
};

/**
 * DOM attributes the web Button passes to its element (passthrough, not spec events). Native buttons have no DOM.
 * `onClick` takes the DOM event; the spec's `click` takes no argument, so `ButtonWebProps` omits the spec one.
 */
export type ButtonDomProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick" | "onKeyDown" | "ref" | "children"
> & {
  /**
   * Click listeners. Each receives the DOM event. Not while disabled or loading.
   */
  onClick?: ButtonClickHandler | ButtonClickHandler[] | undefined;
  /**
   * Keydown listener on the rendered element (DOM passthrough, not a spec event).
   */
  onKeyDown?: ((event: KeyboardEvent) => unknown) | undefined;
  /**
   * Ref callback for the rendered `button` or `a` element.
   */
  ref?: ((el: HTMLElement) => void) | undefined;
};

/**
 * The web Button's props: the generated `ButtonProps` (spec) plus the DOM passthrough.
 */
export type ButtonWebProps = Omit<ButtonProps, "onClick"> &
  ButtonDomProps &
  Pick<InferThemeProps<typeof RLButtonTheme>, "theme">;

// BEGIN GENERATED from spec/components/Button.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Button`, generated from spec/components/Button.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ButtonProps {
  /**
   * Visual style. The colour comes from `color`. The legacy `primary`/`secondary`/`danger` values are removed (D6).
   * @default "solid"
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | "link" | "unstyled" | undefined;
  /**
   * Palette for fill, ring and text.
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
   * Control height and text size.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * `square` is applied automatically to icon-only buttons.
   * @default "rounded"
   */
  shape?: "rounded" | "pill" | "square" | "bare" | undefined;
  /**
   * Content alignment inside the button.
   * @default "center"
   */
  justify?: "start" | "center" | "end" | "between" | "around" | "evenly" | undefined;
  /**
   * Full width of the parent.
   * @default false
   */
  block?: boolean | undefined;
  /**
   * Text. Empty for an icon-only button.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Icon-only button when `label` is empty. Requires `tooltip`. A labelled button uses `leadingIcon` or `trailingIcon`.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Icon before the label.
   * @default ""
   */
  leadingIcon?: string | undefined;
  /**
   * Icon after the label.
   * @default ""
   */
  trailingIcon?: string | undefined;
  /**
   * Image URL shown before the label, or an Avatar object on the web. Slint takes the image URL.
   * @default ""
   */
  avatar?: string | import("../avatar/avatar.types").AvatarProps | undefined;
  /**
   * Text shown on hover and focus. Required when the button is icon-only (`icon` with no `label`).
   * @default ""
   */
  tooltip?: string | undefined;
  /**
   * Toggled-on state (toggles and segmented controls, D9). Applies `activeColor` and `activeVariant`.
   * @default false
   */
  active?: boolean | undefined;
  /**
   * Colour used while `active`.
   * @default "primary"
   */
  activeColor?:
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
   * Variant used while `active`.
   * @default "solid"
   */
  activeVariant?:
    | "solid"
    | "outline"
    | "soft"
    | "subtle"
    | "ghost"
    | "link"
    | "unstyled"
    | undefined;
  /**
   * Shows the loading icon and disables the button.
   * @default false
   */
  loading?: boolean | undefined;
  /**
   * Icon shown while `loading`.
   * @default "loader-circle"
   */
  loadingIcon?: string | undefined;
  /**
   * Sets `loading` from the promise returned by the click handler.
   * Web only: Depends on a JavaScript promise returned by the click handler; native code sets `loading` itself.
   * @default false
   */
  loadingAuto?: boolean | undefined;
  /**
   * Blocks interaction and applies disabled styling.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Button type when not a link. `submit` and `reset` only act inside a Form.
   * @default "button"
   */
  type?: "button" | "submit" | "reset" | undefined;
  /**
   * URL to link to. Renders an `<a>`.
   * @default ""
   */
  href?: string | undefined;
  /**
   * Link target. External links default to `_blank`.
   * @default ""
   */
  target?: string | undefined;
  /**
   * Marks the link as external (adds the external indicator and `rel` defaults).
   * @default false
   */
  external?: boolean | undefined;
  /**
   * Indicator icon for external links. Set to an empty string to hide it.
   * @default "external-link"
   */
  externalIcon?: string | undefined;
  /**
   * Link `rel`. An empty value means no attribute.
   * @default ""
   */
  rel?: string | undefined;
  /**
   * Marks the link as the current item. Sets `aria-current` to `currentType`.
   * @default false
   */
  current?: boolean | undefined;
  /**
   * Value of `aria-current` when `current` is true.
   * Not on Slint yet (planned).
   * @default "page"
   */
  currentType?: "page" | "step" | "location" | "date" | "time" | undefined;
  /**
   * Prefixes internal hrefs with the current locale. Pass a locale code to link to that locale instead, or false to leave the href as-is.
   * Web only: Web routing only; the native app routes its own locale. A union maps to string on Slint.
   * @default true
   */
  localize?: boolean | string | undefined;
  /**
   * Accessible name. Web `ariaLabel`; Slint `accessible-name`.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Shows the leading icon (`icon` or `leadingIcon`) for a labelled button.
   * Web only: Web flag for icon position; Slint places the icon from `leadingIcon`.
   * @default false
   */
  leading?: boolean | undefined;
  /**
   * Shows the trailing icon (`icon` or `trailingIcon`) for a labelled button.
   * Web only: Web flag for icon position; Slint places the icon from `trailingIcon`.
   * @default false
   */
  trailing?: boolean | undefined;
  /**
   * Hides the external-link icon of an external `href`.
   * Web only: External link hint is a web convention; native buttons do not open links in a browser.
   * @default false
   */
  noExternalIcon?: boolean | undefined;
  /**
   * Omits the `rel` attribute on an `<a>`.
   * Web only: DOM attribute; native buttons have no rel.
   * @default false
   */
  noRel?: boolean | undefined;
  /**
   * Extra CSS classes applied while `active`.
   * Web only: CSS class; native styling comes from the theme.
   * @default ""
   */
  activeClass?: import("../../types").ClassValue | undefined;
  /**
   * Extra CSS classes applied while not `active`.
   * Web only: CSS class; native styling comes from the theme.
   * @default ""
   */
  inactiveClass?: import("../../types").ClassValue | undefined;
  /**
   * Position in a button group: `horizontal` or `vertical`. Empty for a standalone button.
   * Web only: Grouped corners are a CSS composition; native groups are laid out by the container.
   * @default ""
   */
  fieldGroup?: string | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `ButtonUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Element the root renders as.
   * Web only: DOM tag; no meaning outside the DOM.
   * @default "button"
   */
  as?: import("@solidjs/web").ValidComponent | undefined;
  /**
   * Content in place of `label`.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content before the label. Replaces `leadingIcon`.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content after the label. Replaces `trailingIcon`.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the button is activated (not while disabled or loading).
   */
  onClick?: (() => void) | undefined;
}
// END GENERATED from spec/components/Button.json
