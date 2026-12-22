// BEGIN GENERATED from spec/components/Tile.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Tile`, generated from spec/components/Tile.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TileProps {
  /**
   * @default ""
   */
  icon?: string | undefined;
  /**
   * @default ""
   */
  title?: string | undefined;
  /**
   * @default ""
   */
  detail?: string | undefined;
  /**
   * The keyboard hint under the detail, for example "Ctrl+O". Empty hides it.
   * @default ""
   */
  keys?: string | undefined;
  /**
   * @default ""
   */
  accent?: string | undefined;
  /**
   * Content placed by the caller inside the tile.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onClicked?: (() => void) | undefined;
}
// END GENERATED from spec/components/Tile.json
