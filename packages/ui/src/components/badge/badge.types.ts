import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLBadgeTheme } from "../../themes.generated";
import type { RLAvatarProps } from "../avatar/avatar.types";

/**
 * Small status or label chip. Renders a `<span>` with optional icon, avatar and slots.
 */
export type RLBadgeProps = InferThemeProps<typeof RLBadgeTheme> & {
  /**
   * Text label to display. Alternative to passing children.
   * @default undefined
   */
  label?: string | number | undefined;

  /**
   * Icon name shown on the side selected by `trailing`. Without `trailing` it is shown on the left.
   * @default undefined
   */
  icon?: string | undefined;

  /**
   * When `true`, `icon` is displayed on the right side.
   * @default false
   */
  trailing?: boolean | undefined;

  /**
   * Icon name displayed on the left side. Takes precedence over `icon`.
   * @default undefined
   */
  leadingIcon?: string | undefined;

  /**
   * Icon name displayed on the right side. Takes precedence over `icon`.
   * @default undefined
   */
  trailingIcon?: string | undefined;

  /**
   * Avatar displayed on the left side. A string is used as the image source.
   * @default undefined
   */
  avatar?: RLAvatarProps | string | undefined;

  /**
   * Custom content rendered on the left side. Replaces the leading icon and avatar.
   * @default undefined
   */
  leadingSlot?: SlotRenderer;

  /**
   * Custom content rendered on the right side. Replaces the trailing icon.
   * @default undefined
   */
  trailingSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/Badge.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Badge`, generated from spec/components/Badge.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface BadgeProps {
  /**
   * Badge text. Numbers are passed as text; overflow formatting (for example "99+") is the caller's job.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Palette.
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
   * Visual style.
   * @default "solid"
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | undefined;
  /**
   * Size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Corner shape.
   * @default "rounded"
   */
  shape?: "rounded" | "pill" | "square" | undefined;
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
   * Image shown before the label. Platform note: a URL string on web, an `image` on Slint.
   * @default ""
   */
  avatar?: string | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `BadgeUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Custom content before the label.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content after the label.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Badge.json
