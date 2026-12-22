import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLSelectProps } from "../select/select.types";
import type { RLLocaleSelectorTheme } from "../../themes.generated";

/**
 * Locale selector props. `@status stable`.
 */
export type RLLocaleSelectorProps = InferThemeProps<typeof RLLocaleSelectorTheme> & {
  /**
   * Locales to show. Accepts codes (`"en"`) or `LocaleItem` objects; labels default to
   * each language's own name.
   * @default every locale configured in @rimelight/i18n
   */
  locales?: string[] | LocaleItem[];

  /**
   * Active locale code, pre-selected in the dropdown.
   * @default the current locale from @rimelight/i18n
   */
  currentLocale?: string;

  /**
   * Display mode. `icon` renders a compact icon-only trigger.
   * @default "select"
   */
  mode?: "select" | "icon";

  /**
   * Called with the selected item before navigation.
   * @default undefined
   */
  onUpdateValue?: (item: LocaleItem) => void;

  /**
   * Icon name shown in the trigger.
   * @default "globe"
   */
  leadingIcon?: string;

  /**
   * Custom leading content, rendered in place of `leadingIcon` when present.
   * @default undefined
   */
  leadingSlot?: SlotRenderer;

  /**
   * Size scale, forwarded to the select.
   * @default "md"
   */
  size?: RLSelectProps["size"];

  /**
   * Visual style, forwarded to the select. `icon` mode defaults to `ghost`.
   * @default "solid"
   */
  variant?: RLSelectProps["variant"];

  /**
   * Content rendered after the select.
   * @default undefined
   */
  children?: JSX.Element;
};

// BEGIN GENERATED from spec/components/LocaleSelector.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `LocaleSelector`, generated from spec/components/LocaleSelector.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface LocaleSelectorProps {
  /**
   * Locales to show. Accepts codes (`"en"`) or `LocaleItem` objects; labels default to each language's own name.
   * @default null
   */
  locales?: LocaleItem[] | undefined;
  /**
   * Active locale code, pre-selected in the dropdown.
   * @default null
   */
  currentLocale?: string | undefined;
  /**
   * Display mode. `icon` renders a compact icon-only trigger.
   * @default "select"
   */
  mode?: "select" | "icon" | undefined;
  /**
   * Icon name shown in the trigger.
   * @default "globe"
   */
  leadingIcon?: string | undefined;
  /**
   * Size scale, forwarded to the select.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Visual style, forwarded to the select. `icon` mode defaults to `ghost`.
   * @default "solid"
   */
  variant?: "solid" | "ghost" | undefined;
  /**
   * Custom leading content, rendered in place of `leadingIcon` when present.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content rendered after the select.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called with the selected item before navigation.
   */
  onUpdateValue?: ((item: LocaleItem) => void) | undefined;
}

export interface LocaleItem {
  /**
   * Locale code.
   */
  code: string;
  /**
   * Label shown for the locale.
   */
  label: string;
  /**
   * URL to navigate to when this locale is selected. When omitted, the current page in this locale.
   */
  href?: string | undefined;
}
// END GENERATED from spec/components/LocaleSelector.json
