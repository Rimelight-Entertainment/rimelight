import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLDashboardSearchButtonTheme } from "../../themes.generated";

export type RLDashboardSearchButtonProps = InferThemeProps<typeof RLDashboardSearchButtonTheme> & {
  /**
   * Icon name, or `false` to hide the icon.
   * @default "search"
   */
  icon?: string | false;
  /**
   * Visible label text.
   * @default uiT("search.label")
   */
  label?: string;
  /**
   * Keyboard shortcut hints. A `"meta"` key renders as ⌘.
   * @default [{ value: "meta" }, { value: "k" }]
   */
  kbds?: Array<string | { value: string }>;
  /**
   * Replaces the default keyboard shortcut hints.
   */
  trailingSlot?: JSX.Element;
  /**
   * Fires when the button is activated. The app sets the search's `open` value from it.
   */
  onClick?: () => void;
};

// BEGIN GENERATED from spec/components/DashboardSearchButton.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DashboardSearchButton`, generated from spec/components/DashboardSearchButton.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DashboardSearchButtonProps {
  /**
   * Icon name, or `false` to hide the icon.
   * @default "search"
   */
  icon?: string | undefined;
  /**
   * Visible label text.
   * @default null
   */
  label?: string | undefined;
  /**
   * Keyboard shortcut hints. A `"meta"` key renders as ⌘.
   * @default null
   */
  kbds?: string[] | undefined;
  /**
   * Collapses the button to its icon.
   * @default false
   */
  collapsed?: boolean | undefined;
  /**
   * Replaces the default keyboard shortcut hints.
   */
  trailingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the button is activated. The app sets the search's `open` value from it.
   */
  onClick?: (() => void) | undefined;
}
// END GENERATED from spec/components/DashboardSearchButton.json
