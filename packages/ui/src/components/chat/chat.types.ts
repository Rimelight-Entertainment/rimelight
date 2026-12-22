import type { InferThemeProps } from "../../resolver";
import type { RLChatTheme } from "../../themes.generated";

/**
 * Request state of a conversation. `submitted` and `streaming` mark the region busy.
 */
export type RLChatStatus = "ready" | "submitted" | "streaming" | "error";

/**
 * Props for `RLChat`. Renders its children inside a labelled region.
 */
export type RLChatProps = InferThemeProps<typeof RLChatTheme> & {
  /**
   * Request state of the conversation. `submitted` and `streaming` set `aria-busy`.
   * @default "ready"
   */
  status?: RLChatStatus | undefined;
  /**
   * Accessible name for the conversation region.
   * @default "Conversation"
   */
  "aria-label"?: string | undefined;
};

// BEGIN GENERATED from spec/components/Chat.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Chat`, generated from spec/components/Chat.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChatProps {
  /**
   * Request state of the conversation. `submitted` and `streaming` set `aria-busy`.
   * @default "ready"
   */
  status?: "ready" | "submitted" | "streaming" | "error" | undefined;
  /**
   * Accessible name for the conversation region.
   * @default "Conversation"
   */
  ariaLabel?: string | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Chat.json
