import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLCardTheme } from "../../themes.generated";

/**
 * Card props. `@status stable`.
 */
export type RLCardProps = InferThemeProps<typeof RLCardTheme> & {
  /**
   * Title text of the card header. Use `titleSlot` for custom content.
   * @default undefined; the title is omitted when unset.
   */
  title?: string | undefined;

  /**
   * Description text of the card header. Use `descriptionSlot` for custom content.
   * @default undefined; the description is omitted when unset.
   */
  description?: string | undefined;

  /**
   * Image URL for the media area. Use `mediaSlot` for custom media.
   * @default undefined; no media is rendered when unset.
   */
  mediaSrc?: string | undefined;

  /**
   * Target URL. When set, the card renders as an `a` element.
   * @default undefined; the card renders as a `div`.
   */
  href?: string | undefined;

  /**
   * Where to open the linked URL. Only applies when `href` is set.
   * @default undefined; the browser default applies.
   */
  target?: string | undefined;

  /**
   * Relationship of the linked URL. Only applies when `href` is set.
   * @default "noopener noreferrer" when `target` is `"_blank"`, otherwise undefined.
   */
  rel?: string | undefined;

  /**
   * ARIA role of the root element.
   * @default undefined
   */
  role?: JSX.HTMLAttributes<HTMLElement>["role"];

  /**
   * Accessible name of the root element.
   * @default undefined
   */
  "aria-label"?: string | undefined;

  /**
   * Id of the element that labels the root element.
   * @default the title id when a title is rendered, otherwise undefined.
   */
  "aria-labelledby"?: string | undefined;

  /**
   * Id of the element that describes the root element.
   * @default the description id when a description is rendered, otherwise undefined.
   */
  "aria-describedby"?: string | undefined;

  /**
   * Header content. Replaces `title`, `titleSlot`, `description` and `descriptionSlot`.
   * @default undefined
   */
  headerSlot?: SlotRenderer;

  /**
   * Custom title content. Takes precedence over `title`.
   * @default undefined
   */
  titleSlot?: SlotRenderer;

  /**
   * Custom description content. Takes precedence over `description`.
   * @default undefined
   */
  descriptionSlot?: SlotRenderer;

  /**
   * Body content. Takes precedence over `children`.
   * @default undefined
   */
  bodySlot?: SlotRenderer;

  /**
   * Footer content.
   * @default undefined
   */
  footerSlot?: SlotRenderer;

  /**
   * Media content. Takes precedence over `mediaSrc`.
   * @default undefined
   */
  mediaSlot?: SlotRenderer;

  /**
   * Overlay content. Rendered over the card in place of the header, body and footer.
   * @default undefined
   */
  overlaySlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/Card.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Card`, generated from spec/components/Card.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CardProps {
  /**
   * Title in the header. Ignored when the header slot is set.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Description under the title. Ignored when the header slot is set.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Image URL for the media area. Ignored when the media slot is set. Platform note: a string on web; an `image` on Slint, loaded from the URL by the app.
   * @default ""
   */
  mediaSrc?: string | undefined;
  /**
   * Surface style. Verify the mapping to Slint CardSurface (raised, sunken) in review.
   * @default "soft"
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | undefined;
  /**
   * When set, the card is a link.
   * @default ""
   */
  href?: string | undefined;
  /**
   * Link target when href is set.
   * Web only: Link attributes; Slint has no link role.
   * @default ""
   */
  target?: string | undefined;
  /**
   * Link relationship when href is set.
   * Web only: Link attributes; Slint has no link role.
   * @default ""
   */
  rel?: string | undefined;
  /**
   * ARIA role of the root.
   * Web only: Web ARIA; Slint has no role system.
   * @default ""
   */
  role?: string | undefined;
  /**
   * Accessible name of the root.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Element id describing the root.
   * Web only: DOM id reference.
   * @default ""
   */
  "aria-describedby"?: string | undefined;
  /**
   * Replaces title and description.
   */
  headerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the media image.
   */
  mediaSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Body content.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Footer content.
   */
  footerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Covers the card in place of the other regions.
   */
  overlaySlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Card.json
