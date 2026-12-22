import type { InferThemeProps } from "../../resolver";
import type { RLTabsTheme } from "../../themes.generated";

export type RLTabsProps<T extends TabItem = TabItem> = InferThemeProps<typeof RLTabsTheme> & {
  /**
   * The tab items.
   */
  items?: T[] | undefined;
  /**
   * Replaces the default content of each tab trigger. Receives the item, its index and whether it is active.
   */
  triggerSlot?:
    | ((ctx: { item: T; index: number; active: boolean }) => import("@solidjs/web").JSX.Element)
    | undefined;
  /**
   * Active tab value. Setting it makes the component controlled.
   */
  value?: string | undefined;
  /**
   * Called with the tab value when the user selects a tab.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Accessible name of the tab list.
   * @default ""
   */
  accessibleName?: string | undefined;
  /**
   * Whether to render the panel body automatically from each item's `content`. Set to false for the
   * tab bar only.
   * @default true
   */
  body?: boolean | undefined;
  /**
   * Unmount hidden tab panels from DOM. If false, panels are hidden via the `hidden` attribute.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Maximum number of tab triggers rendered in the tab list. Tabs beyond this cap are listed in an
   * overflow menu opened by a "+N more" button at the end of the tab list.
   *
   * When undefined, all tabs are rendered in the list.
   */
  maxTabs?: number | undefined;
};

// BEGIN GENERATED from spec/components/Tabs.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Tabs`, generated from spec/components/Tabs.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TabsProps {
  /**
   * Tabs, in order.
   * @default []
   */
  items?: TabItem[] | undefined;
  /**
   * Active tab value. Controlled: bind with `onUpdateValue`. Empty falls back to the first tab.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Renders each tab's content as its panel. False renders the tab bar only (replaces web `body`).
   * @default true
   */
  panels?: boolean | undefined;
  /**
   * Removes inactive panels from the DOM.
   * Web only: DOM detail; Slint builds only the active panel.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Tabs shown before an overflow menu. 0 shows all.
   * @default 0
   */
  maxTabs?: number | undefined;
  /**
   * Tab style. `solid` is a filled segmented bar; `link` underlines the active tab.
   * @default "link"
   */
  variant?: "solid" | "link" | undefined;
  /**
   * Layout of the tab bar.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Size of the tab triggers.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Accessible name of the tab list.
   * @default ""
   */
  accessibleName?: string | undefined;
  /**
   * Replaces the default trigger of each tab. Context: the item, its index and whether it is active.
   */
  triggerSlot?: ((item: TabItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Panel content of the active tab when panels is false, or any content when the tabs are used as a bar.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * The user selected a tab.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
}

export interface TabItem {
  /**
   * Value that identifies the tab. Defaults to the item's index when unset.
   */
  value?: string | undefined;
  /**
   * Visible label of the tab.
   */
  label?: string | undefined;
  /**
   * Icon name rendered before the label.
   */
  icon?: string | undefined;
  /**
   * Badge rendered after the label. An object uses its label.
   */
  badge?: string | number | TabBadge | undefined;
  /**
   * Panel content rendered when the tab is active.
   */
  content?: string | undefined;
  /**
   * Disables the tab.
   */
  disabled?: boolean | undefined;
}

export interface TabBadge {
  /**
   * Text of the badge.
   */
  label?: string | number | undefined;
}
// END GENERATED from spec/components/Tabs.json
