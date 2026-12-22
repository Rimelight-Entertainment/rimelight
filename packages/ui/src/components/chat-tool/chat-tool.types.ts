import type { InferThemeProps } from "../../resolver";
import type { RLChatToolTheme } from "../../themes.generated";

/**
 * Execution state of a tool call.
 */
export type RLChatToolStatus = "pending" | "running" | "completed" | "error";

/**
 * Props for `RLChatTool`. A collapsible record of one tool call and its output.
 */
export type RLChatToolProps = InferThemeProps<typeof RLChatToolTheme> &
  Pick<ChatToolProps, "open" | "onUpdateOpen"> & {
    /**
     * Name of the tool shown in the summary.
     * @default ""
     */
    toolName?: string | undefined;
    /**
     * Execution state, shown as a localized label in the summary.
     * @default "pending"
     */
    status?: RLChatToolStatus | undefined;
  };

// BEGIN GENERATED from spec/components/ChatTool.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ChatTool`, generated from spec/components/ChatTool.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChatToolProps {
  /**
   * Name of the tool shown in the summary.
   * @default ""
   */
  toolName?: string | undefined;
  /**
   * Execution state, shown as a localized label in the summary.
   * @default "pending"
   */
  status?: "pending" | "running" | "completed" | "error" | undefined;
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
// END GENERATED from spec/components/ChatTool.json
