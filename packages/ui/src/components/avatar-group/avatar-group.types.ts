import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLAvatarProps } from "../avatar/avatar.types";
import type { RLAvatarGroupTheme } from "../../themes.generated";

/**
 * Data for one avatar rendered by `items`. Forwarded to `RLAvatar`.
 */
export type AvatarItemData = Pick<
  RLAvatarProps,
  | "src"
  | "alt"
  | "icon"
  | "text"
  | "color"
  | "tint"
  | "indicator"
  | "indicatorPosition"
  | "indicatorColor"
  | "loading"
> & {
  /**
   * Draws an accent ring on this avatar, for example the person being followed.
   * @default false
   */
  active?: boolean | undefined;
};

export type RLAvatarGroupProps = InferThemeProps<typeof RLAvatarGroupTheme> & {
  /**
   * Avatars to render from data. When omitted, the `children` are rendered instead.
   */
  items?: AvatarItemData[];
  /**
   * Called with the index in `items` of the avatar that was activated (click, Enter or Space).
   * Setting it makes each avatar a focusable button named by its `alt`.
   */
  onSelect?: ((index: number) => void) | undefined;
  /**
   * Maximum number of avatars to display. The remainder is shown as a `+X` counter.
   * When omitted, every avatar is displayed.
   */
  max?: number | undefined;
  /**
   * Custom overflow element in place of the `+X` count.
   * @default undefined
   */
  moreSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/AvatarGroup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `AvatarGroup`, generated from spec/components/AvatarGroup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface AvatarGroupProps {
  /**
   * Avatars to show, in order.
   * @default []
   */
  items?: AvatarItem[] | undefined;
  /**
   * Number of avatars shown. 0 shows all. The rest are an overflow count (+N), or the `more` slot.
   * @default 0
   */
  max?: number | undefined;
  /**
   * Size of every avatar.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Default palette for avatars without their own color.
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
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `AvatarGroupUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Custom overflow element in place of the count.
   */
  moreSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called with the index in `items` of the avatar that was activated (click, Enter or Space). Setting it makes each avatar a focusable button.
   */
  onSelect?: ((index: number) => void) | undefined;
}

export interface AvatarItem {
  /**
   * @default ""
   */
  src?: string | undefined;
  /**
   * @default ""
   */
  alt?: string | undefined;
  /**
   * @default ""
   */
  text?: string | undefined;
  /**
   * Palette of this avatar's fallback background, when it has no `tint`.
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
   * Colour that overrides the palette background of this avatar. Empty uses the palette. Web: a CSS colour string. Slint: a `color`; transparent uses the palette.
   * @default ""
   */
  tint?: string | undefined;
  /**
   * Draws an accent ring on this avatar, for example the person being followed.
   * @default false
   */
  active?: boolean | undefined;
}
// END GENERATED from spec/components/AvatarGroup.json
