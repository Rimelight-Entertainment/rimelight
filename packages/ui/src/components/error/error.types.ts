import type { JSX } from "@solidjs/web";
import type { ThemeColor } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { ButtonWebProps } from "../button/button.types";
import type { RLErrorTheme } from "../../themes.generated";

/**
 * Button shown below the error text. Takes `href` or `onClick`.
 */
export type ErrorAction = {
  /**
   * Button text.
   */
  label: string;

  /**
   * Icon name rendered before the label.
   * @default undefined
   */
  icon?: string;

  /**
   * Button color.
   * @default undefined; the button default applies.
   */
  color?: ThemeColor;

  /**
   * Button variant.
   * @default undefined; the button default applies.
   */
  variant?: ButtonWebProps["variant"];

  /**
   * Target URL. Renders the action as a link; `onClick` is not used when set.
   * @default undefined
   */
  href?: string;

  /**
   * Click handler. Used only when `href` is not set.
   * @default undefined
   */
  onClick?: ButtonWebProps["onClick"];

  /**
   * Additional CSS classes for the button.
   * @default undefined
   */
  class?: string;
};

/**
 * Icon and color used for an HTTP status code.
 */
export interface ErrorStatusStyle {
  /**
   * Icon name.
   */
  icon: string;

  /**
   * Theme color.
   */
  color: ThemeColor;
}

/**
 * Options for `HttpError`.
 */
export interface HttpErrorOptions {
  /**
   * Whether `message` is safe to show to visitors in production.
   * Defaults to `true` for 4xx (errors you expected and wrote) and `false` for 5xx.
   */
  expose?: boolean;

  /**
   * Optional title override shown by `RLError`.
   */
  title?: string;

  /**
   * The underlying error, kept for logging.
   */
  cause?: unknown;
}

/**
 * Error props. `@status stable`.
 */
export type RLErrorProps = InferThemeProps<typeof RLErrorTheme> & {
  /**
   * HTTP status code. Picks the default icon, color and title.
   * @default read from `error` (an `HttpError`), otherwise 500.
   */
  status?: number;

  /**
   * The thrown value. Used for the status, for an exposed `HttpError` message,
   * and for the details panel in development.
   * @default undefined
   */
  error?: unknown;

  /**
   * Title text.
   * @default a generic title for the status.
   */
  title?: string;

  /**
   * Description text.
   * @default an exposed `HttpError` message, otherwise a generic one for the status.
   */
  description?: string;

  /**
   * Icon name.
   * @default an icon for the status.
   */
  icon?: string;

  /**
   * Hide the status pill.
   * @default false
   */
  hideStatus?: boolean;

  /**
   * Buttons below the text.
   * @default a single "Go home" link to `/` (localized automatically); pass `[]` for none.
   */
  actions?: ErrorAction[];

  /**
   * Show the error message and stack.
   * @default true only in development.
   */
  hasDetails?: boolean;

  /**
   * Replaces the icon box.
   * @default undefined
   */
  iconSlot?: JSX.Element;

  /**
   * Replaces the action buttons.
   * @default undefined
   */
  actionsSlot?: JSX.Element;

  /**
   * Content at the bottom of the card.
   * @default undefined
   */
  footerSlot?: JSX.Element;
};

// BEGIN GENERATED from spec/components/Error.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Error`, generated from spec/components/Error.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ErrorProps {
  /**
   * HTTP-style status. Picks the default icon, colour and title. The web reads it from the error when unset.
   * @default 500
   */
  status?: number | undefined;
  /**
   * Heading. Empty uses a generic title for the status.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Text under the heading. Empty uses a generic message.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Icon. Empty uses an icon for the status.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Technical detail shown in a collapsible panel. Web: from the error in development.
   * @default ""
   */
  details?: string | undefined;
  /**
   * Hides the status pill.
   * @default false
   */
  hideStatus?: boolean | undefined;
  /**
   * Buttons under the text. Empty means none; the web default is one Go home link.
   * @default []
   */
  actions?: import("../banner/banner.types").ActionButton[] | undefined;
  /**
   * The thrown value.
   * Web only: Not serialisable; the web reads status and details from it. Slint takes `details`.
   * @default {}
   */
  error?: object | undefined;
  /**
   * Replaces the icon box.
   */
  iconSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content at the bottom of the card.
   */
  footerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * An action button was pressed.
   */
  onAction?: ((value: string) => void) | undefined;
}
// END GENERATED from spec/components/Error.json
