import type { InferThemeProps } from "../../resolver";
import type { RLGamepadTheme } from "../../themes.generated";

/**
 * Position and shape of one controller button in the 440 x 380 layout.
 */
export interface GamepadButton {
  /**
   * Button id, matched against `highlightedButtons` and `groups`.
   */
  id: string;

  /**
   * Text drawn on the button.
   * @default undefined
   */
  label?: string;

  /**
   * Horizontal center (circles) or left edge (rectangles).
   */
  x: number;

  /**
   * Vertical center (circles) or top edge (rectangles).
   */
  y: number;

  /**
   * Circle radius. Presence makes the button a circle.
   * @default undefined
   */
  r?: number;

  /**
   * Rectangle width.
   * @default undefined
   */
  w?: number;

  /**
   * Rectangle height.
   * @default undefined
   */
  h?: number;

  /**
   * Button kind, e.g. `"dpad"`.
   * @default undefined
   */
  type?: string;
}

export type RLGamepadProps = InferThemeProps<typeof RLGamepadTheme> & {
  /**
   * Buttons to highlight directly (in addition to group-based highlights).
   */
  highlightedButtons?: string[] | undefined;

  /**
   * Highlight groups, each with a label, button ids, and highlight color.
   */
  groups?: GamepadHighlightGroup[] | undefined;

  /**
   * Fill color for directly highlighted buttons.
   * @default "currentColor" (the active button's theme color, primary)
   */
  highlightColor?: string | undefined;

  /**
   * Background color rendered behind the gamepad body.
   * @default 'transparent'
   */
  backgroundColor?: string | undefined;
};

// BEGIN GENERATED from spec/components/Gamepad.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Gamepad`, generated from spec/components/Gamepad.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface GamepadProps {
  /**
   * Buttons to highlight directly (in addition to group-based highlights).
   * @default null
   */
  highlightedButtons?: string[] | undefined;
  /**
   * Highlight groups, each with a label, button ids, and highlight color.
   * @default null
   */
  groups?: GamepadHighlightGroup[] | undefined;
  /**
   * Fill color for directly highlighted buttons.
   * @default "currentColor"
   */
  highlightColor?: string | undefined;
  /**
   * Background color rendered behind the gamepad body.
   * @default "transparent"
   */
  backgroundColor?: string | undefined;
}

export interface GamepadHighlightGroup {
  /**
   * Legend text for the group. Omit to colour the buttons without adding a legend item.
   */
  label?: string | undefined;
  /**
   * Button ids in the group (e.g. "A", "DPadUp").
   */
  buttons: string[];
  /**
   * Fill colour for the group's buttons and its legend dot.
   */
  color: string;
}
// END GENERATED from spec/components/Gamepad.json
