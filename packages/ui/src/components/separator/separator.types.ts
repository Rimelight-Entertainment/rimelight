import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLAvatarProps } from "../avatar/avatar.types";
import type { RLSeparatorTheme } from "../../themes.generated";

/**
 * Visual divider, optionally carrying a label, icon, or avatar.
 */
export type RLSeparatorProps = InferThemeProps<typeof RLSeparatorTheme> & {
  /**
   * Whether to treat as purely decorative (hides from accessibility tree).
   * @default true
   */
  decorative?: boolean | undefined;

  /**
   * Text rendered in the middle of the separator.
   * @default undefined
   */
  label?: string | undefined;

  /**
   * Icon name rendered in the middle of the separator.
   * @default undefined
   */
  icon?: string | undefined;

  /**
   * Avatar props, or an image URL, rendered in the middle of the separator.
   * @default undefined
   */
  avatar?: RLAvatarProps | string | undefined;

  /**
   * Replaces the avatar with custom JSX.
   * @default undefined
   */
  avatarSlot?: SlotRenderer;

  /**
   * Replaces the icon with custom JSX.
   * @default undefined
   */
  iconSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/Separator.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Separator`, generated from spec/components/Separator.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SeparatorProps {
  /**
   * Direction of the rule.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Hides the rule from assistive tech. Set false when the separator divides regions.
   * @default true
   */
  decorative?: boolean | undefined;
  /**
   * Text in the middle of the rule.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Icon in the middle of the rule.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Image URL in the middle of the rule.
   * @default ""
   */
  avatar?: string | undefined;
  /**
   * Palette for the rule colour.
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
   * Size token for the label and icon.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Line style.
   * @default "solid"
   */
  type?: "solid" | "dashed" | "dotted" | undefined;
  /**
   * Where the middle item sits.
   * @default "center"
   */
  position?: "start" | "center" | "end" | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `SeparatorUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Content of the component.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Visual divider, optionally carrying a label, icon, or avatar. / export type RLSeparatorProps = InferThemeProps<typeof RLSeparatorTheme> & { /** Whether to treat as purely decorative (hides from accessibility tree). / decorative?: boolean | undefined; /** Text rendered in the middle of the separator. / label?: string | undefined; /** Icon name rendered in the middle of the separator. / icon?: string | undefined; /** Avatar props, or an image URL, rendered in the middle of the separator. / avatar?: RLAvatarProps | string | undefined; /** Replaces the avatar with custom JSX.
   */
  avatarSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Visual divider, optionally carrying a label, icon, or avatar. / export type RLSeparatorProps = InferThemeProps<typeof RLSeparatorTheme> & { /** Whether to treat as purely decorative (hides from accessibility tree). / decorative?: boolean | undefined; /** Text rendered in the middle of the separator. / label?: string | undefined; /** Icon name rendered in the middle of the separator. / icon?: string | undefined; /** Avatar props, or an image URL, rendered in the middle of the separator. / avatar?: RLAvatarProps | string | undefined; /** Replaces the avatar with custom JSX. / avatarSlot?: SlotRenderer; /** Replaces the icon with custom JSX.
   */
  iconSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Separator.json
