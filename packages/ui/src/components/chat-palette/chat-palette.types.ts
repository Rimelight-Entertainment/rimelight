import type { InferThemeProps } from "../../resolver";
import type { RLChatPaletteTheme } from "../../themes.generated";

/**
 * Props for `RLChatPalette`. A group of suggested prompts or actions shown in a conversation.
 */
export type RLChatPaletteProps = InferThemeProps<typeof RLChatPaletteTheme> & {
  /**
   * Accessible name for the palette group.
   * @default "Suggestions"
   */
  "aria-label"?: string | undefined;
};

// BEGIN GENERATED from spec/components/ChatPalette.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ChatPalette`, generated from spec/components/ChatPalette.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChatPaletteProps {
  /**
   * Accessible name for the palette group.
   * @default "Suggestions"
   */
  ariaLabel?: string | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/ChatPalette.json
