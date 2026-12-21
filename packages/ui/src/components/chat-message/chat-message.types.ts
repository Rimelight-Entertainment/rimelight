import type { InferThemeProps } from "../../resolver";
import type { RLChatMessageTheme } from "../../themes.generated";

/**
 * Props for `RLChatMessage`. Renders one message in a conversation.
 */
export type RLChatMessageProps = InferThemeProps<typeof RLChatMessageTheme> & {
  /**
   * Speaker of the message. Drives alignment and styling.
   * @default "assistant"
   */
  from?: "user" | "assistant" | "system" | undefined;
};

// BEGIN GENERATED from spec/components/ChatMessage.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ChatMessage`, generated from spec/components/ChatMessage.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChatMessageProps {
  /**
   * Speaker of the message. Drives alignment and styling.
   * @default "assistant"
   */
  from?: "user" | "assistant" | "system" | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/ChatMessage.json
