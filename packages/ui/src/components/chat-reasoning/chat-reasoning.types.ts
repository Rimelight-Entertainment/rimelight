import type { InferThemeProps } from "../../resolver";
import type { RLChatReasoningTheme } from "../../themes.generated";

/**
 * Props for `RLChatReasoning`. A collapsible block showing the model's reasoning.
 */
export type RLChatReasoningProps = InferThemeProps<typeof RLChatReasoningTheme> &
  Pick<ChatReasoningProps, "open" | "onUpdateOpen"> & {
    /**
     * Summary text shown on the trigger.
     * @default "Reasoning"
     */
    label?: string | undefined;
    /**
     * Shows the summary with a shimmer while the model is still reasoning.
     * @default false
     */
    streaming?: boolean | undefined;
  };

// BEGIN GENERATED from spec/components/ChatReasoning.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ChatReasoning`, generated from spec/components/ChatReasoning.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChatReasoningProps {
  /**
   * Summary text shown on the trigger.
   * @default "Reasoning"
   */
  label?: string | undefined;
  /**
   * Shows the summary with a shimmer while the model is still reasoning.
   * @default false
   */
  streaming?: boolean | undefined;
  /**
   * Whether the section is expanded. Controlled with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the section opens or closes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
}
// END GENERATED from spec/components/ChatReasoning.json
