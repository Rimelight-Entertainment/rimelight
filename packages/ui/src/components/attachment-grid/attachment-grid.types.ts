// BEGIN GENERATED from spec/components/AttachmentGrid.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `AttachmentGrid`, generated from spec/components/AttachmentGrid.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface AttachmentGridProps {
  /**
   * @default []
   */
  items?: AttachmentItem[] | undefined;
  /**
   * Columns of tiles. Rows wrap after this many.
   * @default 3
   */
  columns?: number | undefined;
  /**
   * @default 160
   */
  tileWidth?: number | undefined;
  /**
   * Attachment tiles, placed by the caller.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  onOpen?: ((index: number) => void) | undefined;
  onDownload?: ((index: number) => void) | undefined;
  onDelete?: ((index: number) => void) | undefined;
}

export interface AttachmentItem {
  /**
   * @default ""
   */
  name?: string | undefined;
  /**
   * @default ""
   */
  size?: string | undefined;
  /**
   * @default false
   */
  isImage?: boolean | undefined;
  /**
   * @default ""
   */
  thumbnail?: string | undefined;
  /**
   * @default false
   */
  changeable?: boolean | undefined;
}
// END GENERATED from spec/components/AttachmentGrid.json
