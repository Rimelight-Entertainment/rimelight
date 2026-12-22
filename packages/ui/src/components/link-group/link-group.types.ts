import type { InferThemeProps } from "../../resolver";
import type { RLLinkGroupTheme } from "../../themes.generated";
import type { RLLinkProps } from "../link/link.types";

/**
 * Titled group of navigation links. Renders a `<div>` with a heading and a list.
 */
export type RLLinkGroupProps = InferThemeProps<typeof RLLinkGroupTheme> & {
  /**
   * The direct text label of the group heading.
   * @default undefined
   */
  label?: string | undefined;

  /**
   * Leading icon name of the group heading.
   * @default undefined
   */
  leadingIcon?: string | undefined;

  /**
   * Trailing icon name of the group heading.
   * @default undefined
   */
  trailingIcon?: string | undefined;

  /**
   * Hyperlink target URL for the group heading.
   * @default undefined
   */
  href?: string | undefined;

  /**
   * The links in the group. Each entry takes the full `RLLink` props.
   * @default undefined
   */
  links?: RLLinkProps | RLLinkProps[] | undefined;
};

// BEGIN GENERATED from spec/components/LinkGroup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `LinkGroup`, generated from spec/components/LinkGroup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface LinkGroupProps {
  /**
   * The direct text label of the group heading.
   * @default null
   */
  label?: string | undefined;
  /**
   * Leading icon name of the group heading.
   * @default null
   */
  leadingIcon?: string | undefined;
  /**
   * Trailing icon name of the group heading.
   * @default null
   */
  trailingIcon?: string | undefined;
  /**
   * Hyperlink target URL for the group heading.
   * @default null
   */
  href?: string | undefined;
  /**
   * The links in the group. Each entry takes the full `RLLink` props.
   * @default null
   */
  links?: LinkGroupLink[] | undefined;
  /**
   * Replaces the link list when set.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}

export interface LinkGroupLink {
  /**
   * Visible text of the link.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Target URL.
   * @default ""
   */
  href?: string | undefined;
  /**
   * Link target window.
   * @default ""
   */
  target?: string | undefined;
  /**
   * Opens outside the app.
   * @default false
   */
  external?: boolean | undefined;
  /**
   * Link relation.
   * @default ""
   */
  rel?: string | undefined;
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
   * Marks the current page.
   * @default false
   */
  current?: boolean | undefined;
  /**
   * Marks the active link.
   * @default false
   */
  active?: boolean | undefined;
  /**
   * Not clickable.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name of the link.
   * @default ""
   */
  "aria-label"?: string | undefined;
}
// END GENERATED from spec/components/LinkGroup.json
