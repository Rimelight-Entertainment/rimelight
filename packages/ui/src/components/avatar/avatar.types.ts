import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLAvatarTheme } from "../../themes.generated";

export type RLAvatarProps = InferThemeProps<typeof RLAvatarTheme> & {
  /**
   * Image URL. When omitted, the fallback content is rendered.
   * @default undefined
   */
  src?: string | undefined;
  /**
   * Alt text for the image. Also used to derive initials when no `text` is given.
   * @default undefined
   */
  alt?: string | undefined;
  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) rendered as the fallback content.
   * @default undefined
   */
  icon?: string | undefined;
  /**
   * Custom fallback content rendered in place of `icon`.
   * @default undefined
   */
  iconSlot?: SlotRenderer;
  /**
   * Fallback text (e.g. initials) rendered when no image is available.
   * When omitted, initials are derived from `alt`.
   * @default undefined
   */
  text?: string | undefined;
  /**
   * Short text bubble on a corner of the avatar, for example a count or a role. Empty shows none.
   * Badge takes the corner when `badge` is set.
   * @default undefined
   */
  indicator?: string | undefined;
  /**
   * Corner the indicator sits on.
   * @default "top-right"
   */
  indicatorPosition?: "top-right" | "bottom-right" | "top-left" | "bottom-left" | undefined;
  /**
   * Colour of the indicator.
   * @default "primary"
   */
  indicatorColor?: string | undefined;
  /**
   * Badge content. A string or number is rendered as text; `true` renders an empty badge.
   * @default false
   */
  badge?: boolean | string | number | undefined;
  /**
   * Badge color. Forwarded to the chip.
   * @default undefined
   */
  badgeColor?: string | undefined;
  /**
   * Corner of the avatar where the badge is placed.
   * @default "bottom-right"
   */
  position?: "top-right" | "bottom-right" | "top-left" | "bottom-left" | undefined;
  /**
   * Image loading strategy.
   * @default undefined
   */
  loading?: "lazy" | "eager" | undefined;
  /**
   * Referrer policy used when fetching the image.
   * @default undefined
   */
  referrerpolicy?:
    | ""
    | "no-referrer"
    | "no-referrer-when-downgrade"
    | "origin"
    | "origin-when-cross-origin"
    | "same-origin"
    | "strict-origin"
    | "strict-origin-when-cross-origin"
    | "unsafe-url"
    | undefined;
  /**
   * CORS setting used when fetching the image.
   * @default undefined
   */
  crossorigin?: "" | "anonymous" | "use-credentials" | undefined;
  /**
   * Decoding hint for the image.
   * @default undefined
   */
  decoding?: "async" | "auto" | "sync" | undefined;
  /**
   * Intrinsic height of the image.
   * @default undefined
   */
  height?: string | number | undefined;
  /**
   * Intrinsic width of the image.
   * @default undefined
   */
  width?: string | number | undefined;
  /**
   * Sizes attribute of the image.
   * @default undefined
   */
  sizes?: string | undefined;
  /**
   * Srcset attribute of the image.
   * @default undefined
   */
  srcset?: string | undefined;
  /**
   * Image map name the image uses.
   * @default undefined
   */
  usemap?: string | undefined;
  /**
   * Display name rendered adjacent to the avatar (e.g. "Daniel Marchi"). Also used as the
   * accessible name when the avatar has no image.
   * @default undefined
   */
  title?: string | undefined;
  /**
   * Secondary description rendered below the title (e.g. "Lead Developer").
   * @default undefined
   */
  subtitle?: string | undefined;
  /**
   * Custom fallback content rendered in place of the icon and text.
   * @default undefined
   */
  fallbackSlot?: SlotRenderer;
  /**
   * Custom badge content rendered inside the chip. Replaces `badge` text.
   * @default undefined
   */
  badgeSlot?: SlotRenderer;
  /**
   * Extra attributes forwarded to the `<img>` element.
   * @default undefined
   */
  imgProps?: JSX.ImgHTMLAttributes<HTMLImageElement> | undefined;
};

// BEGIN GENERATED from spec/components/Avatar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Avatar`, generated from spec/components/Avatar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface AvatarProps {
  /**
   * Image URL.
   * @default ""
   */
  src?: string | undefined;
  /**
   * Alternative text for the image. Web `alt`; Slint `accessible-name`.
   * @default ""
   */
  alt?: string | undefined;
  /**
   * Initials used when there is no image. Slint derives them from `name`.
   * @default ""
   */
  text?: string | undefined;
  /**
   * Icon used when there is no image and no text.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Avatar size.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Palette for the fallback background.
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
   * Primary text when the avatar is shown with its wrapper text.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Secondary text under `title`.
   * @default ""
   */
  subtitle?: string | undefined;
  /**
   * Badge text on the corner of the avatar. Empty hides it.
   * @default ""
   */
  badge?: string | undefined;
  /**
   * Palette for the badge.
   * @default "primary"
   */
  badgeColor?:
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
   * Short text bubble on a corner of the avatar, for example a count or a role. Empty shows none.
   * @default ""
   */
  indicator?: string | undefined;
  /**
   * Corner the indicator sits on.
   * @default "top-right"
   */
  indicatorPosition?: "top-right" | "bottom-right" | "top-left" | "bottom-left" | undefined;
  /**
   * Colour of the indicator.
   * @default "primary"
   */
  indicatorColor?:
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
}
// END GENERATED from spec/components/Avatar.json
