import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLDescriptionListTheme } from "../../themes.generated";

/**
 * DescriptionList props. The container of DescriptionItem parts. `@status stable`.
 */
export type RLDescriptionListProps = InferThemeProps<typeof RLDescriptionListTheme> & {
  /**
   * The DescriptionItem parts of the list.
   * @default undefined
   */
  children?: JSX.Element | undefined;

  /**
   * Accessible name of the list.
   * @default undefined
   */
  "aria-label"?: string | undefined;
};

/**
 * DescriptionItem props. One term and its value. The children are the value: any content.
 */
export type RLDescriptionItemProps = InferThemeProps<typeof RLDescriptionListTheme> & {
  /**
   * The term, rendered as a `dt` above the value.
   * @default undefined
   */
  term?: string | undefined;

  /**
   * The value, rendered as a `dd`. Any content: text, a Button, chips, a link.
   * @default undefined
   */
  children?: JSX.Element | undefined;
};

// BEGIN GENERATED from spec/components/DescriptionList.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `DescriptionList`, generated from spec/components/DescriptionList.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface DescriptionListProps {
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Slot class overrides, merged over the component theme.
   * @default {}
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * The DescriptionItem parts of the list.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/DescriptionList.json
