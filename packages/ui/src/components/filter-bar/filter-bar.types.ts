// BEGIN GENERATED from spec/components/FilterBar.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `FilterBar`, generated from spec/components/FilterBar.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface FilterBarProps {
  /**
   * @default []
   */
  chips?: FilterChip[] | undefined;
  /**
   * The search text, two-way.
   * @default ""
   */
  query?: string | undefined;
  /**
   * @default "Search"
   */
  searchLabel?: string | undefined;
  /**
   * @default "Search"
   */
  placeholder?: string | undefined;
  /**
   * @default "Clear all"
   */
  clearAllLabel?: string | undefined;
  /**
   * Filter controls, placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onQueryChanged?: ((value: string) => void) | undefined;
  onChipRemoved?: ((value: string) => void) | undefined;
  onCleared?: (() => void) | undefined;
}

export interface FilterChip {
  /**
   * The caller's identifier, returned by `chip-removed`.
   * @default ""
   */
  key?: string | undefined;
  /**
   * The text shown on the tag. The remove button is named "Remove <label>".
   * @default ""
   */
  label?: string | undefined;
}
// END GENERATED from spec/components/FilterBar.json
