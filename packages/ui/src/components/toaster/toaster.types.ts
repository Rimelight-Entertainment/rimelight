import type { InferThemeProps } from "../../resolver";
import type { RLToasterTheme } from "../../themes.generated";

export type RLToasterProps = InferThemeProps<typeof RLToasterTheme> &
  Pick<ToasterProps, "ariaLabel" | "toasts" | "onDismiss" | "onAction">;

// BEGIN GENERATED from spec/components/Toaster.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Toaster`, generated from spec/components/Toaster.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ToasterProps {
  /**
   * Accessible name of the region.
   * @default "Notifications"
   */
  ariaLabel?: string | undefined;
  /**
   * Toasts to show. Slint: required. Web: default source is the store (review O-7).
   * @default []
   */
  toasts?: import("../toast/toast.types").ToastItem[] | undefined;
  /**
   * A toast was dismissed; the app removes it from the model.
   */
  onDismiss?: ((id: string) => void) | undefined;
  /**
   * A toast's action button was clicked. The toast stays until dismissed.
   */
  onAction?: ((id: string) => void) | undefined;
}
// END GENERATED from spec/components/Toaster.json
