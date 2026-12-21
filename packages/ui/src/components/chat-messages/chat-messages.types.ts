import type { InferThemeProps } from "../../resolver";
import type { RLChatMessagesTheme } from "../../themes.generated";

/**
 * Props for `RLChatMessages`. Renders the scrollable message list of a conversation.
 */
export type RLChatMessagesProps = InferThemeProps<typeof RLChatMessagesTheme> & {
  /**
   * Accessible name for the message log.
   * @default "Messages"
   */
  "aria-label"?: string | undefined;
};

// BEGIN GENERATED from spec/components/ChatMessages.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ChatMessages`, generated from spec/components/ChatMessages.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChatMessagesProps {
  /**
   * Accessible name for the message log.
   * @default "Messages"
   */
  ariaLabel?: string | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/ChatMessages.json
