// BEGIN GENERATED from spec/components/ShortcutsDialog.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ShortcutsDialog`, generated from spec/components/ShortcutsDialog.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ShortcutsDialogProps {
  /**
   * The dialog's heading and its one-line note under it.
   * @default "Keyboard Shortcuts"
   */
  title?: string | undefined;
  /**
   * @default ""
   */
  description?: string | undefined;
  /**
   * The rows, by group. The app fills them from its keymap; empty until it does.
   * @default []
   */
  sections?: ShortcutSection[] | undefined;
}

export interface ShortcutItem {
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default []
   */
  alternatives?: string[][] | undefined;
}

export interface ShortcutSection {
  /**
   * @default ""
   */
  title?: string | undefined;
  /**
   * @default []
   */
  rows?: ShortcutItem[] | undefined;
}
// END GENERATED from spec/components/ShortcutsDialog.json
