// BEGIN GENERATED from spec/components/ImageViewer.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ImageViewer`, generated from spec/components/ImageViewer.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ImageViewerProps {
  /**
   * Accessible name of the close control. Empty uses the built-in `image-viewer.close` string.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * The images, in order.
   * @default []
   */
  images?: ImageViewerItem[] | undefined;
  /**
   * The image shown. Two-way. Clamped to the list when read, so an out-of-range value shows the nearest image.
   * @default 0
   */
  currentIndex?: number | undefined;
  /**
   * Shows the viewer when true. Two-way: read it back to see whether it is shown.
   * @default false
   */
  isOpen?: boolean | undefined;
  /**
   * Accessible name of the previous control.
   * @default "Previous image"
   */
  previousLabel?: string | undefined;
  /**
   * Accessible name of the next control.
   * @default "Next image"
   */
  nextLabel?: string | undefined;
  /**
   * Width in px of the window the viewer covers. 0 uses the window size.
   * @default 0
   */
  hostWidth?: number | undefined;
  /**
   * Height in px of the window the viewer covers. 0 uses the window size.
   * @default 0
   */
  hostHeight?: number | undefined;
  /**
   * Read only. The image actually shown: currentIndex clamped to the list, -1 when the list is empty.
   * @default -1
   */
  shownIndex?: number | undefined;
  /**
   * Content rendered inside the viewer.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * The viewer opened.
   */
  onOpened?: (() => void) | undefined;
  /**
   * The viewer closed.
   */
  onClosed?: (() => void) | undefined;
  /**
   * The user moved to another image.
   */
  onIndexChanged?: ((index: number) => void) | undefined;
}

export interface ImageViewerItem {
  /**
   * The decoded picture.
   */
  image?: string | undefined;
  /**
   * Shown above the picture, for example the file name.
   * @default ""
   */
  title?: string | undefined;
}
// END GENERATED from spec/components/ImageViewer.json
