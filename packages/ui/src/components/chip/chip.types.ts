import type { InferThemeProps } from "../../resolver";
import type { RLChipTheme } from "../../themes.generated";

/**
 * A removable tag: a short label the user can remove, such as a selected filter or an entry in InputTags.
 */
export type RLChipProps = InferThemeProps<typeof RLChipTheme> & ChipProps;

// BEGIN GENERATED from spec/components/Chip.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Chip`, generated from spec/components/Chip.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ChipProps {
  /**
   * Text of the chip.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Colour of the chip (Slint tone).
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
   * Visual style.
   * @default "soft"
   */
  variant?: "solid" | "outline" | "soft" | "subtle" | undefined;
  /**
   * Height, padding and text size.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Shows a remove button. Activating it fires `remove`; the caller removes the chip.
   * @default false
   */
  removable?: boolean | undefined;
  /**
   * Accessible name of the remove button. Unset uses the locale string chip.remove. On Slint the empty value resolves to the built-in text from UiStrings `chip-remove` (the chip.remove string of the app's locale), not a Slint default.
   * @default ""
   */
  removeLabel?: string | undefined;
  /**
   * Not removable and not focusable.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `ChipUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Content rendered after the label.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the remove button is activated.
   */
  onRemove?: (() => void) | undefined;
}
// END GENERATED from spec/components/Chip.json
