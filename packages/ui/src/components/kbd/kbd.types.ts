import type { InferThemeProps } from "../../resolver";
import type { RLKbdTheme } from "../../themes.generated";

/**
 * Renders a keyboard key label.
 */
export type RLKbdProps = InferThemeProps<typeof RLKbdTheme>;

// BEGIN GENERATED from spec/components/Kbd.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Kbd`, generated from spec/components/Kbd.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface KbdProps {
  /**
   * Visual style.
   * @default "outline"
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | undefined;
  /**
   * Palette.
   * @default "primary"
   */
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "info"
    | "success"
    | "warning"
    | "error"
    | "commentary"
    | "ideation"
    | "source"
    | (string & {})
    | undefined;
  /**
   * Size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `KbdUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * The key name, one key per Kbd element. On Slint the `keys` array carries the same keys.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Kbd.json
