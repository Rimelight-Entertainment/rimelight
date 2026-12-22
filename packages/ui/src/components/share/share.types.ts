import type { InferThemeProps } from "../../resolver";
import type { ButtonWebProps } from "../button/button.types";
import type { RLShareTheme } from "../../themes.generated";

/**
 * Share button props. Wraps `RLButton`; `label`, `leadingIcon`, `onClick` and
 * the active/loading/square props are owned by the component. `@status stable`.
 */
export type RLShareProps = Omit<
  InferThemeProps<typeof RLShareTheme> & ButtonWebProps,
  | "href"
  | "label"
  | "leadingIcon"
  | "trailingIcon"
  | "loading"
  | "loadingAuto"
  | "square"
  | "active"
  | "activeColor"
  | "activeVariant"
  | "onClick"
> & {
  /**
   * The link to copy. Empty means the current page address.
   * @default ""
   */
  url?: string | undefined;
};

// BEGIN GENERATED from spec/components/Share.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Share`, generated from spec/components/Share.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ShareProps {
  /**
   * Element the root renders as.
   * Web only: DOM tag; no meaning outside the DOM.
   * @default "div"
   */
  as?: import("@solidjs/web").ValidComponent | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * The link to copy. Empty on the web means the current page address; Slint is given the link by the app.
   * @default ""
   */
  url?: string | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `ShareUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Share.json
