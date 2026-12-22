import type { InferThemeProps } from "../../resolver";
import type { RLSwitchTheme } from "../../themes.generated";

export type RLSwitchProps = Omit<
  InferThemeProps<typeof RLSwitchTheme>,
  "checked" | "disabled" | "name" | "value" | "onChange"
> &
  Pick<SwitchProps, "description" | "labelPosition"> & {
    /**
     * Whether the switch is on. Omit for uncontrolled use.
     * @default undefined
     */
    checked?: boolean | undefined;
    /**
     * Called with the next state when the user toggles the switch.
     */
    onUpdateValue?: (checked: boolean) => void;
    /**
     * Disables the switch.
     * @default false
     */
    disabled?: boolean | undefined;
    /**
     * Form field name for the underlying checkbox input.
     * @default undefined
     */
    name?: string | undefined;
    /**
     * Form value submitted with `name` when checked.
     * @default undefined
     */
    value?: string | undefined;
    /**
     * Text rendered next to the switch. Falls back to `children` when omitted.
     * @default undefined
     */
    label?: string | undefined;
    /** Native change event on the underlying checkbox input. */
    onChange?: (event: Event & { currentTarget: HTMLInputElement }) => void;
  };

// BEGIN GENERATED from spec/components/Switch.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Switch`, generated from spec/components/Switch.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SwitchProps {
  /**
   * On state. Controlled with `onUpdateChecked`.
   * @default false
   */
  checked?: boolean | undefined;
  /**
   * Form field name.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Visible label.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Text under the label.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Label side relative to the track.
   * @default "end"
   */
  labelPosition?: "start" | "end" | undefined;
  /**
   * Palette for the on track.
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
   * Size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Blocks interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name when there is no visible label.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `SwitchUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * True while the component holds keyboard focus.
   * @default false
   */
  hasFocus?: boolean | undefined;
  /**
   * Label text, used when `label` is omitted.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the user toggles the switch.
   */
  onUpdateChecked?: ((checked: boolean) => void) | undefined;
}
// END GENERATED from spec/components/Switch.json
