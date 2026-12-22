import type { InferThemeProps } from "../../resolver";
import type { RLKeyboardTheme } from "../../themes.generated";

export interface Key {
  label?: string;
  width: number;
  height?: number;
  code?: string;
  type?: "spacer" | "key";
}

export interface RenderKey extends Key {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface KeyHighlight {
  active: boolean;
  color: string | undefined;
}

/**
 * Renders an interactive keyboard diagram with highlighted keys.
 */
export type RLKeyboardProps = InferThemeProps<typeof RLKeyboardTheme> & {
  /**
   * Key codes or labels to highlight.
   * @default []
   */
  highlightedKeys?: string[] | undefined;

  /**
   * Groups of keys highlighted with their own color and legend label.
   * @default []
   */
  groups?: KeyboardHighlightGroup[] | undefined;

  /**
   * Gap between keys in pixels.
   * @default 8
   */
  keyGap?: number | undefined;

  /**
   * Gap between key sections in pixels.
   * @default 40
   */
  sectionGap?: number | undefined;

  /**
   * Size of a single key in pixels.
   * @default 40
   */
  keySize?: number | undefined;

  /**
   * Keyboard layout: full-size or 60% (no function row or numpad).
   * @default "full"
   */
  layout?: "full" | "60" | undefined;

  /**
   * Operating system whose key labels are shown.
   * @default "windows"
   */
  os?: "windows" | "mac" | undefined;

  /**
   * Fill color applied to highlighted keys.
   * @default primary theme fill
   */
  highlightColor?: string | undefined;

  /**
   * Fill color of the diagram background. `transparent` hides it.
   * @default "transparent"
   */
  backgroundColor?: string | undefined;
};

// BEGIN GENERATED from spec/components/Keyboard.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Keyboard`, generated from spec/components/Keyboard.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface KeyboardProps {
  /**
   * Key codes or labels to highlight.
   * @default null
   */
  highlightedKeys?: string[] | undefined;
  /**
   * Groups of keys highlighted with their own color and legend label.
   * @default null
   */
  groups?: KeyboardHighlightGroup[] | undefined;
  /**
   * Gap between keys in pixels.
   * @default 8
   */
  keyGap?: number | undefined;
  /**
   * Gap between key sections in pixels.
   * @default 40
   */
  sectionGap?: number | undefined;
  /**
   * Size of a single key in pixels.
   * @default 40
   */
  keySize?: number | undefined;
  /**
   * Keyboard layout: full-size or 60% (no function row or numpad).
   * @default "full"
   */
  layout?: "full" | "60" | undefined;
  /**
   * Operating system whose key labels are shown.
   * @default "windows"
   */
  os?: "windows" | "mac" | undefined;
  /**
   * Fill color applied to highlighted keys.
   * @default null
   */
  highlightColor?: string | undefined;
  /**
   * Fill color of the diagram background. `transparent` hides it.
   * @default "transparent"
   */
  backgroundColor?: string | undefined;
  /**
   * Content rendered after the key legend.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}

export interface KeyboardHighlightGroup {
  /**
   * Key ids in the group.
   */
  keys: string[];
  /**
   * Fill colour for the group's keys.
   */
  color?: string | undefined;
  /**
   * Legend text for the group.
   */
  label?: string | undefined;
}
// END GENERATED from spec/components/Keyboard.json
