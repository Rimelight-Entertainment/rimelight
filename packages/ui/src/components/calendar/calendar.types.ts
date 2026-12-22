import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLCalendarTheme } from "../../themes.generated";
import type { WeekdayFormat, WeekStartsOn } from "./calendar.helpers";

export type CalendarModelValue = string | Date | number | CalendarRangeValue | Date[] | null;
export type CalendarRangeValue = { start: Date; end: Date };
export type CalendarView = "day" | "month" | "year";

export type RLCalendarProps = Omit<
  InferThemeProps<typeof RLCalendarTheme>,
  "defaultValue" | "placeholder" | "view"
> & {
  /**
   * Picker granularity. `month` and `year` start in the matching picker view.
   * @default "date"
   */
  type?: "date" | "month" | "year";
  /**
   * Weekday label format in the header row.
   * @default "narrow"
   */
  weekdayFormat?: WeekdayFormat;
  /**
   * First day of the week (0 = Sunday). Derived from `locale` when omitted.
   * @default undefined
   */
  weekStartsOn?: WeekStartsOn;
  /**
   * Adds a leading week-number cell to each row in day view. Widens the grid to eight columns.
   * @default false
   */
  weekNumbers?: boolean | undefined;
  /**
   * BCP 47 locale used for labels and week start.
   * @default "en"
   */
  locale?: string;
  /**
   * Selected value. Providing it makes the calendar controlled.
   * @default undefined
   */
  value?: CalendarModelValue;
  /**
   * Called with the next value whenever the selection changes.
   * @default undefined
   */
  onUpdateValue?: (value: CalendarModelValue | undefined) => void;
  /**
   * Picked dates when `multiple` is on. A click on a date adds it or takes it out. Controlled with `updateValues`.
   * @default []
   */
  values?: Date[];
  /**
   * The multiple selection changed.
   */
  onUpdateValues?: (values: Date[]) => void;
  /**
   * Month/year shown in the calendar. Providing it makes the placeholder controlled.
   * @default undefined
   */
  placeholder?: Date;
  /**
   * Called with the next placeholder date whenever navigation changes it.
   * @default undefined
   */
  onUpdatePlaceholder?: (date: Date) => void;
  /**
   * Select a date range instead of a single date.
   * @default false
   */
  range?: boolean;
  /**
   * Select multiple individual dates.
   * @default false
   */
  multiple?: boolean;
  /**
   * Prevent clicking the selected date from clearing the selection.
   * @default false
   */
  preventDeselect?: boolean;
  /**
   * Keep the start or end of a range fixed while selecting the other end.
   * @default undefined
   */
  fixedDate?: "start" | "end";
  /**
   * Maximum number of days allowed in a range.
   * @default undefined
   */
  maximumDays?: number;
  /**
   * Allow ranges that span unavailable dates.
   * @default true
   */
  allowNonContiguousRanges?: boolean;
  /**
   * Called with the range start while a range is being picked.
   * @default undefined
   */
  onStartValueChange?: (value: Date | undefined) => void;
  /**
   * Called with a completed, valid range.
   * @default undefined
   */
  onValidValueChange?: (value: { start: Date; end: Date }) => void;
  /**
   * Disables the whole calendar.
   * @default false
   */
  disabled?: boolean;
  /**
   * Makes the calendar read-only: navigation works, selection does not.
   * @default false
   */
  readonly?: boolean;
  /**
   * Earliest selectable date.
   * @default undefined
   */
  minValue?: Date;
  /**
   * Latest selectable date.
   * @default undefined
   */
  maxValue?: Date;
  /**
   * Returns true for dates that cannot be selected.
   * @default undefined
   */
  isDateDisabled?: (date: Date) => boolean;
  /**
   * Returns true for dates that are shown but unavailable.
   * @default undefined
   */
  isDateUnavailable?: (date: Date) => boolean;
  /**
   * Returns true for months that cannot be selected in the month picker.
   * @default undefined
   */
  isMonthDisabled?: (date: Date) => boolean;
  /**
   * Returns true for months that are unavailable in the month picker.
   * @default undefined
   */
  isMonthUnavailable?: (date: Date) => boolean;
  /**
   * Returns true for years that cannot be selected in the year picker.
   * @default undefined
   */
  isYearDisabled?: (date: Date) => boolean;
  /**
   * Returns true for years that are unavailable in the year picker.
   * @default undefined
   */
  isYearUnavailable?: (date: Date) => boolean;
  /**
   * Hide days that belong to adjacent months.
   * @default false
   */
  disableDaysOutsideCurrentView?: boolean;
  /**
   * Always render six weeks per month so the grid height is stable.
   * @default true
   */
  fixedWeeks?: boolean;
  /**
   * Number of month grids rendered side by side.
   * @default 1
   */
  numberOfMonths?: number;
  /**
   * Navigate by a full page of months when `numberOfMonths` is greater than 1.
   * @default false
   */
  pagedNavigation?: boolean;
  /**
   * Custom function computing the previous page date.
   * @default undefined
   */
  prevPage?: (date: Date) => Date;
  /**
   * Custom function computing the next page date.
   * @default undefined
   */
  nextPage?: (date: Date) => Date;
  /**
   * Focus the selected (or today's) day after mount.
   * @default false
   */
  initialFocus?: boolean;
  /**
   * Show the button that cycles between day, month and year views.
   * @default true
   */
  viewControl?: boolean;
  /**
   * Show the previous and next month buttons in the month and year views.
   * @default true
   */
  monthControls?: boolean;
  /**
   * Show the previous and next year buttons in the day view.
   * @default true
   */
  yearControls?: boolean;
  /**
   * Icon name for the previous month button (string icon).
   * @default "chevron-left"
   */
  prevIcon?: string;
  /**
   * Icon name for the next month button (string icon).
   * @default "chevron-right"
   */
  nextIcon?: string;
  /**
   * Accessible name of the calendar. The heading is appended to it.
   * @default "Event Date" (localized)
   */
  calendarLabel?: string;
  /**
   * Content replacing the heading label.
   * @default undefined
   */
  headingSlot?: SlotRenderer;
  /**
   * Content replacing the previous month (or previous year) button icon.
   * @default undefined
   */
  prevSlot?: SlotRenderer;
  /**
   * Content replacing the next month (or next year) button icon.
   * @default undefined
   */
  nextSlot?: SlotRenderer;
  /**
   * Weekday header cell content. Receives the weekday label.
   * @default undefined
   */
  weekDaySlot?: SlotRenderer<{ day: string }>;
  /**
   * Day cell content. Receives the day.
   * @default undefined
   */
  daySlot?: SlotRenderer<{ day: Date }>;
  /**
   * Month cell content in the month picker. Receives the month and its state.
   * @default undefined
   */
  monthCellSlot?: SlotRenderer<{ selected: boolean; disabled: boolean; month: Date }>;
  /**
   * Year cell content in the year picker. Receives the year and its state.
   * @default undefined
   */
  yearCellSlot?: SlotRenderer<{ selected: boolean; disabled: boolean; year: Date }>;
};

// BEGIN GENERATED from spec/components/Calendar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Calendar`, generated from spec/components/Calendar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CalendarProps {
  /**
   * Granularity. Month and year start in the matching view.
   * @default "date"
   */
  type?: "date" | "month" | "year" | undefined;
  /**
   * Selected date (or range start). Controlled: bind with `onUpdateValue`. Empty means none.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Range end when range is on. Controlled with `rangeChange`.
   * @default ""
   */
  rangeEnd?: string | undefined;
  /**
   * Month shown when no value is selected. Controlled with `onUpdatePlaceholder`.
   * @default ""
   */
  placeholder?: string | undefined;
  /**
   * Select a range.
   * @default false
   */
  range?: boolean | undefined;
  /**
   * Select several dates. The picked dates are in `values`.
   * @default false
   */
  multiple?: boolean | undefined;
  /**
   * Picked dates when `multiple` is on. A click on a date adds it or takes it out. Controlled with `updateValues`.
   * @default []
   */
  values?: string[] | undefined;
  /**
   * A click on the selected date keeps it.
   * @default false
   */
  preventDeselect?: boolean | undefined;
  /**
   * Longest allowed range in days. 0 means no limit.
   * @default 0
   */
  maximumDays?: number | undefined;
  /**
   * Earliest selectable date. Empty means none.
   * @default ""
   */
  minValue?: string | undefined;
  /**
   * Latest selectable date. Empty means none.
   * @default ""
   */
  maxValue?: string | undefined;
  /**
   * Dates that cannot be selected. Replaces isDateDisabled on both sides (review O-16).
   * @default []
   */
  disabledDates?: string[] | undefined;
  /**
   * Dates shown but unavailable.
   * @default []
   */
  unavailableDates?: string[] | undefined;
  /**
   * Disables the calendar.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Navigation works; selection does not.
   * @default false
   */
  readonly?: boolean | undefined;
  /**
   * BCP 47 locale for labels and the week start.
   * @default "en"
   */
  locale?: string | undefined;
  /**
   * First day of the week, 0 = Sunday. Web derives it from locale when unset (review).
   * @default 0
   */
  weekStartsOn?: number | undefined;
  /**
   * Adds a leading week-number cell to each row in day view. Widens the grid to eight columns.
   * @default false
   */
  weekNumbers?: boolean | undefined;
  /**
   * Weekday labels format.
   * @default "narrow"
   */
  weekdayFormat?: "narrow" | "short" | "long" | undefined;
  /**
   * Always six week rows, so the height is stable.
   * @default true
   */
  fixedWeeks?: boolean | undefined;
  /**
   * Hides days from adjacent months.
   * @default false
   */
  disableDaysOutsideCurrentView?: boolean | undefined;
  /**
   * Month grids shown side by side.
   * @default 1
   */
  numberOfMonths?: number | undefined;
  /**
   * Focuses the selected or today's day on mount.
   * @default false
   */
  initialFocus?: boolean | undefined;
  /**
   * Shows the day, month and year switch.
   * @default true
   */
  viewControl?: boolean | undefined;
  /**
   * Shows previous and next month buttons in month and year views.
   * @default true
   */
  monthControls?: boolean | undefined;
  /**
   * Shows previous and next year buttons in the day view.
   * @default true
   */
  yearControls?: boolean | undefined;
  /**
   * Icon of the previous button.
   * @default "chevron-left"
   */
  prevIcon?: string | undefined;
  /**
   * Icon of the next button.
   * @default "chevron-right"
   */
  nextIcon?: string | undefined;
  /**
   * Accessible name. The heading is appended.
   * @default "Event Date"
   */
  ariaLabel?: string | undefined;
  /**
   * Ranges may span unavailable dates.
   * @default true
   */
  allowNonContiguousRanges?: boolean | undefined;
  /**
   * Navigates by a page of months when numberOfMonths is above 1.
   * @default false
   */
  pagedNavigation?: boolean | undefined;
  /**
   * Custom previous page date.
   * Web only: Function prop; web only until decided (review O-16).
   * @default ""
   */
  prevPage?: (() => unknown) | undefined;
  /**
   * Custom next page date.
   * Web only: Function prop; web only until decided (review O-16).
   * @default ""
   */
  nextPage?: (() => unknown) | undefined;
  /**
   * Replaces the heading label.
   */
  headingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the previous button icon.
   */
  prevSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the next button icon.
   */
  nextSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces a weekday header cell. Context: the label.
   */
  weekDaySlot?: ((ctx: { day: string }) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces a day cell. Context: the date.
   */
  daySlot?: ((item: CalendarDay) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces a month cell in the month view.
   */
  monthCellSlot?: (ctx: {
    month: string;
    selected: boolean;
    disabled: boolean;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Replaces a year cell in the year view.
   */
  yearCellSlot?: (ctx: {
    year: string;
    selected: boolean;
    disabled: boolean;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Selection changed.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * The multiple selection changed.
   */
  onUpdateValues?: ((values: string[]) => void) | undefined;
  /**
   * A complete range was picked.
   */
  onRangeChange?: ((start: string, end: string) => void) | undefined;
  /**
   * Navigation changed the month shown.
   */
  onUpdatePlaceholder?: ((value: string) => void) | undefined;
}

export interface CalendarDay {
  /**
   * The day.
   * @default ""
   */
  date?: string | undefined;
  /**
   * Part of the selection.
   * @default false
   */
  selected?: boolean | undefined;
  /**
   * Today.
   * @default false
   */
  today?: boolean | undefined;
  /**
   * Belongs to the month shown.
   * @default true
   */
  inMonth?: boolean | undefined;
  /**
   * Cannot be selected.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Shown but not selectable.
   * @default false
   */
  unavailable?: boolean | undefined;
}
// END GENERATED from spec/components/Calendar.json
