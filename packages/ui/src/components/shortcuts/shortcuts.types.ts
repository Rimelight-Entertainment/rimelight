import type { InferThemeProps } from "../../resolver";
import type { RegisteredShortcut } from "../../shortcuts";
import type { RLShortcutsTheme } from "../../themes.generated";

export interface CategorySection {
  key: string;
  label: string;
  items: RegisteredShortcut[];
}

export type ShortcutsBackdropEvent = MouseEvent & { currentTarget: Element; target: Element };

/**
 * Modal cheat sheet listing the active keyboard shortcuts.
 */
export type RLShortcutsProps = InferThemeProps<typeof RLShortcutsTheme> & {
  /**
   * Category labels keyed by category id. Merged over the configured categories.
   * @default {}
   */
  categories?: Record<string, string> | undefined;

  /**
   * Controlled open state. When set, the global shortcuts modal store is ignored.
   * @default undefined
   */
  open?: boolean | undefined;

  /**
   * Called with the next open state whenever it changes.
   * @default undefined
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;

  /**
   * Render in a portal attached to `document.body` or the given element.
   * Set to false to render inline.
   * @default true
   */
  portal?: boolean | HTMLElement | undefined;
};

// BEGIN GENERATED from spec/components/Shortcuts.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Shortcuts`, generated from spec/components/Shortcuts.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ShortcutsProps {
  /**
   * Category labels keyed by category id. Merged over the configured categories.
   * @default null
   */
  categories?: string | undefined;
  /**
   * Controlled open state. When set, the global shortcuts modal store is ignored.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Render in a portal attached to `document.body` or the given element. Set to false to render inline.
   * @default true
   */
  portal?: string | undefined;
  /**
   * Per-slot class overrides, merged over the theme.
   * Web only: Object of class strings per slot; DOM only.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Extra classes on the root element.
   * Web only: CSS class; DOM only.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Called with the next open state whenever it changes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
}
// END GENERATED from spec/components/Shortcuts.json
