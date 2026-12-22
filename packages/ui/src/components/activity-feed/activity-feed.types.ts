// BEGIN GENERATED from spec/components/ActivityFeed.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ActivityFeed`, generated from spec/components/ActivityFeed.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ActivityFeedProps {
  /**
   * @default []
   */
  items?: ActivityItem[] | undefined;
  /**
   * True shows the "Load more" button at the end of the rows.
   * @default false
   */
  hasMore?: boolean | undefined;
  /**
   * Feed entries, placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Asks the caller for the next page. Fires on a click, Enter or Space on the button.
   */
  onLoadMore?: (() => void) | undefined;
}

export interface ActivityItem {
  /**
   * @default ""
   */
  actor?: string | undefined;
  /**
   * The actor's initials, shown in the avatar.
   * @default ""
   */
  initials?: string | undefined;
  /**
   * What the actor did, for example "moved DOC-12 to Done". The feed shows the actor's name before it.
   * @default ""
   */
  action?: string | undefined;
  /**
   * The time, already formatted relative to now.
   * @default ""
   */
  when?: string | undefined;
}
// END GENERATED from spec/components/ActivityFeed.json
