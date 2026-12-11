import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLFieldGroupTheme } from "../../themes.generated";

export type RLFieldGroupProps = InferThemeProps<typeof RLFieldGroupTheme> & {
  /**
   * Content rendered before the grouped field (e.g. an icon or addon text).
   * @default undefined
   */
  leadingSlot?: SlotRenderer;
  /**
   * Content rendered after the grouped field (e.g. an icon or addon text).
   * @default undefined
   */
  trailingSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/FieldGroup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `FieldGroup`, generated from spec/components/FieldGroup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface FieldGroupProps {
  /**
   * Direction. Sets the attached-edge styling on child Buttons.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Size passed to children that do not set their own.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * The attached controls.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content before the group.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content after the group.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/FieldGroup.json
