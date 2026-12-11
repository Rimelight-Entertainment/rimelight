import type { InferThemeProps } from "../../resolver";
import type { ButtonClickHandler, ButtonWebProps } from "../button/button.types";
import type { RLCopyMarkdownTheme } from "../../themes.generated";

/**
 * Props for `RLCopyMarkdown`. Every `RLButton` prop is forwarded to the rendered button; the
 * button's defaults apply (`color`, `variant`, `size`).
 */
export type RLCopyMarkdownProps = InferThemeProps<typeof RLCopyMarkdownTheme> &
  Omit<ButtonWebProps, "ui" | "class" | "as" | "theme" | "children" | "onClick"> & {
    /**
     * Raw markdown content copied to the clipboard.
     */
    raw: string;
    /**
     * Click handler. Runs after the markdown is copied, so a consumer handler cannot replace the copy.
     */
    onClick?: ButtonClickHandler | undefined;
  };

// BEGIN GENERATED from spec/components/CopyMarkdown.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `CopyMarkdown`, generated from spec/components/CopyMarkdown.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CopyMarkdownProps {
  /**
   * Raw markdown content copied to the clipboard.
   * @default null
   */
  raw?: string | undefined;
  /**
   * Click handler. Runs after the markdown is copied, so a consumer handler cannot replace the copy.
   * @default null
   */
  onClick?: string | undefined;
}
// END GENERATED from spec/components/CopyMarkdown.json
