import type { InferThemeProps } from "../../resolver";
import type { RLFormTheme } from "../../themes.generated";

export type RLFormProps = Omit<InferThemeProps<typeof RLFormTheme>, "onSubmit"> & {
  /**
   * Native submit event on the form element.
   */
  onSubmit?: (event: Event & { currentTarget: HTMLFormElement }) => void;
};

// BEGIN GENERATED from spec/components/Form.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Form`, generated from spec/components/Form.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface FormProps {
  /**
   * Element the root renders as.
   * Web only: DOM tag; no meaning outside the DOM.
   * @default "form"
   */
  as?: import("@solidjs/web").ValidComponent | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Per-slot class overrides, merged over the theme. On Slint, the `FormUi` struct of strings, one per theme slot.
   * @default ""
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * The form content.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires on submit with each named control's value.
   */
  onSubmit?: ((values: FormValue[]) => void) | undefined;
}

export interface FormValue {
  /**
   * @default ""
   */
  name?: string | undefined;
  /**
   * @default ""
   */
  value?: string | undefined;
}
// END GENERATED from spec/components/Form.json
