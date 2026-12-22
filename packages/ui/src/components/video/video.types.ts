import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLVideoTheme } from "../../themes.generated";

export type RLVideoProps = InferThemeProps<typeof RLVideoTheme> & {
  /**
   * The URL of the YouTube video to embed.
   */
  src: string;
  /**
   * The title of the video. Used as the image alt text and the iframe title.
   *
   * @default "YouTube Video Player" (localized)
   */
  title?: string;
  /**
   * The name of the icon shown in the play trigger overlay.
   *
   * @default "play"
   */
  icon?: string;
  /**
   * Thumbnail image URL. When omitted, the YouTube thumbnail for `src` is used.
   */
  thumbnail?: string;
  /**
   * Custom content rendered in place of the play icon in the trigger overlay.
   */
  iconSlot?: SlotRenderer;
  /**
   * Custom transcript content. Rendered below the player. Takes precedence over `children`.
   */
  transcriptSlot?: SlotRenderer;
  /**
   * Called when the play trigger is pressed, with the embed link to play. The native app opens it in its own session.
   */
  onPlayRequested?: ((url: string) => void) | undefined;
};

// BEGIN GENERATED from spec/components/Video.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Video`, generated from spec/components/Video.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface VideoProps {
  /**
   * The URL of the YouTube video to embed.
   * @default null
   */
  src?: string | undefined;
  /**
   * The title of the video. Used as the image alt text and the iframe title.
   * @default "YouTube Video Player"
   */
  title?: string | undefined;
  /**
   * The name of the icon shown in the play trigger overlay.
   * @default "play"
   */
  icon?: string | undefined;
  /**
   * Thumbnail image URL. When omitted, the YouTube thumbnail for `src` is used.
   * @default null
   */
  thumbnail?: string | undefined;
  /**
   * Custom content rendered in place of the play icon in the trigger overlay.
   */
  iconSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom transcript content. Rendered below the player. Takes precedence over `children`.
   */
  transcriptSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called when the play trigger is pressed, with the embed link to play. The native app opens it in its own session.
   */
  onPlayRequested?: ((url: string) => void) | undefined;
}
// END GENERATED from spec/components/Video.json
