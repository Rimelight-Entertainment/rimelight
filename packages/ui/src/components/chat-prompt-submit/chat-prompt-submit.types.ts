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
  status?: "ready" | "submitted" | "streaming" | "error" | undefined;
  /**
   * Disables the button.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name for the button. Unset names it "Send message", or "Stop generating" while streaming.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Called when the stop control is pressed while `status` is `streaming`.
   */
  onStop?: (() => void) | undefined;
  /**
   * Called when the send control is pressed while `status` is not `streaming`. The prompt submits through it on Slint; on the web the form's submit does the same.
   */
  onSubmit?: (() => void) | undefined;
}
// END GENERATED from spec/components/ChatPromptSubmit.json
