// BEGIN GENERATED from spec/components/List.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `List`, generated from spec/components/List.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ListProps {
  /**
   * @default []
   */
  rows?: ListRow[] | undefined;
  /**
   * Accessible name of the list.
   * @default ""
   */
  accessibleName?: string | undefined;
  /**
   * The row with the keyboard focus. Two-way, so the caller can read or move it.
   * @default 0
   */
  focusRow?: number | undefined;
  /**
   * Row index, shift, ctrl. Ctrl stands for a toggle (Space). See the header comment.
   */
  onPicked?: ((index: number, value: boolean, value2: boolean) => void) | undefined;
}

export interface ListRow {
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default false
   */
  selected?: boolean | undefined;
}
// END GENERATED from spec/components/List.json
