// BEGIN GENERATED from spec/components/SettingsRow.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `SettingsRow`, generated from spec/components/SettingsRow.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SettingsRowProps {
  /**
   * Name of the setting.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Second line under the label.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Keyboard keys shown in a key column, for shortcut rows.
   * @default []
   */
  kbds?: string[] | undefined;
  /**
   * The control of the setting.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/SettingsRow.json
