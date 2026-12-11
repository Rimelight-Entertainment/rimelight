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
  options?: string | undefined;
}
// END GENERATED from spec/components/Date.json
