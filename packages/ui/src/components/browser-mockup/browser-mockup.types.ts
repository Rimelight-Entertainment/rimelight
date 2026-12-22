import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLBrowserMockupTheme } from "../../themes.generated";

export type RLBrowserMockupProps = InferThemeProps<typeof RLBrowserMockupTheme> & {
  /**
   * Shows the window controls (dots) in the header.
   *
   * @default true
   */
  controls?: boolean;
  /**
   * Shows the back, forward and reload buttons in the header.
   *
   * @default false
   */
  navigation?: boolean;
  /**
   * Address shown in the URL bar.
   */
  url?: string | URL;
  /**
   * Icon name shown as the URL prefix when `urlPrefix` is not a string.
   *
   * @default "lock"
   */
  urlIcon?: string;
  /**
   * URL prefix text. `false` hides the prefix; a string replaces the icon with text.
   *
   * @default true (renders `urlIcon`)
   */
  urlPrefix?: string | boolean;
  /**
   * Shows the URL prefix. `false` hides it, as `urlPrefix={false}` does.
   *
   * @default true
   */
  urlPrefixVisible?: boolean;
  /**
   * Custom content that replaces the whole header.
   */
  headerSlot?: SlotRenderer;
  /**
   * Custom content that replaces the window controls.
   */
  controlsSlot?: SlotRenderer;
  /**
   * Custom content that replaces the navigation buttons.
   */
  navigationSlot?: SlotRenderer;
  /**
   * Custom content that replaces the URL bar.
   */
  urlBarSlot?: SlotRenderer;
  /**
   * Custom content that replaces the URL prefix (icon or text).
   */
  urlPrefixSlot?: SlotRenderer;
  /**
   * Custom content rendered after the URL text.
   */
  urlSuffixSlot?: SlotRenderer;
  /**
   * Custom content rendered at the end of the header.
   */
  actionsSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/BrowserMockup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `BrowserMockup`, generated from spec/components/BrowserMockup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface BrowserMockupProps {
  /**
   * Shows the window controls (dots) in the header.
   * @default true
   */
  controls?: boolean | undefined;
  /**
   * Shows the back, forward and reload buttons in the header.
   * @default false
   */
  navigation?: boolean | undefined;
  /**
   * Address shown in the URL bar.
   * @default null
   */
  url?: string | undefined;
  /**
   * Icon name shown as the URL prefix when `urlPrefix` is not a string.
   * @default "lock"
   */
  urlIcon?: string | undefined;
  /**
   * URL prefix text. `false` hides the prefix; a string replaces the icon with text.
   * @default true
   */
  urlPrefix?: string | undefined;
  /**
   * Shows the URL prefix. On the web, `urlPrefix={false}` hides it.
   * @default true
   */
  urlPrefixVisible?: boolean | undefined;
  /**
   * @default "outline"
   */
  variant?: "outline" | "solid" | "soft" | "subtle" | "ghost" | undefined;
  /**
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * @default "color"
   */
  controlsVariant?: "color" | "monochrome" | "none" | undefined;
  /**
   * @default true
   */
  padded?: boolean | undefined;
  /**
   * @default true
   */
  shadow?: boolean | undefined;
  /**
   * @default true
   */
  rounded?: boolean | undefined;
  /**
   * Custom content that replaces the whole header.
   */
  headerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content that replaces the window controls.
   */
  controlsSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content that replaces the navigation buttons.
   */
  navigationSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content that replaces the URL bar.
   */
  urlBarSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content that replaces the URL prefix (icon or text).
   */
  urlPrefixSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content rendered after the URL text.
   */
  urlSuffixSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content rendered at the end of the header.
   */
  actionsSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/BrowserMockup.json
