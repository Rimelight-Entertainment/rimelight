import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLSearchTheme } from "../../themes.generated";

export interface SearchResultItem {
  /**
   * Result heading. Falls back to a localized "Untitled".
   */
  title?: string;
  /**
   * Link target for the result.
   */
  url?: string;
  /**
   * Source label shown as a badge.
   */
  sourceType?: string;
  /**
   * Short excerpt shown under the heading.
   */
  snippet?: string;
}

export type RLSearchProps = InferThemeProps<typeof RLSearchTheme> & {
  /**
   * API endpoint queried with `?q=`.
   * @default "/api/search"
   */
  endpoint?: string | undefined;
  /**
   * Search input placeholder. Falls back to `messages.searchPlaceholder`, then a localized default.
   * @default uiT("search.placeholder")
   */
  placeholder?: string | undefined;
  /**
   * The text in the search field. Omit for an uncontrolled field; set it to control the field from `onUpdateQuery`.
   * @default ""
   */
  query?: string | undefined;
  /**
   * Fires as the query changes.
   */
  onUpdateQuery?: ((query: string) => void) | undefined;
  /**
   * Custom labels. Each entry falls back to a localized default when omitted.
   * @default undefined
   */
  messages?:
    | {
        /** @default uiT("search.placeholder") */
        searchPlaceholder?: string;
        /** @default uiT("search.no-results") */
        noResultsLabel?: string;
        /** @default uiT("search.site-search") */
        footerBackendHint?: string;
      }
    | undefined;
  /**
   * Controlled open state of the search dialog. Omit for uncontrolled use.
   * @default undefined
   */
  open?: boolean | undefined;
  /**
   * Called with the next open state when the dialog opens or closes.
   */
  onUpdateOpen?: (open: boolean) => void;
  /**
   * Replaces the default trigger button. Falls back to `children`, then the search icon button.
   */
  triggerSlot?: SlotRenderer;
  /**
   * Replaces the no-results text.
   */
  emptySlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/Search.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Search`, generated from spec/components/Search.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SearchProps {
  /**
   * Hint in the query field. Empty uses the locale string.
   * @default ""
   */
  placeholder?: string | undefined;
  /**
   * Results for the current query. Native apps supply them; the web fills them from `endpoint`.
   * @default []
   */
  results?: SearchResult[] | undefined;
  /**
   * URL the web fetches results from.
   * Web only: Web fetches results over HTTP; native gets them through updateQuery and results.
   * @default "/api/search"
   */
  endpoint?: string | undefined;
  /**
   * Whether the dialog is open. Controlled with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `SearchUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * The text in the search field. Web reads it from the `updateQuery` event.
   * @default ""
   */
  query?: string | undefined;
  /**
   * Custom trigger content in place of the default search button.
   */
  triggerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Shown when the query has no results.
   */
  emptySlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires as the query changes.
   */
  onUpdateQuery?: ((query: string) => void) | undefined;
  /**
   * Fires when a result is chosen.
   */
  onSelect?: ((result: SearchResult) => void) | undefined;
  /**
   * Fires when the dialog opens or closes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
}

export interface SearchResult {
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default ""
   */
  description?: string | undefined;
  /**
   * @default ""
   */
  href?: string | undefined;
  /**
   * @default ""
   */
  icon?: string | undefined;
}
// END GENERATED from spec/components/Search.json
