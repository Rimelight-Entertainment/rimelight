import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLRadioGroupTheme } from "../../themes.generated";

/**
 * A single selectable option in a radio group.
 */
export type RLRadioGroupItem = {
  /**
   * Value submitted and reported when this option is selected.
   */
  value: string;
  /**
   * Visible label of the option.
   *
   * @default undefined
   */
  label?: JSX.Element;
  /**
   * Secondary text rendered under the label.
   *
   * @default undefined
   */
  description?: JSX.Element;
  /**
   * Disables this option only.
   *
   * @default false
   */
  disabled?: boolean;
};

export type RLRadioGroupProps = Omit<InferThemeProps<typeof RLRadioGroupTheme>, "orientation"> & {
  /**
   * Options to render, in order.
   *
   * @default []
   */
  items?: RLRadioGroupItem[];
  /**
   * Controlled selected value. `null` means nothing is selected. Omit for uncontrolled use.
   *
   * @default undefined
   */
  value?: string | null | undefined;
  /**
   * Called with the newly selected value.
   */
  onUpdateValue?: (value: string | null) => void;
  /**
   * Layout axis of the options.
   *
   * @default "vertical"
   */
  orientation?: "horizontal" | "vertical";
  /**
   * Disables every option in the group.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Form field name shared by every option. Defaults to a generated unique name.
   *
   * @default undefined
   */
  name?: string | undefined;
  /**
   * Accessible name of the group.
   *
   * @default undefined
   */
  "aria-label"?: string;
  /**
   * Id of the element labelling the group.
   *
   * @default undefined
   */
  "aria-labelledby"?: string;
  /**
   * Id of the element describing the group.
   *
   * @default undefined
   */
  "aria-describedby"?: string;
};

// BEGIN GENERATED from spec/components/RadioGroup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `RadioGroup`, generated from spec/components/RadioGroup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface RadioGroupProps {
  /**
   * Options, in order.
   * @default []
   */
  items?: RadioItem[] | undefined;
  /**
   * Selected value. Empty means nothing is selected. Controlled with `onUpdateValue`.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Form field name.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Direction of the options.
   * @default "vertical"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Palette for the selected option.
   * @default "primary"
   */
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "info"
    | "success"
    | "warning"
    | "error"
    | "commentary"
    | "ideation"
    | "source"
    | (string & {})
    | undefined;
  /**
   * Blocks interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Shows the error styling.
   * @default false
   */
  invalid?: boolean | undefined;
  /**
   * Accessible name of the group.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * True while the component holds keyboard focus.
   * @default false
   */
  hasFocus?: boolean | undefined;
  /**
   * Fires when the selection changes.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
}

export interface RadioItem {
  /**
   * @default ""
   */
  value?: string | undefined;
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default ""
   */
  description?: string | undefined;
  /**
   * @default false
   */
  disabled?: boolean | undefined;
}
// END GENERATED from spec/components/RadioGroup.json
