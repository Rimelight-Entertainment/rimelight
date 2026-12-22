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
   * Per-slot class overrides, merged over the theme.
   * Web only: Object of class strings per slot; DOM only.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Extra classes on the root element.
   * Web only: CSS class; DOM only.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Button content, in place of the default copy label.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Runs after the markdown is copied, so a consumer handler cannot replace the copy.
   */
  onClick?: (() => void) | undefined;
}
// END GENERATED from spec/components/CopyMarkdown.json
