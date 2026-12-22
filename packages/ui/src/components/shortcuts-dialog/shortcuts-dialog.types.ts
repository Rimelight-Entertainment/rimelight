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
  /**
   * Whether the dialog is shown. Read-only: show() and close() change it.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Width of the window area the dialog covers. 0 means the window size from TooltipBounds, which the window root sets.
   * @default 0
   */
  hostWidth?: number | undefined;
  /**
   * Height of the window area the dialog covers. 0 means the window size from TooltipBounds, which the window root sets.
   * @default 0
   */
  hostHeight?: number | undefined;
  /**
   * Extra content shown below the shortcut groups.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Told once the dialog closes, by any means (Escape, "?", its close button or a click outside).
   */
  onClosed?: (() => void) | undefined;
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
