import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLTimelineTheme } from "../../themes.generated";

export interface TimelineSlotContext {
  item: TimelineItem;
  index: number;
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
   * Custom indicator content per entry. Replaces the avatar and icon.
   */
  indicatorSlot?: SlotRenderer<TimelineSlotContext>;
  /**
   * Custom wrapper content per entry. Replaces the date, title and description.
   */
  wrapperSlot?: SlotRenderer<TimelineSlotContext>;
  /**
   * Custom date content per entry. Falls back to `item.date`.
   */
  dateSlot?: SlotRenderer<TimelineSlotContext>;
  /**
   * Custom title content per entry. Falls back to `item.title`.
   */
  titleSlot?: SlotRenderer<TimelineSlotContext>;
  /**
   * Custom description content per entry. Falls back to `item.description`.
   */
  descriptionSlot?: SlotRenderer<TimelineSlotContext>;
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
   * Replaces the avatar or icon. Context: item and index.
   */
  indicatorSlot?: ((item: TimelineItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces date, title and description. Context: item and index.
   */
  wrapperSlot?: ((item: TimelineItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces the date text. Falls back to item.date.
   */
  dateSlot?: ((item: TimelineItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces the title. Falls back to item.title.
   */
  titleSlot?: ((item: TimelineItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces the description. Falls back to item.description.
   */
  descriptionSlot?: ((item: TimelineItem) => import("@solidjs/web").JSX.Element) | undefined;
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
