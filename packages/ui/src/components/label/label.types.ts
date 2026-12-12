import type { InferThemeProps } from "../../resolver";
import type { RLLabelTheme } from "../../themes.generated";

export type RLLabelProps = InferThemeProps<typeof RLLabelTheme> & {
  /**
   * Id of the form control this label describes.
   * @default undefined
   */
  for?: string | undefined;
  /**
   * The control this label describes is disabled. Sets `data-disabled` on the label, so the theme's `disabled:` styles it.
   * @default false
   */
  disabled?: boolean | undefined;
};

// BEGIN GENERATED from spec/components/Label.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Label`, generated from spec/components/Label.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface LabelProps {
  /**
   * Id of the control this label names.
   * Web only: `for` is a Slint keyword; Slint labels are props on Field and Input.
   * @default ""
   */
  for?: string | undefined;
  /**
   * Size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Dims the label to match a disabled control.
   * Not on Slint yet (planned).
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `LabelUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Label text. On Slint the `text` prop carries it.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Label.json
