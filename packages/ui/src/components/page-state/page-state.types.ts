// BEGIN GENERATED from spec/components/PageState.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PageState`, generated from spec/components/PageState.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
/**
 */
export type PageLoadState = "loading" | "loaded" | "empty" | "error";

export interface PageStateProps {
  /**
   * @default "loading"
   */
  state?: PageLoadState | undefined;
  /**
   * The page's icon name, drawn by the empty message (Empty's `icon`).
   * @default ""
   */
  icon?: string | undefined;
  /**
   * @default "Loading..."
   */
  loadingText?: string | undefined;
  /**
   * @default ""
   */
  emptyTitle?: string | undefined;
  /**
   * @default ""
   */
  emptyDescription?: string | undefined;
  /**
   * @default "Could not load"
   */
  errorTitle?: string | undefined;
  /**
   * @default ""
   */
  errorDescription?: string | undefined;
  /**
   * The error's own message, in the mono style under the description (empty hides it).
   * @default ""
   */
  errorDetails?: string | undefined;
  /**
   * @default "Try again"
   */
  retryLabel?: string | undefined;
  /**
   * Page content for the state, placed by the caller. The web part layout is not written yet.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onRetry?: (() => void) | undefined;
}
// END GENERATED from spec/components/PageState.json
