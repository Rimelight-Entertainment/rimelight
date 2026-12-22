import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLTimelineTheme } from "../../themes.generated";

/** Context of the `entriesSlot`: the entries and the active one. */
export interface TimelineEntriesContext {
  /** Entries in source order. With `reverse`, the display position of entry `k` is `items.length - 1 - k`. */
  items: TimelineItem[];
  /** Source index of the active entry, -1 when none. */
  activeIndex: number;
  /** Whether the entries are laid out newest first. */
  reverse: boolean;
}

export type RLTimelineProps = InferThemeProps<typeof RLTimelineTheme> & {
  /**
   * The entries to render.
   */
  items?: TimelineItem[] | undefined;
  /**
   * The size of the indicators and spacing.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * The orientation of the timeline.
   * @default "vertical"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Index or value of the active entry. Entries before it are completed.
   */
  value?: string | number | undefined;
  /**
   * When `true`, entries are laid out in reverse order.
   * @default false
   */
  reverse?: boolean | undefined;
  /**
   * Draws the entries in place of the built-in indicators, dates, titles and descriptions.
   */
  entriesSlot?: SlotRenderer<TimelineEntriesContext>;
};

// BEGIN GENERATED from spec/components/Timeline.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Timeline`, generated from spec/components/Timeline.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TimelineProps {
  /**
   * Entries, in order.
   * @default []
   */
  items?: TimelineItem[] | undefined;
  /**
   * Active entry value. Entries before it are complete. Empty means none.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Layout of the entries.
   * @default "vertical"
   */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * Size of the indicators and spacing.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Lays the entries out newest first.
   * @default false
   */
  reverse?: boolean | undefined;
  /**
   * Index of the active item, -1 for none.
   * @default null
   */
  activeIndex?: number | undefined;
  /**
   * Draws the entries in place of the built-in indicators, dates, titles and descriptions. Context: items in source order, activeIndex (source index of the active entry, -1 when none) and reverse. Lay them out newest first when reverse is set: the display position of source entry k is items.length - 1 - k. Entries before the active one in display order are complete.
   */
  entriesSlot?: (ctx: {
    items: TimelineItem[];
    activeIndex: number;
    reverse: boolean;
  }) => import("@solidjs/web").JSX.Element;
}

export interface TimelineItem {
  /**
   * Value that identifies the entry for value. Defaults to the item's index.
   */
  value?: string | number | undefined;
  /**
   * Date text rendered above the title.
   */
  date?: string | undefined;
  /**
   * Title of the entry.
   */
  title?: string | undefined;
  /**
   * Description of the entry.
   */
  description?: string | undefined;
  /**
   * Icon name rendered inside the indicator when no avatar or indicatorSlot is set.
   */
  icon?: string | undefined;
  /**
   * Avatar rendered inside the indicator.
   */
  avatar?: import("../avatar/avatar.types").AvatarProps | undefined;
}
// END GENERATED from spec/components/Timeline.json
