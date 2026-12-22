import type { InferThemeProps } from "../../resolver";
import type { RLDateTheme } from "../../themes.generated";

export type RLDateProps = InferThemeProps<typeof RLDateTheme> & {
  /**
   * Date to display. Strings and numbers are parsed with the `Date` constructor.
   * @default undefined (required)
   */
  date: Date | string | number;
  /**
   * BCP 47 locale used to format the date.
   * @default "en-US"
   */
  locale?: string;
  /**
   * `Intl.DateTimeFormat` options used to format the date.
   * @default { year: "numeric", month: "short", day: "numeric" }
   */
  options?: Intl.DateTimeFormatOptions;
};

// BEGIN GENERATED from spec/components/Date.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Date`, generated from spec/components/Date.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DateProps {
  /**
   * Date to display. Strings and numbers are parsed with the `Date` constructor.
   * @default null
   */
  date?: string | undefined;
  /**
   * BCP 47 locale used to format the date.
   * @default "en-US"
   */
  locale?: string | undefined;
  /**
   * `Intl.DateTimeFormat` options used to format the date.
   * @default null
   */
  options?: DateOptions | undefined;
  /**
   * Content rendered inside the date element.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}

export interface DateOptions {
  /**
   * Weekday: "short", "long" or "narrow"; empty leaves it out.
   * @default ""
   */
  weekday?: string | undefined;
  /**
   * Year: "numeric" or "2-digit"; empty leaves it out.
   * @default ""
   */
  year?: string | undefined;
  /**
   * Month: "numeric", "2-digit", "short", "long" or "narrow"; empty leaves it out.
   * @default ""
   */
  month?: string | undefined;
  /**
   * Day: "numeric" or "2-digit"; empty leaves it out.
   * @default ""
   */
  day?: string | undefined;
  /**
   * Hour: "numeric" or "2-digit"; empty leaves it out.
   * @default ""
   */
  hour?: string | undefined;
  /**
   * Minute: "numeric" or "2-digit"; empty leaves it out.
   * @default ""
   */
  minute?: string | undefined;
}
// END GENERATED from spec/components/Date.json
