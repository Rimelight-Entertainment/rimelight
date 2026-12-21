import type { InferThemeProps } from "../../resolver";
import type { RLChatPromptTheme } from "../../themes.generated";

/**
 * Props for `RLChatPrompt`. A multi-line message composer. Enter submits, Shift+Enter inserts a newline.
 */
export type RLChatPromptProps = InferThemeProps<typeof RLChatPromptTheme> & {
  /**
   * Controlled text. Leave undefined to let the prompt manage its own text.
   * @default undefined
   */
  value?: string | undefined;
  /**
   * Called with the new text on every edit, including the clear after a submit.
   * @default undefined
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Called with the trimmed text when the prompt is submitted. Blank text is never submitted.
   * @default undefined
   */
  onSubmit?: ((value: string) => void) | undefined;
  /**
   * Text shown while the field is empty.
   * @default "Type a message"
   */
  placeholder?: string | undefined;
  /**
   * Form field name for the text.
   * @default undefined
   */
  name?: string | undefined;
  /**
   * Disables the field and submission.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name for the text field.
   * @default "Message"
   */
  "aria-label"?: string | undefined;
};

// BEGIN GENERATED from spec/components/ChatPrompt.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ChatPrompt`, generated from spec/components/ChatPrompt.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChatPromptProps {
  /**
   * Controlled text. Leave undefined to let the prompt manage its own text.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Text shown while the field is empty.
   * @default "Type a message"
   */
  placeholder?: string | undefined;
  /**
   * Form field name for the text.
   * @default null
   */
  name?: string | undefined;
  /**
   * Disables the field and submission.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name for the text field.
   * @default "Message"
   */
  ariaLabel?: string | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called with the new text on every edit, including the clear after a submit.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Called with the trimmed text when the prompt is submitted. Blank text is never submitted.
   */
  onSubmit?: ((value: string) => void) | undefined;
}
// END GENERATED from spec/components/ChatPrompt.json
