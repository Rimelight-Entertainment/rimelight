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
   * Colour that overrides the palette background of the avatar circle. Empty uses the palette.
   * @default ""
   */
  tint?: string | undefined;
  /**
   * Badge content. A string or number is rendered as text; `true` renders an empty badge.
   * @default false
   */
  badge?: boolean | string | number | undefined;
  /**
   * Badge color.
   * @default undefined
   */
  badgeColor?: string | undefined;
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
  decoding?: "" | "async" | "auto" | "sync" | undefined;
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
   * Custom fallback content rendered in place of the fallback text (initials).
   * @default undefined
   */
  fallbackSlot?: SlotRenderer;
  /**
   * Custom badge content rendered in the badge corner. Replaces `badge` text; the badge shows with `badge` set.
   * @default undefined
   */
  badgeSlot?: SlotRenderer;
  /**
   * Custom indicator content. Replaces `indicator` text.
   * @default undefined
   */
  indicatorSlot?: SlotRenderer;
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
   * Image URL. Platform note: a string on web; an `image` on Slint, loaded from the URL by the app.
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
   * Colour that overrides the palette background of the avatar circle. Empty uses the palette. Web: a CSS colour string. Slint: a `color`; transparent uses the palette.
   * @default ""
   */
  tint?: string | undefined;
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
  /**
   * Image loading strategy: `lazy` or `eager`. Empty uses the browser default.
   * Web only: Image element attribute; the Slint image has no loading strategy.
   * @default "eager"
   */
  loading?: "lazy" | "eager" | undefined;
  /**
   * Referrer policy used when fetching the image. Empty uses the browser default.
   * Web only: Image element attribute; no Slint equivalent.
   * @default ""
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
   * CORS setting used when fetching the image. Empty uses the browser default.
   * Web only: Image element attribute; no Slint equivalent.
   * @default ""
   */
  crossorigin?: "" | "anonymous" | "use-credentials" | undefined;
  /**
   * Image decoding hint (`sync`, `async`, `auto`). Empty uses the browser default.
   * Web only: Image element attribute; no Slint equivalent.
   * @default ""
   */
  decoding?: "" | "async" | "auto" | "sync" | undefined;
  /**
   * Image height attribute. Empty uses the size token.
   * Web only: Image element attribute; the size token sets the Slint size.
   * @default ""
   */
  height?: string | undefined;
  /**
   * Image width attribute. Empty uses the size token.
   * Web only: Image element attribute; the size token sets the Slint size.
   * @default ""
   */
  width?: string | undefined;
  /**
   * Image sizes attribute for responsive sources.
   * Web only: Image element attribute; no Slint equivalent.
   * @default ""
   */
  sizes?: string | undefined;
  /**
   * Image srcset attribute for responsive sources.
   * Web only: Image element attribute; no Slint equivalent.
   * @default ""
   */
  srcset?: string | undefined;
  /**
   * Image usemap attribute.
   * Web only: Image element attribute; no Slint equivalent.
   * @default ""
   */
  usemap?: string | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `AvatarUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Web only. Custom fallback content in place of `icon`.
   */
  iconSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Web only. Custom fallback content (for example initials) in place of the text.
   */
  fallbackSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Web only. Custom content in place of the `badge` text.
   */
  badgeSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Web only. Custom content in place of the `indicator` text.
   */
  indicatorSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Avatar.json
