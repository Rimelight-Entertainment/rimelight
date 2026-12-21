import type { InferThemeProps } from "../../resolver";
import type { RLEditorTheme } from "../../themes.generated";

/**
 * Props for `RLEditor`. Renders its children inside the themed root.
 *
 * @status stub
 */
export type RLEditorProps = InferThemeProps<typeof RLEditorTheme>;

// BEGIN GENERATED from spec/components/Editor.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Editor`, generated from spec/components/Editor.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface EditorProps {
  /**
   * Element the root renders as.
   * Web only: DOM tag; no meaning outside the DOM.
   * @default "div"
   */
  as?: import("@solidjs/web").ValidComponent | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `EditorUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Editor.json
