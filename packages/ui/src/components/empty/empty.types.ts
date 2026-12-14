import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLAvatarProps } from "../avatar/avatar.types";
import type { ButtonWebProps } from "../button/button.types";
import type { RLEmptyTheme } from "../../themes.generated";

/**
 * Action rendered as a button in the empty state. Extends the button props.
 */
export type EmptyAction = Omit<ButtonWebProps, "children" | "label" | "leadingIcon" | "size"> & {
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
   * Target URL. Renders the action as a link; `onClick` is not used when set.
   * @default undefined
   */
  href?: string;
};

/**
 * Empty state props. `@status stable`.
 */
export type RLEmptyProps = InferThemeProps<typeof RLEmptyTheme> & {
  /**
   * Icon displayed above the title.
   * @default undefined
   */
  icon?: string;

  /**
   * Avatar props rendered above the title when no icon is set.
   * @default undefined
   */
  avatar?: RLAvatarProps;

  /**
   * Icon shown while `loading` is true.
   * @default "loader-circle"
   */
  loadingIcon?: string;

  /**
   * Title text. Use `titleSlot` for JSX.
   * @default undefined
   */
  title?: string;

  /**
   * Description text. Use `descriptionSlot` for JSX.
   * @default undefined
   */
  description?: string;

  /**
   * Buttons rendered in the actions area.
   * @default undefined
   */
  actions?: EmptyAction[];

  /**
   * Replaces the header.
   * @default undefined
   */
  headerSlot?: JSX.Element;

  /**
   * Replaces the leading icon or avatar.
   * @default undefined
   */
  leadingSlot?: JSX.Element;

  /**
   * Replaces the title text.
   * @default undefined
   */
  titleSlot?: JSX.Element;

  /**
   * Replaces the description text.
   * @default undefined
   */
  descriptionSlot?: JSX.Element;

  /**
   * Replaces the body (children).
   * @default undefined
   */
  bodySlot?: JSX.Element;

  /**
   * Replaces the actions area.
   * @default undefined
   */
  actionsSlot?: JSX.Element;

  /**
   * Footer content.
   * @default undefined
   */
  footerSlot?: JSX.Element;
};

// BEGIN GENERATED from spec/components/Empty.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Empty`, generated from spec/components/Empty.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface EmptyProps {
  /**
   * Heading.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Text under the heading.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Icon above the title. Empty means none.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Image shown above the title when no icon is set. Platform note: a URL string on web, an `image` on Slint.
   * @default ""
   */
  avatar?: string | undefined;
  /**
   * Shows the loading icon instead of the icon.
   * @default false
   */
  loading?: boolean | undefined;
  /**
   * Icon shown while loading.
   * @default "loader-circle"
   */
  loadingIcon?: string | undefined;
  /**
   * Buttons under the text.
   * @default []
   */
  actions?: import("../banner/banner.types").ActionButton[] | undefined;
  /**
   * Visual style.
   * @default "outline"
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | undefined;
  /**
   * Size token. The actions take the xs size in xs and sm, and sm otherwise.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `EmptyUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Replaces the icon or avatar.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content at the bottom.
   */
  footerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Body content under the description.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * An action button was pressed.
   */
  onAction?: ((value: string) => void) | undefined;
}
// END GENERATED from spec/components/Empty.json
