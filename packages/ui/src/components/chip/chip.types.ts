import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLChipTheme } from "../../themes.generated";

/**
 * Chip indicator wrapping a component.
 */
export type RLChipProps = InferThemeProps<typeof RLChipTheme> & {
  /**
   * Display some text or numeric count inside the chip.
   * @default undefined
   */
  text?: string | number | undefined;

  /**
   * Places the chip inside the corner it is anchored to instead of straddling it. Used by Avatar indicators and badges.
   * @default false
   */
  inset?: boolean | undefined;

  /**
   * Controls the visibility of the chip indicator.
   * @default true
   */
  show?: boolean | undefined;

  /**
   * Replaces the `text` content with custom JSX.
   * @default undefined
   */
  labelSlot?: SlotRenderer;
};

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
   * Height and text size.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Shows a remove button. Activating it fires `remove`; the caller removes the chip.
   * @default false
   */
  removable?: boolean | undefined;
  /**
   * Accessible name of the remove button.
   * @default "Remove"
   */
  removeLabel?: string | undefined;
  /**
   * Not removable and not focusable.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Fires when the remove button is activated.
   */
  onRemove?: (() => void) | undefined;
}
// END GENERATED from spec/components/Chip.json
