import type { InferThemeProps } from "../../resolver";
import type { RLFieldsetTheme } from "../../themes.generated";

/**
 * Fieldset container.
 * @status stub
 */
export type RLFieldsetProps = InferThemeProps<typeof RLFieldsetTheme>;

// BEGIN GENERATED from spec/components/Fieldset.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Fieldset`, generated from spec/components/Fieldset.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface FieldsetProps {
  /**
   * Legend text.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Disables every control inside.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * The grouped controls.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Fieldset.json
