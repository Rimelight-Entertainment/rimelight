import type { InferThemeProps } from "../../resolver";
import type { RLChatStatus } from "../chat/chat.types";
import type { RLChatPromptSubmitTheme } from "../../themes.generated";

/**
 * Props for `RLChatPromptSubmit`. The send button of a prompt, which becomes a stop button while streaming.
 */
export type RLChatPromptSubmitProps = Omit<
  InferThemeProps<typeof RLChatPromptSubmitTheme>,
  "onClick" | "onKeyDown" | "ref"
> & {
  /**
   * Request state. `streaming` shows a stop control; `submitted` shows a loading state.
   * @default "ready"
   */
  status?: RLChatStatus | undefined;
  /**
   * Called when the stop control is pressed while `status` is `streaming`.
   * @default undefined
   */
  onStop?: (() => void) | undefined;
  /**
   * Disables the button.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name for the button.
   * @default "Send message" (or "Stop generating" while streaming)
   */
  "aria-label"?: string | undefined;
};

// BEGIN GENERATED from spec/components/ChatPromptSubmit.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ChatPromptSubmit`, generated from spec/components/ChatPromptSubmit.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChatPromptSubmitProps {
  /**
   * Request state. `streaming` shows a stop control; `submitted` shows a loading state.
   * @default "ready"
   */
  status?: string | undefined;
  /**
   * Disables the button.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name for the button.
   * @default "\"Send message\" (or \"Stop generating\" while streaming)"
   */
  ariaLabel?: string | undefined;
  /**
   * Called when the stop control is pressed while `status` is `streaming`.
   */
  onStop?: (() => void) | undefined;
}
// END GENERATED from spec/components/ChatPromptSubmit.json
